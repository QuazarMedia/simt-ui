package app.simt.ui.effects

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import app.simt.ui.internal.platform.rememberHapticPlayer
import kotlin.time.TimeSource

/** The seven haptics of SIMT Design. */
public enum class SimtHaptic {
    /** A selection step: a picker item, a segment, a slider detent. */
    TICK,

    /** A long press, or the one primary action, lands. */
    PRESS,

    /** An instrument threshold is crossed: north, target lock, a sheet detent. */
    DETENT,

    /** An object is picked up to be moved. */
    LIFT,

    /** A moved object lands. */
    DROP,

    /** A commitment succeeded. */
    CONFIRM,

    /** A commitment failed or an input was refused. */
    REJECT,
}

/** Plays [SimtHaptic]s. Never make a haptic the only sign of a state. */
@Stable
public interface SimtHaptics {
    /** Plays [haptic], unless haptics are off or it just played. Call on the main thread. */
    public fun perform(haptic: SimtHaptic)
}

/**
 * Haptics that follow [LocalUiHapticsEnabled] and the system setting. The same haptic plays at
 * most once in 50 ms across the app. For a threshold that a sensor can jitter around, the caller
 * still adds a deadband or a longer pause (M15).
 */
@Composable
public fun rememberSimtHaptics(): SimtHaptics {
    val enabled by rememberUpdatedState(LocalUiHapticsEnabled.current)
    val player = rememberHapticPlayer()
    return remember(player) { GatedHaptics({ enabled }, sharedCooldown, player) }
}

internal class GatedHaptics(
    private val enabled: () -> Boolean,
    private val cooldown: HapticCooldown,
    private val play: (SimtHaptic) -> Unit,
) : SimtHaptics {
    override fun perform(haptic: SimtHaptic) {
        if (enabled() && cooldown.tryAcquire(haptic)) play(haptic)
    }
}

/** `hapticCooldownMs` in the published living.json. */
internal const val HAPTIC_COOLDOWN_MS: Long = 50L

internal class HapticCooldown(
    private val nowMillis: () -> Long,
) {
    private val lastPlayed = arrayOfNulls<Long>(SimtHaptic.entries.size)

    fun tryAcquire(haptic: SimtHaptic): Boolean {
        val now = nowMillis()
        val last = lastPlayed[haptic.ordinal]
        if (last != null && now - last < HAPTIC_COOLDOWN_MS) return false
        lastPlayed[haptic.ordinal] = now
        return true
    }
}

private val cooldownStart = TimeSource.Monotonic.markNow()

private val sharedCooldown = HapticCooldown { cooldownStart.elapsedNow().inWholeMilliseconds }
