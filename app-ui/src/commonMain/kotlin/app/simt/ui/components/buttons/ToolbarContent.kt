package app.simt.ui.components.buttons

import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Menu
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.Placeable
import androidx.compose.ui.layout.SubcomposeLayout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp

private enum class ToolbarSlot { MEASURE, PREFIX, ACTIONS, SUFFIX }

/**
 * Sizes the bar from its labels. The ends stay fixed while the middle has room for its widest
 * action; if not, the ends and the middle scroll together.
 */
@Composable
internal fun ToolbarContent(
    actions: List<IconLabelAction>,
    leastHeight: Dp,
    itemSpacing: Dp,
    contentPadding: PaddingValues,
    isRedMode: Boolean,
    prefix: (@Composable (extraHeight: () -> Dp) -> Unit)?,
    suffix: (@Composable (extraHeight: () -> Dp) -> Unit)?,
    actionsRow: @Composable (Modifier) -> Unit,
) {
    val layoutDirection = LocalLayoutDirection.current
    val defaultColor = MaterialTheme.colorScheme.primary
    val hasEnds = prefix != null || suffix != null
    val scrollState = rememberScrollState()
    // Read by the dividers when they are measured, after the bar height is known.
    val extra = remember { mutableStateOf(0.dp) }
    val extraHeight = remember { { extra.value } }

    BoxWithConstraints(modifier = Modifier.fillMaxWidth(), propagateMinConstraints = true) {
        val viewport = constraints.maxWidth
        // Only a bar with fixed ends can run out of room for its middle.
        val scroll = if (hasEnds) Modifier.horizontalScroll(scrollState) else Modifier

        SubcomposeLayout(modifier = Modifier.fillMaxWidth().then(scroll)) { incoming ->
            val items =
                subcompose(ToolbarSlot.MEASURE) {
                    actions.forEach { action ->
                        ActionButton(action, defaultColor, isRedMode, forMeasurement = true)
                    }
                    // Stands for a labelled button in a fixed end.
                    if (hasEnds) {
                        IconLabelButton(
                            onClick = {},
                            icon = Icons.Default.Menu,
                            label = "A",
                            color = Color.Transparent,
                            modifier = Modifier.clearAndSetSemantics {},
                        )
                    }
                }.map { it.measure(Constraints()) }

            // A button keeps its full bottom padding only when there is room for it.
            val tallest = items.maxOfOrNull { it.height } ?: 0
            val needed = tallest - (BUTTON_PADDING - LEAST_BOTTOM_PADDING).roundToPx()
            val barHeight = incoming.constrainHeight(maxOf(leastHeight.roundToPx(), needed))
            extra.value = (barHeight - leastHeight.roundToPx()).coerceAtLeast(0).toDp()

            fun end(
                slot: ToolbarSlot,
                content: (@Composable (() -> Dp) -> Unit)?,
            ): Placeable? =
                content?.let {
                    subcompose(slot) { it(extraHeight) }
                        .single()
                        .measure(Constraints(maxWidth = viewport, minHeight = barHeight, maxHeight = barHeight))
                }

            val start = end(ToolbarSlot.PREFIX, prefix)
            val finish = end(ToolbarSlot.SUFFIX, suffix)
            val endsWidth = (start?.width ?: 0) + (finish?.width ?: 0)

            val actionItems = items.take(actions.size)
            val padding =
                (
                    contentPadding.calculateLeftPadding(layoutDirection) +
                        contentPadding.calculateRightPadding(layoutDirection)
                ).roundToPx()
            val widest = actionItems.maxOfOrNull { it.width } ?: 0
            val spacing = (actions.size - 1).coerceAtLeast(0) * itemSpacing.roundToPx()
            val natural = actionItems.sumOf { it.width } + spacing + padding
            val bounded = viewport != Constraints.Infinity
            val room = if (bounded) (viewport - endsWidth).coerceAtLeast(0) else natural
            val crowded = hasEnds && widest + padding > room
            // Crowded, the middle shows every action and the bar scrolls instead.
            val middleWidth = if (crowded) maxOf(room, natural) else room
            val middle =
                subcompose(ToolbarSlot.ACTIONS) { actionsRow(Modifier) }
                    .single()
                    .measure(Constraints.fixed(middleWidth, barHeight))

            layout(endsWidth + middle.width, barHeight) {
                start?.placeRelative(0, 0)
                middle.placeRelative(start?.width ?: 0, 0)
                finish?.placeRelative((start?.width ?: 0) + middle.width, 0)
            }
        }
    }
}
