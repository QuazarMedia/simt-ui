package app.simt.ui.effects

import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.withFrameNanos
import kotlinx.coroutines.channels.Channel

/**
 * Follows an angle that arrives in samples, such as a compass heading, and moves on the display's
 * clock. It is for the picture only: show and speak [targetDegrees] or the sample itself.
 *
 * Make one with [rememberAngleFollower]. Call its functions on the main thread.
 */
@Stable
public class AngleFollower internal constructor(
    internal val core: AngleFollowerCore,
) {
    private val degreesState = mutableFloatStateOf(core.position.toFloat())
    private val targetState = mutableFloatStateOf(core.target.toFloat())
    private val wake = Channel<Unit>(Channel.CONFLATED)

    /**
     * The smoothed angle, unwrapped: it goes past 360 and below 0. Read it in draw or in
     * `graphicsLayer`. At rest it may drop whole turns.
     */
    public val degrees: Float get() = degreesState.floatValue

    /** The newest target, unwrapped and not smoothed. */
    public val targetDegrees: Float get() = targetState.floatValue

    /** Follows to [degrees] the short way round. A half turn goes clockwise. NaN and infinity are ignored. */
    public fun follow(degrees: Float) {
        core.follow(degrees)
        publish()
        if (!core.isAsleep) wake.trySend(Unit)
    }

    /** Goes to [degrees] at once. NaN and infinity are ignored. */
    public fun snapTo(degrees: Float) {
        core.snapTo(degrees)
        publish()
    }

    /** Takes frames only while there is a way to go. */
    internal suspend fun run() {
        while (true) {
            while (core.isAsleep) wake.receive()
            var last = withFrameNanos { it }
            while (!core.isAsleep) {
                withFrameNanos { now ->
                    core.advance((now - last) / NANOS_PER_SECOND)
                    last = now
                    publish()
                }
            }
        }
    }

    internal fun apply(
        moves: Boolean,
        reduced: Boolean,
    ) {
        core.snaps = !moves
        core.landsAboveStep = if (reduced) REDUCED_MAX_STEP_DEGREES else Double.POSITIVE_INFINITY
        if (!moves) {
            core.land()
            publish()
        }
    }

    private fun publish() {
        degreesState.floatValue = core.position.toFloat()
        targetState.floatValue = core.target.toFloat()
    }

    private companion object {
        const val NANOS_PER_SECOND = 1_000_000_000.0
        const val REDUCED_MAX_STEP_DEGREES = 30.0
    }
}

/**
 * Remembers an [AngleFollower]. It starts at [initialDegrees]; later values of it are not read.
 * In a steady turn it is at most [maxLagMillis] behind the newest samples.
 *
 * With [LocalUiMotionEnabled] off or [CosmosTier.STATIC] it goes to each target at once. With
 * [CosmosTier.REDUCED] it still follows, but a step of more than 30 degrees lands at once.
 */
@Composable
public fun rememberAngleFollower(
    initialDegrees: Float,
    maxLagMillis: Int = 50,
): AngleFollower {
    val follower = remember { AngleFollower(AngleFollowerCore(initialDegrees, maxLagMillis)) }
    val tier = LocalCosmosTier.current
    val moves = LocalUiMotionEnabled.current && tier != CosmosTier.STATIC
    SideEffect {
        follower.core.maxLagMillis = maxLagMillis
        follower.apply(moves, reduced = tier == CosmosTier.REDUCED)
    }
    if (moves) {
        LaunchedEffect(follower) { follower.run() }
    }
    return follower
}
