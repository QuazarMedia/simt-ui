package app.simt.ui.features.onboarding

import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasurePolicy
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.theme.SimtSpacing
import kotlin.math.roundToInt

private val MARGIN = SimtSpacing.x16

/** Between the light and the card, where the star stands. */
internal val GUIDE_GAP = SimtSpacing.x40
private val LIGHT_PADDING = SimtSpacing.x8
private val LIGHT_EDGE = SimtSpacing.x4
private val LIGHT_CORNER = 20.dp
private val CARD_WIDTH = 360.dp
private val CARD_CORNER = 16.dp
private val MINIMUM_CARD_WIDTH = 200.dp
private val MINIMUM_CARD_HEIGHT = 160.dp

/**
 * Places the cards of a guide, each under the layout id of its step, and tells the [stage] where
 * everything comes to rest.
 */
@Composable
internal fun GuideLayout(
    stage: GuideStage,
    motion: SurfaceMotion,
    steps: List<GuideStep>,
    anchors: GuideAnchors,
    modifier: Modifier,
    content: @Composable () -> Unit,
) {
    val insets = WindowInsets.safeDrawing
    val kept = remember { KeptLight() }
    val policy =
        MeasurePolicy { measurables, constraints ->
            val overlay = Size(constraints.maxWidth.toFloat(), constraints.maxHeight.toFloat())
            stage.overlay = overlay
            val target = stage.target
            val cards = measurables.associateBy { it.layoutId }
            val next = cards[target]
            val step = target?.let(steps::getOrNull)
            val part = step?.let { anchors.node(it.part)?.bounds }?.takeUnless { it.isEmpty }
            val light =
                part?.let {
                    guideLight(it.translate(-stage.origin), overlay, step.isRound, LIGHT_PADDING.toPx(), LIGHT_EDGE.toPx(), LIGHT_CORNER.toPx())
                } ?: kept.light
            kept.light = light
            if (next == null || light == null) {
                layout(constraints.maxWidth, constraints.maxHeight) {}
            } else {
                val area = safeArea(overlay, insets, layoutDirection)
                val placement = place(next, overlay, area, Rect(light.left, light.top, light.right, light.bottom))
                val card = placement.card
                stage.rest = GuidePose(light, 1f, 0f, placement.star, placement.side.angle, card, 1f)
                val shown = cards[stage.words]?.takeIf { stage.words != target }
                val leaving = stage.from?.card?.takeIf { shown != null }
                val placeable =
                    if (leaving != null && shown != null) {
                        shown.measure(Constraints.fixed(leaving.width.roundToInt(), leaving.height.roundToInt()))
                    } else {
                        val width = card.width.roundToInt()
                        next.measure(Constraints(minWidth = width, maxWidth = width, maxHeight = card.height.roundToInt()))
                    }
                layout(constraints.maxWidth, constraints.maxHeight) {
                    val at = stage.pose(motion)?.card ?: card
                    placeable.placeWithLayer(at.left.roundToInt(), at.top.roundToInt()) {
                        alpha = stage.pose(motion)?.cardAlpha ?: 0f
                    }
                }
            }
        }
    Layout(content, modifier, policy)
}

/** The light of a part that has left the screen stays where it was. */
private class KeptLight {
    var light: RoundRect? = null
}

private fun Density.safeArea(
    overlay: Size,
    insets: WindowInsets,
    direction: LayoutDirection,
): Rect {
    val margin = MARGIN.toPx()
    return Rect(
        left = insets.getLeft(this, direction) + margin,
        top = insets.getTop(this) + margin,
        right = overlay.width - insets.getRight(this, direction) - margin,
        bottom = overlay.height - insets.getBottom(this) - margin,
    )
}

/** A card that has to be narrower is taller, so it is placed again at its own width. */
private fun Density.place(
    card: Measurable,
    overlay: Size,
    area: Rect,
    light: Rect,
): GuidePlacement {
    val metrics = GuideMetrics(GUIDE_GAP.toPx(), Size(MINIMUM_CARD_WIDTH.toPx(), MINIMUM_CARD_HEIGHT.toPx()), CARD_CORNER.toPx())

    fun placeAt(width: Float): GuidePlacement {
        val height = card.maxIntrinsicHeight(width.roundToInt()).toFloat()
        return placeGuide(overlay, area, light, Size(width, height), metrics)
    }

    val wanted = minOf(CARD_WIDTH.toPx(), area.width).coerceAtLeast(0f)
    val placement = placeAt(wanted)
    return if (placement.card.width < wanted) placeAt(placement.card.width) else placement
}
