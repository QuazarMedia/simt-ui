package app.simt.ui.components.instruments

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextMotion
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * One set of marks around an instrument, every [stepDegrees] from the top.
 *
 * Marks are dots of [dotRadius], or, when [length] is more than zero, lines of that length
 * pointing at the centre and twice [dotRadius] wide. Their middle is at [radiusFraction] of the
 * instrument's radius. A halo of [haloRadius] is drawn under each mark. Angles that are a whole
 * multiple of [skipEveryDegrees] are left free for a stronger set.
 */
@Immutable
public data class RadialTicks(
    val stepDegrees: Float,
    val radiusFraction: Float,
    val dotRadius: Dp,
    val color: Color,
    val haloRadius: Dp = 0.dp,
    val haloColor: Color = Color.Transparent,
    val skipEveryDegrees: Float? = null,
    val length: Dp = 0.dp,
) {
    init {
        require(stepDegrees > 0f) { "stepDegrees must be more than zero" }
        require(skipEveryDegrees == null || skipEveryDegrees > 0f) { "skipEveryDegrees must be more than zero" }
    }
}

/** A short text on an instrument, [angleDegrees] clockwise from the top. [style] gives colour and size. */
@Immutable
public data class RadialLabel(
    val text: String,
    val angleDegrees: Float,
    val style: TextStyle,
)

/**
 * A round instrument whose fixed parts are drawn once and only turned.
 *
 * Its radius is half of its smaller side, so give it a size. [rotationDegrees] turns [ticks],
 * [labels] and the marks placed with [RadialScope.radialPosition], clockwise. It is read after
 * composition and measurement only: turning does neither again. Upright labels keep their feet
 * down. Nothing is mirrored in right-to-left layouts.
 *
 * Ticks and labels say nothing to screen readers. Describe the instrument on [modifier].
 */
@Composable
public fun RadialScaffold(
    rotationDegrees: () -> Float,
    modifier: Modifier = Modifier,
    ticks: List<RadialTicks> = emptyList(),
    labels: List<RadialLabel> = emptyList(),
    labelRadiusFraction: Float = 0.8f,
    uprightLabels: Boolean = true,
    content: @Composable RadialScope.() -> Unit = {},
) {
    val measurer = rememberTextMeasurer()
    val layouts = ArrayList<TextLayoutResult>(labels.size)
    for (index in labels.indices) {
        val label = labels[index]
        layouts.add(
            remember(measurer, label.text, label.style) {
                // Letters that move glide between pixels too.
                measurer.measure(label.text, label.style.copy(textMotion = TextMotion.Animated))
            },
        )
    }

    Box(modifier) {
        if (ticks.isNotEmpty()) {
            Spacer(
                Modifier
                    .matchParentSize()
                    .graphicsLayer { rotationZ = rotationDegrees() }
                    .drawWithCache {
                        val sets = ticks.map { TickPoints(it, this, size.width, size.height) }
                        onDrawBehind {
                            for (index in sets.indices) drawTicks(sets[index])
                        }
                    },
            )
        }
        if (labels.isNotEmpty()) {
            Spacer(
                Modifier
                    .matchParentSize()
                    // Its own layer, so that a turn records only the labels again.
                    .graphicsLayer {}
                    .drawWithCache {
                        val centre = Offset(size.width / 2f, size.height / 2f)
                        val radius = size.minDimension / 2f * labelRadiusFraction
                        onDrawBehind {
                            val rotation = rotationDegrees()
                            for (index in labels.indices) {
                                val angle = labels[index].angleDegrees + rotation
                                drawLabel(layouts[index], centre + radialOffset(angle, radius), if (uprightLabels) 0f else angle)
                            }
                        }
                    },
            )
        }
        RadialContent(rotationDegrees, Modifier.matchParentSize(), content)
    }
}

private fun DrawScope.drawLabel(
    layout: TextLayoutResult,
    centre: Offset,
    turnDegrees: Float,
) {
    val topLeft = Offset(centre.x - layout.size.width / 2f, centre.y - layout.size.height / 2f)
    if (turnDegrees == 0f) {
        drawText(layout, topLeft = topLeft)
    } else {
        rotate(turnDegrees, pivot = centre) { drawText(layout, topLeft = topLeft) }
    }
}

/** Positions and sizes of one tick set in pixels, worked out once per size. */
private class TickPoints(
    ticks: RadialTicks,
    density: Density,
    width: Float,
    height: Float,
) {
    val color = ticks.color
    val haloColor = ticks.haloColor
    val dotRadius = with(density) { ticks.dotRadius.toPx() }
    val haloRadius = with(density) { ticks.haloRadius.toPx() }
    val isLine = ticks.length > 0.dp
    val starts: List<Offset>
    val ends: List<Offset>

    init {
        val centre = Offset(width / 2f, height / 2f)
        val radius = minOf(width, height) / 2f * ticks.radiusFraction
        val half = with(density) { ticks.length.toPx() } / 2f
        val angles = radialTickAngles(ticks.stepDegrees, ticks.skipEveryDegrees)
        starts = angles.map { centre + radialOffset(it, radius - half) }
        ends = if (isLine) angles.map { centre + radialOffset(it, radius + half) } else starts
    }
}

private fun DrawScope.drawTicks(set: TickPoints) {
    for (index in set.starts.indices) {
        val start = set.starts[index]
        if (set.isLine) {
            val end = set.ends[index]
            if (set.haloRadius > 0f) drawLine(set.haloColor, start, end, set.haloRadius * 2f, StrokeCap.Round)
            drawLine(set.color, start, end, set.dotRadius * 2f, StrokeCap.Round)
        } else {
            if (set.haloRadius > 0f) drawCircle(set.haloColor, set.haloRadius, start)
            drawCircle(set.color, set.dotRadius, start)
        }
    }
}
