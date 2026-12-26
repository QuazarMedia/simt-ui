package app.simt.ui.effects

import android.animation.ValueAnimator
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.database.ContentObserver
import android.os.Build
import android.os.Handler
import android.os.Looper
import android.os.PowerManager
import android.provider.Settings
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.compose.LifecycleStartEffect

/**
 * The lowest tier that the system's signals allow (SIMT Design C17), followed while the lifecycle
 * is started: removed animations give [CosmosTier.STATIC], battery saver [CosmosTier.REDUCED], and
 * heat [CosmosTier.REDUCED] when severe and [CosmosTier.STATIC] from critical. Where no signal asks
 * for less it is [CosmosTier.FULL]; combine it with the app's own tier and keep the lower one.
 */
@Composable
public fun rememberSystemCosmosTier(): CosmosTier {
    val context = LocalContext.current.applicationContext
    var signals by remember(context) { mutableStateOf(readSystemSignals(context)) }
    LifecycleStartEffect(context) {
        val stop = watchSystemSignals(context) { signals = it }
        onStopOrDispose { stop() }
    }
    return systemCosmosTier(signals.animationsRemoved, signals.powerSave, signals.thermal)
}

/** [thermal] is a `PowerManager.THERMAL_STATUS_*` value. */
internal fun systemCosmosTier(
    animationsRemoved: Boolean,
    powerSave: Boolean,
    thermal: Int,
): CosmosTier {
    val accessibility = if (animationsRemoved) CosmosTier.STATIC else CosmosTier.FULL
    val battery = if (powerSave) CosmosTier.REDUCED else CosmosTier.FULL
    val heat =
        when {
            thermal >= PowerManager.THERMAL_STATUS_CRITICAL -> CosmosTier.STATIC
            thermal >= PowerManager.THERMAL_STATUS_SEVERE -> CosmosTier.REDUCED
            else -> CosmosTier.FULL
        }
    // The tiers are declared from the most motion to the least.
    return maxOf(accessibility, battery, heat)
}

private data class SystemSignals(
    val animationsRemoved: Boolean,
    val powerSave: Boolean,
    val thermal: Int,
)

private fun readSystemSignals(context: Context): SystemSignals {
    val power = context.getSystemService(PowerManager::class.java)
    return SystemSignals(
        animationsRemoved = !ValueAnimator.areAnimatorsEnabled() || animatorScaleIsZero(context),
        powerSave = power.isPowerSaveMode,
        thermal = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) power.currentThermalStatus else PowerManager.THERMAL_STATUS_NONE,
    )
}

private fun animatorScaleIsZero(context: Context): Boolean = Settings.Global.getFloat(context.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, 1f) == 0f

/** Reports the signals now and at each change. Returns what removes the listeners. */
private fun watchSystemSignals(
    context: Context,
    onChange: (SystemSignals) -> Unit,
): () -> Unit {
    val power = context.getSystemService(PowerManager::class.java)
    var signals = readSystemSignals(context)

    fun report(changed: SystemSignals) {
        signals = changed
        onChange(changed)
    }
    report(signals)

    val powerSaveReceiver =
        object : BroadcastReceiver() {
            override fun onReceive(
                received: Context,
                intent: Intent,
            ) = report(signals.copy(powerSave = power.isPowerSaveMode))
        }
    // A protected broadcast, which only the system sends, so it needs no exported flag.
    context.registerReceiver(powerSaveReceiver, IntentFilter(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED))

    // The setting, not ValueAnimator: the process may learn of the new scale after this is called.
    val scaleObserver =
        object : ContentObserver(Handler(Looper.getMainLooper())) {
            override fun onChange(selfChange: Boolean) = report(signals.copy(animationsRemoved = animatorScaleIsZero(context)))
        }
    context.contentResolver.registerContentObserver(
        Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE),
        false,
        scaleObserver,
    )

    val stopThermal: () -> Unit =
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val listener = PowerManager.OnThermalStatusChangedListener { report(signals.copy(thermal = it)) }
            power.addThermalStatusListener(listener)
            val remove = { power.removeThermalStatusListener(listener) }
            remove
        } else {
            {}
        }

    return {
        context.unregisterReceiver(powerSaveReceiver)
        context.contentResolver.unregisterContentObserver(scaleObserver)
        stopThermal()
    }
}
