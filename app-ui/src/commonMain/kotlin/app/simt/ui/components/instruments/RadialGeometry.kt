package app.simt.ui.components.instruments

import androidx.compose.ui.geometry.Offset
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.round
import kotlin.math.sin

/** From the centre to a point [radius] away, clockwise from the top. Never mirrored. */
internal fun radialOffset(
    angleDegrees: Float,
    radius: Float,
): Offset {
    val radians = angleDegrees * (PI.toFloat() / 180f)
    return Offset(sin(radians) * radius, -cos(radians) * radius)
}

/** The angles of one turn, without those that are a whole multiple of [skipEveryDegrees]. */
internal fun radialTickAngles(
    stepDegrees: Float,
    skipEveryDegrees: Float?,
): List<Float> {
    val angles = ArrayList<Float>()
    var index = 0
    while (index * stepDegrees < 360f - ANGLE_TOLERANCE) {
        val angle = index * stepDegrees
        val skipped =
            skipEveryDegrees != null &&
                abs(angle - round(angle / skipEveryDegrees) * skipEveryDegrees) < ANGLE_TOLERANCE
        if (!skipped) angles.add(angle)
        index++
    }
    return angles
}

private const val ANGLE_TOLERANCE = 0.01f
