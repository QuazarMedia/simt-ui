package app.simt.ui.effects

import android.animation.ValueAnimator
import android.content.Intent
import android.os.PowerManager
import android.provider.Settings
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.compose.LocalLifecycleOwner
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.util.ReflectionHelpers

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class SystemMotionTest {
    @get:Rule
    val compose = createComposeRule()

    private val app = RuntimeEnvironment.getApplication()
    private val power = shadowOf(app.getSystemService(PowerManager::class.java))
    private var tier: CosmosTier? = null

    private val owner =
        object : LifecycleOwner {
            val registry = LifecycleRegistry.createUnsafe(this)
            override val lifecycle: Lifecycle get() = registry
        }

    private fun tier(
        animationsRemoved: Boolean = false,
        powerSave: Boolean = false,
        thermal: Int = PowerManager.THERMAL_STATUS_NONE,
    ) = systemCosmosTier(animationsRemoved, powerSave, thermal)

    @Test
    fun nothingAskingForLessGivesFullMotion() {
        assertEquals(CosmosTier.FULL, tier())
    }

    @Test
    fun removedAnimationsStopAllMotion() {
        assertEquals(CosmosTier.STATIC, tier(animationsRemoved = true))
    }

    @Test
    fun batterySaverAllowsAtMostTheReducedTier() {
        assertEquals(CosmosTier.REDUCED, tier(powerSave = true))
    }

    @Test
    fun heatLowersTheTierFromSevereAndStopsMotionFromCritical() {
        assertEquals(CosmosTier.FULL, tier(thermal = PowerManager.THERMAL_STATUS_MODERATE))
        assertEquals(CosmosTier.REDUCED, tier(thermal = PowerManager.THERMAL_STATUS_SEVERE))
        assertEquals(CosmosTier.STATIC, tier(thermal = PowerManager.THERMAL_STATUS_CRITICAL))
        assertEquals(CosmosTier.STATIC, tier(thermal = PowerManager.THERMAL_STATUS_SHUTDOWN))
    }

    @Test
    fun theLowestSignalWins() {
        for (removed in listOf(false, true)) {
            for (saving in listOf(false, true)) {
                for (thermal in PowerManager.THERMAL_STATUS_NONE..PowerManager.THERMAL_STATUS_SHUTDOWN) {
                    val alone = listOf(tier(animationsRemoved = removed), tier(powerSave = saving), tier(thermal = thermal))
                    assertEquals("$removed $saving $thermal", alone.maxOf { it }, tier(removed, saving, thermal))
                }
            }
        }
    }

    @After
    fun restoreAnimators() = setProcessAnimatorScale(1f)

    /** What the system does to a process when the person removes animations; apps cannot call it. */
    private fun setProcessAnimatorScale(scale: Float) {
        ReflectionHelpers.callStaticMethod<Unit>(
            ValueAnimator::class.java,
            "setDurationScale",
            ReflectionHelpers.ClassParameter.from(Float::class.javaPrimitiveType, scale),
        )
    }

    private fun watch() {
        owner.registry.currentState = Lifecycle.State.STARTED
        compose.setContent {
            CompositionLocalProvider(LocalLifecycleOwner provides owner) {
                tier = rememberSystemCosmosTier()
            }
        }
        compose.waitForIdle()
    }

    private fun savePower(on: Boolean) {
        power.setIsPowerSaveMode(on)
        app.sendBroadcast(Intent(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED))
    }

    private fun setAnimatorSetting(scale: Float) {
        Settings.Global.putFloat(app.contentResolver, Settings.Global.ANIMATOR_DURATION_SCALE, scale)
        app.contentResolver.notifyChange(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE), null)
    }

    private fun tierAfter(change: () -> Unit): CosmosTier? {
        compose.runOnUiThread(change)
        compose.waitForIdle()
        return tier
    }

    @Test
    fun batterySaverSwitchedOnAndOffWhileStartedCounts() {
        watch()

        assertEquals(CosmosTier.REDUCED, tierAfter { savePower(true) })
        assertEquals(CosmosTier.FULL, tierAfter { savePower(false) })
    }

    @Test
    fun aDeviceThatHeatsUpAndCoolsDownWhileStartedCounts() {
        watch()

        assertEquals(CosmosTier.STATIC, tierAfter { power.setCurrentThermalStatus(PowerManager.THERMAL_STATUS_CRITICAL) })
        assertEquals(CosmosTier.FULL, tierAfter { power.setCurrentThermalStatus(PowerManager.THERMAL_STATUS_NONE) })
    }

    @Test
    fun theAnimationSettingChangedWhileStartedCounts() {
        watch()

        assertEquals(CosmosTier.STATIC, tierAfter { setAnimatorSetting(0f) })
        assertEquals(CosmosTier.FULL, tierAfter { setAnimatorSetting(1f) })
    }

    @Test
    fun animationsTheSystemHasStoppedForTheAppCountFromTheStart() {
        setProcessAnimatorScale(0f)

        watch()

        assertEquals(CosmosTier.STATIC, tier)
    }

    @Test
    fun nothingIsListenedToWhileStoppedAndTheStartReadsWhatChanged() {
        watch()
        tierAfter { owner.registry.currentState = Lifecycle.State.CREATED }

        assertEquals(CosmosTier.FULL, tierAfter { savePower(true) })
        assertEquals(CosmosTier.FULL, tierAfter { setAnimatorSetting(0f) })
        assertEquals(CosmosTier.FULL, tierAfter { power.setCurrentThermalStatus(PowerManager.THERMAL_STATUS_CRITICAL) })
        assertTrue(
            shadowOf(app.contentResolver).getContentObservers(Settings.Global.getUriFor(Settings.Global.ANIMATOR_DURATION_SCALE)).isEmpty(),
        )
        assertTrue(power.thermalStatusListeners.isEmpty())
        assertTrue(shadowOf(app).registeredReceivers.none { it.intentFilter.hasAction(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED) })

        assertEquals(CosmosTier.STATIC, tierAfter { owner.registry.currentState = Lifecycle.State.STARTED })
    }
}
