package app.simt.ui.effects

import kotlin.math.abs
import kotlin.math.exp
import kotlin.math.floor
import kotlin.math.sign

/**
 * A critically damped follower of an angle, solved in closed form so that the path does not
 * depend on the frame rate. Angles are unwrapped degrees.
 */
internal class AngleFollowerCore(
    initialDegrees: Float,
    maxLagMillis: Int,
) {
    var target: Double = if (initialDegrees.isFinite()) initialDegrees.toDouble() else 0.0
        private set
    var position: Double = target
        private set
    var velocity: Double = 0.0
        private set
    var isAsleep: Boolean = true
        private set

    /** Every new target lands at once, except one so near that nobody could see the step. */
    var snaps: Boolean = false

    /** A single target step larger than this lands at once. */
    var landsAboveStep: Double = Double.POSITIVE_INFINITY

    private var omega = 0.0
    private var targetDirection = 0.0
    private var quietPosition = position
    private var quietSeconds = 0.0

    var maxLagMillis: Int = 0
        set(value) {
            require(value > 0) { "maxLagMillis must be positive" }
            field = value
            // A critically damped follower lags a steady ramp by 2 / omega.
            omega = 2_000.0 / value
        }

    init {
        this.maxLagMillis = maxLagMillis
    }

    fun follow(degrees: Float) {
        if (!degrees.isFinite()) return
        val step = shortestTurn(degrees - target)
        target += step
        if (step != 0.0) targetDirection = step.sign
        if (isAsleep && abs(target - position) <= WAKE_DEGREES) return
        if (snaps || abs(step) > landsAboveStep) {
            land()
        } else if (isAsleep) {
            isAsleep = false
            quietPosition = position
            quietSeconds = 0.0
        }
    }

    fun snapTo(degrees: Float) {
        if (!degrees.isFinite()) return
        target += shortestTurn(degrees - target)
        land()
    }

    fun land() {
        // Whole turns are dropped only here, at rest, and late: a layer that turns at a part of the
        // speed would show the step. The Float that is drawn is still exact to 0.004 degrees.
        if (abs(target) > REBASE_DEGREES) target -= floor(target / 360.0) * 360.0
        position = target
        velocity = 0.0
        isAsleep = true
    }

    fun advance(seconds: Double) {
        if (isAsleep || seconds <= 0.0) return
        if (seconds > MAX_FRAME_GAP_SECONDS) {
            land()
            return
        }
        val error = position - target
        val slope = velocity + omega * error
        val decay = exp(-omega * seconds)
        val nextError = (error + slope * seconds) * decay
        val nextVelocity = (velocity - omega * slope * seconds) * decay
        // Stop on the target instead of passing it. Not when the target has turned back: then a
        // stop would be a kick, so the follower keeps its speed and comes round.
        val passes = nextError * error <= 0.0 && -error.sign * targetDirection >= 0.0
        val arrived = abs(nextError) < ARRIVED_DEGREES && abs(nextVelocity) < ARRIVED_DEGREES_PER_SECOND
        if (passes || arrived) {
            land()
        } else {
            position = target + nextError
            velocity = nextVelocity
            restIfQuiet(seconds)
        }
    }

    /** Samples that only shake around one angle never let the follower arrive, so it rests where it is. */
    private fun restIfQuiet(seconds: Double) {
        quietSeconds += seconds
        if (abs(position - quietPosition) > QUIET_DEGREES) {
            quietPosition = position
            quietSeconds = 0.0
        } else if (quietSeconds >= QUIET_SECONDS && abs(target - position) <= WAKE_DEGREES) {
            velocity = 0.0
            isAsleep = true
        }
    }

    /** In (-180, 180], so that a half turn always goes clockwise. */
    private fun shortestTurn(degrees: Double): Double {
        val turn = degrees.mod(360.0)
        return if (turn > 180.0) turn - 360.0 else turn
    }

    private companion object {
        // Less than one pixel at the edge of a dial on a phone, so sensor noise draws no frames.
        const val WAKE_DEGREES = 0.1
        const val QUIET_DEGREES = 0.05
        const val QUIET_SECONDS = 0.25
        const val ARRIVED_DEGREES = 0.02
        const val ARRIVED_DEGREES_PER_SECOND = 0.5
        const val MAX_FRAME_GAP_SECONDS = 0.25
        const val REBASE_DEGREES = 36_000.0
    }
}
