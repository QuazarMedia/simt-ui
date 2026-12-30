package app.simt.ui.features.onboarding

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import kotlin.math.max
import kotlin.math.min

/** Where the card is, seen from the light. [angle] turns the long tip of the star from up to the light. */
internal enum class GuideSide(
    val angle: Float,
) {
    BELOW(0f),
    ABOVE(180f),
    LEFT(90f),
    RIGHT(-90f),
}

/** The place of the card and of the star beside a light, in the coordinates of the overlay. */
internal data class GuidePlacement(
    val side: GuideSide,
    val card: Rect,
    val star: Offset,
)

/** The pixel sizes a placement keeps to. [corner] is the part of a card edge the star stays clear of. */
internal data class GuideMetrics(
    val gap: Float,
    val minimum: Size,
    val corner: Float,
)

private const val FALLBACK_HEIGHT_SHARE = 0.6f

/** The opening around [part]: a little larger, inside the overlay, round or with [corner] corners. */
internal fun guideLight(
    part: Rect,
    overlay: Size,
    isRound: Boolean,
    padding: Float,
    edge: Float,
    corner: Float,
): RoundRect {
    val left = max(part.left - padding, edge)
    val top = max(part.top - padding, edge)
    val right = max(left, min(part.right + padding, overlay.width - edge))
    val bottom = max(top, min(part.bottom + padding, overlay.height - edge))
    val half = min(right - left, bottom - top) / 2f
    return RoundRect(left, top, right, bottom, CornerRadius(if (isRound) half else min(corner, half)))
}

/**
 * Puts a card of the [wanted] size beside [light], inside [area], the part of an [overlay] that is
 * safe to use. The card of the result is smaller than wanted where there is not enough room.
 */
internal fun placeGuide(
    overlay: Size,
    area: Rect,
    light: Rect,
    wanted: Size,
    metrics: GuideMetrics,
): GuidePlacement {
    fun room(side: GuideSide): Rect =
        when (side) {
            GuideSide.BELOW -> Rect(area.left, max(area.top, light.bottom + metrics.gap), area.right, area.bottom)
            GuideSide.ABOVE -> Rect(area.left, area.top, area.right, min(area.bottom, light.top - metrics.gap))
            GuideSide.LEFT -> Rect(area.left, area.top, min(area.right, light.left - metrics.gap), area.bottom)
            GuideSide.RIGHT -> Rect(max(area.left, light.right + metrics.gap), area.top, area.right, area.bottom)
        }

    val beside = listOf(GuideSide.RIGHT, GuideSide.LEFT).sortedByDescending { room(it).width }
    val stacked = listOf(GuideSide.BELOW, GuideSide.ABOVE)
    val order = if (overlay.height >= overlay.width) stacked + beside else beside + stacked
    val side =
        order.firstOrNull { room(it).width >= wanted.width && room(it).height >= wanted.height }
            ?: order
                .filter { room(it).width >= metrics.minimum.width && room(it).height >= metrics.minimum.height }
                .maxByOrNull { min(room(it).width, wanted.width) * min(room(it).height, wanted.height) }
            ?: return placeOver(area, light, wanted, metrics)
    val space = room(side)
    val width = min(wanted.width, space.width)
    val height = min(wanted.height, space.height)
    val left =
        when (side) {
            GuideSide.BELOW, GuideSide.ABOVE -> centred(light.center.x, width, space.left, space.right)
            GuideSide.LEFT -> space.right - width
            GuideSide.RIGHT -> space.left
        }
    val top =
        when (side) {
            GuideSide.BELOW -> space.top
            GuideSide.ABOVE -> space.bottom - height
            GuideSide.LEFT, GuideSide.RIGHT -> centred(light.center.y, height, space.top, space.bottom)
        }
    val card = Rect(Offset(left, top), Size(width, height))
    return GuidePlacement(side, card, starBeside(side, card, light, metrics.gap / 2f, metrics.corner))
}

/** No side has room: the card covers a part of the light, as little of it as it can. */
private fun placeOver(
    area: Rect,
    light: Rect,
    wanted: Size,
    metrics: GuideMetrics,
): GuidePlacement {
    val size = Size(min(wanted.width, area.width), min(wanted.height, area.height * FALLBACK_HEIGHT_SHARE))
    val left = centred(light.center.x, size.width, area.left, area.right)
    val atBottom = Rect(Offset(left, area.bottom - size.height), size)
    val atTop = Rect(Offset(left, area.top), size)
    val isBottom = covered(atBottom, light) <= covered(atTop, light)
    val side = if (isBottom) GuideSide.BELOW else GuideSide.ABOVE
    val card = if (isBottom) atBottom else atTop
    return GuidePlacement(side, card, starBeside(side, card, light, 0f, metrics.corner))
}

private fun covered(
    card: Rect,
    light: Rect,
): Float {
    val both = card.intersect(light)
    return max(0f, both.width) * max(0f, both.height)
}

private fun centred(
    center: Float,
    length: Float,
    start: Float,
    end: Float,
): Float = (center - length / 2f).coerceIn(start, max(start, end - length))

/** The star, [distance] off the card edge that faces the light, level with the light along it. */
private fun starBeside(
    side: GuideSide,
    card: Rect,
    light: Rect,
    distance: Float,
    corner: Float,
): Offset {
    fun along(
        center: Float,
        start: Float,
        end: Float,
    ): Float = if (end - start < 2 * corner) (start + end) / 2f else center.coerceIn(start + corner, end - corner)

    return when (side) {
        GuideSide.BELOW -> Offset(along(light.center.x, card.left, card.right), card.top - distance)
        GuideSide.ABOVE -> Offset(along(light.center.x, card.left, card.right), card.bottom + distance)
        GuideSide.LEFT -> Offset(card.right + distance, along(light.center.y, card.top, card.bottom))
        GuideSide.RIGHT -> Offset(card.left - distance, along(light.center.y, card.top, card.bottom))
    }
}
