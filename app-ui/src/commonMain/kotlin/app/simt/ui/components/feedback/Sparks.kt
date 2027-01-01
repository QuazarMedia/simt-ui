package app.simt.ui.components.feedback

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/** The particle budget of the form factor that is [width] wide. */
internal fun particleBudget(width: Dp): Int =
    when {
        width < 240.dp -> 0
        width < 600.dp -> 8
        width < 1200.dp -> 12
        else -> 16
    }

/** [count] unit vectors evenly round the circle, the first straight up. */
internal fun sparkDirections(count: Int): List<Offset> =
    List(count) {
        val angle = 2.0 * PI * it / count
        Offset(sin(angle).toFloat(), -cos(angle).toFloat())
    }

/**
 * Sparks on their way from [from] to [to] pixels away from [centre], shrinking to half of [radius]
 * and fading. Nothing is drawn once [flight] has reached 1.
 */
internal fun DrawScope.drawSparks(
    flight: Float,
    directions: List<Offset>,
    colors: List<Color>,
    centre: Offset,
    from: Float,
    to: Float,
    radius: Float,
) {
    if (flight >= 1f || colors.isEmpty()) return
    val distance = from + (to - from) * flight
    for (index in directions.indices) {
        drawCircle(
            color = colors[index % colors.size],
            radius = radius * (1f - flight / 2f),
            center = centre + directions[index] * distance,
            alpha = 1f - flight,
        )
    }
}
