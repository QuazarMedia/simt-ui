package app.simt.ui.components.dialogs

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.center
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.unit.dp
import app.simt.ui.components.APP_STAR_HEIGHT
import app.simt.ui.components.AppStarCore
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.appStarPath
import app.simt.ui.components.drawAppStar
import app.simt.ui.components.feedback.drawSparks
import app.simt.ui.components.feedback.particleBudget
import app.simt.ui.components.feedback.sparkDirections
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import app.simt.ui.theme.goldAccent
import app.simt.ui.theme.isLight
import app.simt.ui.theme.isRed
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch

/** What moves in the dialog. Read its values while drawing only. */
@Stable
internal class RatingAnimation {
    /** From 0 to [TOP_SCORE], on its way to the chosen score. */
    val level = Animatable(0f, LEVEL_THRESHOLD)

    /** The sparks on their way, from 0 to 1. At 1 there are none. */
    val flight = Animatable(1f)
}

/** Travels to [score] in full motion, with sparks on reaching the top, and is there at once otherwise. */
@Composable
internal fun rememberRatingAnimation(score: Int): RatingAnimation {
    val animation = remember { RatingAnimation() }
    val travels = rememberSurfaceMotion() == SurfaceMotion.TRAVEL
    val target by rememberUpdatedState(score)
    // One long effect, so that a new score finds the running spring and keeps its velocity.
    LaunchedEffect(animation, travels) {
        snapshotFlow { target }.collect {
            val end = it.toFloat()
            if (travels) {
                val spring = if (it == TOP_SCORE) SimtSprings.bouncy(LEVEL_THRESHOLD) else SimtSprings.smooth(LEVEL_THRESHOLD)
                launch { animation.level.animateTo(end, spring) }
            } else {
                animation.level.snapTo(end)
            }
        }
    }
    val top = score == TOP_SCORE
    LaunchedEffect(animation, top, travels) {
        animation.flight.snapTo(1f)
        if (top && travels) {
            snapshotFlow { animation.level.value }.first { it >= TOP_SCORE }
            animation.flight.snapTo(0f)
            animation.flight.animateTo(1f, SimtMotion.exitSpec(SimtMotion.SLOW))
        }
    }
    return animation
}

/**
 * A ring with one part for each score around the star of the app icon, which stands up like a
 * needle as the level rises. It is only a picture: it says nothing to a screen reader.
 */
@Composable
internal fun RateEmblem(
    animation: RatingAnimation,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val windowWidth = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.width.toDp() }
    Spacer(
        modifier
            .size(EMBLEM_SIZE)
            .drawEmblem(animation, colors, particleBudget(windowWidth)),
    )
}

private fun Modifier.drawEmblem(
    animation: RatingAnimation,
    colors: ColorScheme,
    sparks: Int,
): Modifier =
    drawWithCache {
        val accent = colors.goldAccent
        val core = if (colors.isRed) colors.background else colors.onPrimary
        val centre = size.center
        val ringRadius = RING_RADIUS.toPx()
        val ringCorner = centre - Offset(ringRadius, ringRadius)
        val ringSize = Size(2 * ringRadius, 2 * ringRadius)
        val ring = Stroke(RING_WIDTH.toPx(), cap = StrokeCap.Round)
        val star = appStarPath()
        val starScale = STAR_HEIGHT.toPx() / APP_STAR_HEIGHT
        val directions = sparkDirections(sparks)
        val sparkColors = listOf(accent, colors.primary, colors.secondary)
        val glowRadius = GLOW_RADIUS.toPx()
        val glow =
            if (colors.isLight || colors.isRed) {
                null
            } else {
                Brush.radialGradient(
                    0f to accent.copy(alpha = 0.9f),
                    0.14f to colors.primary.copy(alpha = 0.45f),
                    0.42f to colors.secondary.copy(alpha = 0.12f),
                    1f to colors.secondary.copy(alpha = 0f),
                    center = centre,
                    radius = glowRadius,
                )
            }
        onDrawBehind {
            val level = animation.level.value
            val share = level / TOP_SCORE
            // The spring may overshoot: the needle follows it, the light stops at full.
            val light = share.coerceIn(0f, 1f)
            if (glow != null && light > 0f) drawCircle(glow, glowRadius, centre, alpha = light)
            repeat(TOP_SCORE) { index ->
                val start = RING_START + index * SEGMENT_DEGREES + GAP_DEGREES / 2
                val sweep = SEGMENT_DEGREES - GAP_DEGREES
                drawArc(colors.outlineVariant, start, sweep, false, ringCorner, ringSize, style = ring)
                val filled = (level - index).coerceIn(0f, 1f)
                if (filled > 0f) drawArc(accent, start, sweep * filled, false, ringCorner, ringSize, style = ring)
            }
            drawSparks(
                flight = animation.flight.value,
                directions = directions,
                colors = sparkColors,
                centre = centre,
                from = ringRadius,
                to = ringRadius * SPARK_REACH,
                radius = SPARK_RADIUS.toPx(),
            )
            withTransform({
                translate(centre.x, centre.y)
                rotate(LEAN_DEGREES * (1f - share), Offset.Zero)
                val grown = starScale * (REST_SCALE + (1f - REST_SCALE) * share)
                scale(grown, grown, Offset.Zero)
                // The core is the pivot of the needle, on the centre of the ring and the glow.
                translate(-AppStarCore.x, -AppStarCore.y)
            }) {
                drawAppStar(star, lerp(colors.unlit, accent, light), core)
            }
        }
    }

private val EMBLEM_SIZE = 132.dp
private val RING_RADIUS = 60.dp
private val RING_WIDTH = 6.dp
private val STAR_HEIGHT = 76.dp
private val SPARK_RADIUS = 3.5.dp

/** As far as the top of the card is from the middle of the emblem, so that the glow is not cut. */
private val GLOW_RADIUS = 90.dp

/** Where the sparks end, in radii of the ring: within one and a half with their own size. */
private const val SPARK_REACH = 1.42f

private const val RING_START = -90f
private const val SEGMENT_DEGREES = 360f / TOP_SCORE
private const val GAP_DEGREES = 14f
private const val LEAN_DEGREES = -36f
private const val REST_SCALE = 0.82f
private const val LEVEL_THRESHOLD = 0.001f
