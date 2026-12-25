package app.simt.ui.components.instruments

import androidx.compose.foundation.layout.Spacer
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.abs

/**
 * A solid arc between two angles on an instrument, for a reading such as how far there is to turn.
 *
 * It starts at [startDegrees] clockwise from the top and runs [sweepDegrees], clockwise when the
 * sweep is positive and counter-clockwise when it is negative. Both are read in the draw phase only,
 * so a new value recomposes and measures nothing. A NaN or infinite value, or a sweep of zero, draws
 * no arc. A sweep is at most a full turn. Nothing is mirrored in right-to-left layouts.
 *
 * The middle of the stroke is at [radiusFraction] of the radius, which is half of the smaller side,
 * so give it a size. In a `RadialScope` use `Modifier.fillMaxSize()`, and add the instrument's
 * rotation to [startDegrees] yourself. A [trackColor] draws a quiet full circle under the arc.
 *
 * The arc is a line, not a glow: status is never carried by light (C27). It says nothing to screen
 * readers, so the words beside it say the same thing.
 */
@Composable
public fun SweepArc(
    startDegrees: () -> Float,
    sweepDegrees: () -> Float,
    modifier: Modifier = Modifier,
    radiusFraction: Float = 1f,
    strokeWidth: Dp = 4.dp,
    color: Color = MaterialTheme.colorScheme.primary,
    trackColor: Color = Color.Transparent,
) {
    Spacer(
        modifier.drawWithCache {
            val radius = size.minDimension / 2f * radiusFraction
            val topLeft = Offset(size.width / 2f - radius, size.height / 2f - radius)
            val arcSize = Size(radius * 2f, radius * 2f)
            val stroke = Stroke(strokeWidth.toPx(), cap = StrokeCap.Round)
            val centre = Offset(size.width / 2f, size.height / 2f)
            onDrawBehind {
                if (radius <= 0f) return@onDrawBehind
                if (trackColor != Color.Transparent) drawCircle(trackColor, radius, centre, style = stroke)
                val start = startDegrees()
                val sweep = sweepDegrees()
                if (!start.isFinite() || !sweep.isFinite() || abs(sweep) == 0f) return@onDrawBehind
                drawArc(
                    color = color,
                    // Compose counts from the right, an instrument from the top.
                    startAngle = start % FULL_TURN - QUARTER_TURN,
                    sweepAngle = sweep.coerceIn(-FULL_TURN, FULL_TURN),
                    useCenter = false,
                    topLeft = topLeft,
                    size = arcSize,
                    style = stroke,
                )
            }
        },
    )
}

private const val FULL_TURN = 360f
private const val QUARTER_TURN = 90f
