package app.simt.ui.components.instruments

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.center
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.compose.currentStateAsState
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled

/**
 * A radar dial: an outer ring, dashed inner rings, a cross, a tick every 30 degrees and, while
 * [isSweeping], one beam. [content] places marks on it; a child without a radial position sits in
 * the middle, above the beam.
 *
 * Its radius is half of its smaller side, so give it a size. [ringRadiusFractions] are the radii of
 * the inner rings. Rings and beam are built once for a size and their colours. The beam turns in
 * its own layer, so a turn draws, composes and measures nothing again.
 *
 * The beam turns only with full motion, with system animations on and with the app resumed.
 * Otherwise it stands still at the top and asks for no frame, so that a search is still to be seen.
 * The dial says nothing to screen readers: describe it on [modifier], and say in words that a
 * search runs. Nothing is mirrored in right-to-left layouts.
 */
@Composable
public fun RadarScope(
    isSweeping: Boolean,
    modifier: Modifier = Modifier,
    ringRadiusFractions: List<Float> = emptyList(),
    color: Color = MaterialTheme.colorScheme.outline,
    sweepColor: Color = MaterialTheme.colorScheme.primary,
    content: @Composable RadialScope.() -> Unit = {},
) {
    val ticks =
        remember(color) {
            listOf(
                RadialTicks(
                    stepDegrees = TICK_STEP_DEGREES,
                    radiusFraction = TICK_RADIUS_FRACTION,
                    dotRadius = 0.75.dp,
                    color = color.copy(alpha = TICK_ALPHA),
                    length = 4.dp,
                ),
            )
        }
    val turns = isAmbientMotionAllowed()
    RadialScaffold(
        rotationDegrees = { 0f },
        modifier = modifier.radarRings(ringRadiusFractions, color.copy(alpha = RING_ALPHA)),
        ticks = ticks,
    ) {
        if (isSweeping) SweepBeam(turns, sweepColor)
        content()
    }
}

/** The outer ring, the dashed inner rings and the cross, behind all else. */
private fun Modifier.radarRings(
    ringRadiusFractions: List<Float>,
    color: Color,
): Modifier =
    drawWithCache {
        val centre = size.center
        val radius = size.minDimension / 2f
        val outer = Stroke(1.dp.toPx())
        val inner = Stroke(0.75.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(2.dp.toPx(), 3.dp.toPx())))
        val crossWidth = 0.5.dp.toPx()
        onDrawBehind {
            drawCircle(color, radius * OUTER_RING_FRACTION, centre, style = outer)
            for (index in ringRadiusFractions.indices) {
                drawCircle(color, radius * ringRadiusFractions[index], centre, style = inner)
            }
            drawLine(color, Offset(centre.x - radius, centre.y), Offset(centre.x + radius, centre.y), crossWidth)
            drawLine(color, Offset(centre.x, centre.y - radius), Offset(centre.x, centre.y + radius), crossWidth)
        }
    }

/** Whether something endless may move now (SIMT Design C17). */
@Composable
private fun isAmbientMotionAllowed(): Boolean {
    val systemScale = rememberCoroutineScope().coroutineContext[MotionDurationScale]
    val lifecycle by LocalLifecycleOwner.current.lifecycle.currentStateAsState()
    return LocalUiMotionEnabled.current &&
        LocalCosmosTier.current.allowsInfiniteAnimations &&
        systemScale?.scaleFactor != 0f &&
        lifecycle.isAtLeast(Lifecycle.State.RESUMED)
}

@Composable
private fun SweepBeam(
    turns: Boolean,
    color: Color,
) {
    val angle = if (turns) rememberSweepAngle() else null
    Spacer(
        Modifier
            .fillMaxSize()
            .graphicsLayer { rotationZ = angle?.value ?: 0f }
            .drawWithCache {
                val centre = size.center
                val radius = size.minDimension / 2f * BEAM_RADIUS_FRACTION
                val tail =
                    Brush.sweepGradient(
                        0f to Color.Transparent,
                        TAIL_START to Color.Transparent,
                        1f to color.copy(alpha = TAIL_ALPHA),
                        center = centre,
                    )
                val edge = color.copy(alpha = EDGE_ALPHA)
                val edgeWidth = 1.dp.toPx()
                onDrawBehind {
                    // A sweep gradient starts at three o'clock, a quarter turn back is the top.
                    rotate(-90f, centre) {
                        drawCircle(tail, radius, centre)
                        drawLine(edge, centre, Offset(centre.x + radius, centre.y), edgeWidth)
                    }
                }
            },
    )
}

@Composable
private fun rememberSweepAngle(): State<Float> =
    rememberInfiniteTransition(label = "RadarSweep").animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(tween(SWEEP_MILLIS, easing = LinearEasing)),
        label = "SweepAngle",
    )

private const val SWEEP_MILLIS = 2_600
private const val TICK_STEP_DEGREES = 30f
private const val TICK_RADIUS_FRACTION = 0.97f
private const val OUTER_RING_FRACTION = 0.99f
private const val BEAM_RADIUS_FRACTION = 0.98f
private const val TAIL_START = 0.78f
private const val RING_ALPHA = 0.25f
private const val TICK_ALPHA = 0.5f
private const val TAIL_ALPHA = 0.3f
private const val EDGE_ALPHA = 0.8f
