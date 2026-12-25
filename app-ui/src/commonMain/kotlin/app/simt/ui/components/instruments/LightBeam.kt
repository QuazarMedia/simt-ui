package app.simt.ui.components.instruments

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.remember
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.math.PI
import kotlin.math.atan2
import kotlin.math.sin

/** The look of a beam of light, made once and drawn anywhere with [drawLightBeam]. */
@Stable
public class LightBeam internal constructor(
    internal val startWidth: Float,
    internal val endWidth: Float,
    internal val leastPulseRadius: Float,
    internal val pulses: Int,
    color: Color,
    pulseColor: Color,
    startAlpha: Float,
    endAlpha: Float,
    isSoft: Boolean,
) {
    /** Along x a beam is 1 long, and across it has its real width. */
    internal val shapes: List<BeamShape> = (if (isSoft) SOFT_SHAPES else SOLID_SHAPES).map { BeamShape(beamPath(it.width), it.alpha) }

    internal val light: Brush = Brush.horizontalGradient(0f to color.fadedTo(startAlpha), 1f to color.fadedTo(endAlpha), startX = 0f, endX = 1f)

    internal val pulseLight: Brush =
        if (isSoft) {
            Brush.radialGradient(
                0f to pulseColor,
                PULSE_CORE to pulseColor.fadedTo(PULSE_EDGE_ALPHA),
                1f to pulseColor.fadedTo(0f),
                center = Offset.Zero,
                radius = 1f,
            )
        } else {
            Brush.radialGradient(0f to pulseColor, 1f to pulseColor, center = Offset.Zero, radius = 1f)
        }

    private fun beamPath(share: Float) =
        Path().apply {
            moveTo(0f, -startWidth * share / 2f)
            lineTo(1f, -endWidth * share / 2f)
            lineTo(1f, endWidth * share / 2f)
            lineTo(0f, startWidth * share / 2f)
            close()
        }
}

internal class BeamShape(
    val path: Path,
    val alpha: Float,
)

/** One layer of a beam: its share of the width and its opacity. Together they fade towards the sides. */
private class Layer(
    val width: Float,
    val alpha: Float,
)

/**
 * Remembers a beam of light for [drawLightBeam].
 *
 * The beam gets wider or narrower on its way from [startWidth] to [endWidth], and brighter or weaker
 * from [startAlpha] to [endAlpha]. Its sides fade out. With [isSoft] false it is one solid shape
 * without any glow, for astronomy red and forced colours.
 *
 * [pulses] small lights can travel along it, see `flow` in [drawLightBeam]. They count against the
 * particles of the screen.
 */
@Composable
public fun rememberLightBeam(
    color: Color,
    startWidth: Dp = 6.dp,
    endWidth: Dp = startWidth,
    startAlpha: Float = 1f,
    endAlpha: Float = 1f,
    isSoft: Boolean = true,
    pulses: Int = 3,
    pulseColor: Color = color,
): LightBeam {
    val density = LocalDensity.current
    return remember(density, color, startWidth, endWidth, startAlpha, endAlpha, isSoft, pulses, pulseColor) {
        with(density) {
            LightBeam(
                startWidth = startWidth.toPx(),
                endWidth = endWidth.toPx(),
                leastPulseRadius = LEAST_PULSE_RADIUS.toPx(),
                pulses = pulses.coerceAtLeast(0),
                color = color,
                pulseColor = pulseColor,
                startAlpha = startAlpha,
                endAlpha = endAlpha,
                isSoft = isSoft,
            )
        }
    }
}

/**
 * Draws [beam] from [start] to [end], in the pixels of this scope. It makes no path and no brush, so
 * both points may change on every frame. Equal points, or one that is not finite, draw nothing.
 *
 * [flow] runs from 0 to 1 and then starts again: the lights of the beam travel from [start] to [end]
 * with it, evenly spaced, and appear and vanish at the ends. NaN draws none, which is the value for
 * reduced motion.
 *
 * A beam is light, and status is never carried by light (C27): also say what it means with words, a
 * mark or a line. Text on it needs a ground of its own.
 */
public fun DrawScope.drawLightBeam(
    beam: LightBeam,
    start: Offset,
    end: Offset,
    alpha: Float = 1f,
    flow: Float = Float.NaN,
) {
    val way = end - start
    val length = way.getDistance()
    if (!length.isFinite() || length == 0f || alpha <= 0f) return
    withTransform({
        translate(start.x, start.y)
        rotate(atan2(way.y, way.x) * DEGREES_PER_RADIAN, Offset.Zero)
    }) {
        scale(length, 1f, Offset.Zero) {
            for (shape in beam.shapes) drawPath(shape.path, beam.light, alpha = (shape.alpha * alpha).coerceIn(0f, 1f))
        }
        if (!flow.isFinite()) return@withTransform
        for (index in 0 until beam.pulses) {
            val along = (flow + index.toFloat() / beam.pulses).mod(1f)
            val radius = maxOf(beam.leastPulseRadius, (beam.startWidth + (beam.endWidth - beam.startWidth) * along) / 2f)
            withTransform({
                translate(length * along, 0f)
                scale(radius, radius, Offset.Zero)
            }) {
                drawCircle(beam.pulseLight, radius = 1f, center = Offset.Zero, alpha = (sin(along * PI.toFloat()) * alpha).coerceIn(0f, 1f))
            }
        }
    }
}

private fun Color.fadedTo(share: Float): Color = copy(alpha = alpha * share.coerceIn(0f, 1f))

private val SOFT_SHAPES = listOf(Layer(width = 1f, alpha = 0.14f), Layer(width = 0.6f, alpha = 0.2f), Layer(width = 0.3f, alpha = 0.3f), Layer(width = 0.12f, alpha = 0.9f))
private val SOLID_SHAPES = listOf(Layer(width = 0.3f, alpha = 1f))

private val LEAST_PULSE_RADIUS = 3.dp
private const val PULSE_CORE = 0.35f
private const val PULSE_EDGE_ALPHA = 0.7f
private const val DEGREES_PER_RADIAN = 180f / PI.toFloat()
