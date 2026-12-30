package app.simt.ui.features.onboarding

import androidx.compose.animation.core.Animatable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.center
import androidx.compose.ui.geometry.lerp
import androidx.compose.ui.util.lerp
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.effects.SimtMotion
import kotlin.math.PI
import kotlin.math.sin

/**
 * Everything a guide shows at one moment. [veil] is how much of the veil is there, [cover] how much
 * of it is back over the light, [angle] where the long tip of the star points.
 */
@Immutable
internal data class GuidePose(
    val light: RoundRect,
    val veil: Float,
    val cover: Float,
    val star: Offset,
    val angle: Float,
    val card: Rect,
    val cardAlpha: Float,
)

private const val HALF = 0.5f
private const val ARC_SHARE = 0.12f
private const val FULL_TURN = 360f

/** A point of the flight of the star: a slight arc beside the straight line. */
internal fun flightPoint(
    start: Offset,
    end: Offset,
    fraction: Float,
): Offset {
    val way = end - start
    val bend = sin(PI.toFloat() * fraction) * ARC_SHARE
    return start + way * fraction + Offset(way.y, -way.x) * bend
}

private fun turned(
    from: Float,
    to: Float,
    fraction: Float,
): Float {
    val shortest = ((to - from) % FULL_TURN + FULL_TURN * 1.5f) % FULL_TURN - FULL_TURN / 2f
    return from + shortest * fraction
}

/** What shows between [from] and [to]. Without travel, everything changes at the half. */
internal fun blendGuide(
    from: GuidePose,
    to: GuidePose,
    progress: Float,
    motion: SurfaceMotion,
): GuidePose {
    val isSecondHalf = progress >= HALF
    val card = if (isSecondHalf) to.card else from.card
    val cardAlpha = if (isSecondHalf) progress * 2f - 1f else from.cardAlpha * (1f - progress * 2f)
    val veil = lerp(from.veil, to.veil, progress)
    if (motion == SurfaceMotion.FADE) {
        val place = if (isSecondHalf) to else from
        val cover = if (isSecondHalf) 2f - progress * 2f else lerp(from.cover, 1f, progress * 2f)
        return place.copy(veil = veil, cover = cover, card = card, cardAlpha = cardAlpha)
    }
    return GuidePose(
        light = lerp(from.light, to.light, progress),
        veil = veil,
        cover = lerp(from.cover, to.cover, progress),
        star = flightPoint(from.star, to.star, progress),
        angle = turned(from.angle, to.angle, progress),
        card = card,
        cardAlpha = cardAlpha,
    )
}

/** How a guide begins: no veil yet, the star in the middle, the light closed on its part. */
private fun opening(
    to: GuidePose,
    overlay: Size,
    motion: SurfaceMotion,
): GuidePose =
    GuidePose(
        light = RoundRect(Rect(to.light.center, 0f), CornerRadius.Zero),
        veil = 0f,
        cover = if (motion == SurfaceMotion.FADE) 1f else 0f,
        star = overlay.center,
        angle = 0f,
        card = Rect.Zero,
        cardAlpha = 0f,
    )

private val RoundRect.center: Offset get() = Offset((left + right) / 2f, (top + bottom) / 2f)

/** The flight of a guide from one step to the next. Read its values in layout and draw only. */
@Stable
internal class GuideStage {
    /** The step flown to, null until the guide shows. */
    var target by mutableStateOf<Int?>(null)
        private set

    /** The step the card speaks about: it changes half way. */
    var words by mutableIntStateOf(0)
        private set

    /** Counts the flights to be flown. */
    var flight by mutableIntStateOf(0)
        private set

    /** Where everything stands once it has arrived, told by the layout. */
    var rest by mutableStateOf<GuidePose?>(null)

    var origin by mutableStateOf(Offset.Zero)
    var overlay = Size.Zero
    val progress = Animatable(1f)
    val ring = Animatable(1f)

    /** How much of the whole guide is there: it falls to nothing when the guide ends. */
    val presence = Animatable(1f)

    /** Where the flight left from, null for the first one. */
    var from by mutableStateOf<GuidePose?>(null)
        private set

    fun start(
        to: GuidePose,
        motion: SurfaceMotion,
    ): GuidePose = from ?: opening(to, overlay, motion)

    fun pose(motion: SurfaceMotion): GuidePose? = rest?.let { blendGuide(start(it, motion), it, progress.value, motion) }

    /** Sets out for [step] from wherever everything is now. */
    suspend fun aim(
        step: Int,
        motion: SurfaceMotion,
    ) {
        if (step == target) return
        progress.stop()
        ring.stop()
        from = if (target == null) null else pose(motion)
        if (from == null || motion == SurfaceMotion.NONE) words = step
        target = step
        if (motion == SurfaceMotion.NONE) {
            progress.snapTo(1f)
            ring.snapTo(1f)
        } else {
            progress.snapTo(0f)
            ring.snapTo(if (motion == SurfaceMotion.TRAVEL) 0f else 1f)
            flight++
        }
    }

    suspend fun fly(motion: SurfaceMotion) {
        val step = target ?: return
        if (motion != SurfaceMotion.NONE && progress.value < 1f) {
            val duration = if (motion == SurfaceMotion.TRAVEL) SimtMotion.MEDIUM else SimtMotion.FAST
            progress.animateTo(1f, SimtMotion.standardSpec(duration)) { if (value >= HALF) words = step }
        }
        progress.snapTo(1f)
        words = step
        if (motion == SurfaceMotion.TRAVEL && ring.value < 1f) {
            ring.animateTo(1f, SimtMotion.standardSpec(SimtMotion.MEDIUM))
        } else {
            ring.snapTo(1f)
        }
    }

    /** Fades everything out and stops a flight that is still under way. */
    suspend fun leave(motion: SurfaceMotion) {
        presence.animateTo(0f, motion.exitSpec())
        progress.stop()
        ring.stop()
    }
}
