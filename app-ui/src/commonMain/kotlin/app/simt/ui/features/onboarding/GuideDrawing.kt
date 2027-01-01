package app.simt.ui.features.onboarding

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Fill
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.withTransform
import androidx.compose.ui.unit.dp
import app.simt.ui.components.APP_STAR_HEIGHT
import app.simt.ui.components.AppStarCore
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.appStarPath
import app.simt.ui.components.drawAppStar
import kotlin.math.ceil
import kotlin.math.floor
import kotlin.math.min

private const val VEIL_ALPHA = 0.86f
private const val GLOW_ALPHA = 0.35f

private const val TAIL_DOTS = 5
private const val TAIL_LAG = 0.06f
private const val TAIL_FADE = 4f

private val STAR_SIZE = 32.dp

/** The glow is centred on the core and stays in the gap the star stands in, off card and light. */
private val GLOW_RADIUS = GUIDE_GAP / 2 - STAR_SIZE * (AppStarCore.y / APP_STAR_HEIGHT)
private val TAIL_RADIUS = 4.dp
private val RING_STROKE = 2.dp
private val RING_REACH = 24.dp

internal class GuideColors(
    val veil: Color,
    val accent: Color,
    val core: Color,
    val hasGlow: Boolean,
)

/** Draws the veil, the light and its ring under the content, and the star with its tail over it. */
internal fun Modifier.drawGuide(
    stage: GuideStage,
    motion: SurfaceMotion,
    colors: GuideColors,
): Modifier =
    drawWithCache {
        val stroke = Stroke(RING_STROKE.toPx())
        val hole = Path()
        val star = appStarPath()
        val starScale = STAR_SIZE.toPx() / APP_STAR_HEIGHT
        val core = AppStarCore * starScale
        val glow =
            if (colors.hasGlow) {
                Brush.radialGradient(
                    listOf(colors.accent.copy(alpha = GLOW_ALPHA), colors.accent.copy(alpha = 0f)),
                    center = core,
                    radius = GLOW_RADIUS.toPx(),
                )
            } else {
                null
            }
        onDrawWithContent {
            val pose = stage.pose(motion)
            if (pose == null) {
                drawContent()
                return@onDrawWithContent
            }
            val veil = colors.veil.copy(alpha = VEIL_ALPHA * pose.veil)
            drawVeil(pose.light, veil, hole)
            if (pose.cover > 0f) drawLight(pose.light, veil.copy(alpha = veil.alpha * pose.cover))
            val ring = stage.ring.value
            if (ring > 0f) {
                drawLight(pose.light, colors.accent.copy(alpha = ring * (1f - pose.cover)), stroke, (1f - ring) * RING_REACH.toPx())
            }
            drawContent()
            val alpha = 1f - pose.cover
            if (motion == SurfaceMotion.TRAVEL) drawTail(stage, colors.accent)
            withTransform({
                translate(pose.star.x, pose.star.y)
                rotate(pose.angle, Offset.Zero)
            }) {
                glow?.let { drawCircle(it, GLOW_RADIUS.toPx(), core, alpha) }
                withTransform({
                    scale(starScale, starScale, Offset.Zero)
                }) {
                    drawAppStar(star, colors.accent, colors.core, alpha)
                }
            }
        }
    }

/** Four rectangles around the whole pixels of the light, and a path for that box alone. */
private fun DrawScope.drawVeil(
    light: RoundRect,
    color: Color,
    hole: Path,
) {
    val left = floor(light.left)
    val top = floor(light.top)
    val right = ceil(light.right)
    val bottom = ceil(light.bottom)
    drawRect(color, Offset.Zero, Size(size.width, top))
    drawRect(color, Offset(0f, bottom), Size(size.width, size.height - bottom))
    drawRect(color, Offset(0f, top), Size(left, bottom - top))
    drawRect(color, Offset(right, top), Size(size.width - right, bottom - top))
    hole.reset()
    hole.fillType = PathFillType.EvenOdd
    hole.addRect(Rect(left, top, right, bottom))
    hole.addRoundRect(light)
    drawPath(hole, color)
}

/** The shape of the light, [outset] pixels around it. */
private fun DrawScope.drawLight(
    light: RoundRect,
    color: Color,
    stroke: Stroke? = null,
    outset: Float = 0f,
) {
    drawRoundRect(
        color = color,
        topLeft = Offset(light.left - outset, light.top - outset),
        size = Size(light.width + 2 * outset, light.height + 2 * outset),
        cornerRadius = CornerRadius(light.topLeftCornerRadius.x + outset),
        style = stroke ?: Fill,
    )
}

/** Dots on the way behind the flying star, smaller the farther back, gone when it arrives. */
private fun DrawScope.drawTail(
    stage: GuideStage,
    color: Color,
) {
    val progress = stage.progress.value
    val to = stage.rest ?: return
    if (progress >= 1f) return
    val from = stage.start(to, SurfaceMotion.TRAVEL)
    val strength = min(1f, (1f - progress) * TAIL_FADE)
    for (dot in 1..TAIL_DOTS) {
        val at = progress - dot * TAIL_LAG
        if (at <= 0f) break
        val radius = TAIL_RADIUS.toPx() * (1f - dot / (TAIL_DOTS + 1f)) * strength
        drawCircle(color, radius, flightPoint(from.star, to.star, at))
    }
}
