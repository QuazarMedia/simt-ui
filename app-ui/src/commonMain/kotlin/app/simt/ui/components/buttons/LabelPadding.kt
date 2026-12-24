package app.simt.ui.components.buttons

import androidx.compose.foundation.layout.padding
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.dp

internal val BUTTON_PADDING: Dp = 8.dp
internal val LEAST_BOTTOM_PADDING: Dp = 2.dp

/**
 * Padding around an icon and its label. In a low box the bottom padding gives way first, so that
 * the label keeps its full line.
 */
internal fun Modifier.labelPadding(
    horizontal: Dp,
    vertical: Dp,
): Modifier =
    padding(start = horizontal, end = horizontal, top = vertical)
        .layout { measurable, constraints ->
            val placeable = measurable.measure(constraints.copy(minHeight = 0))
            val height = constraints.constrainHeight(placeable.height + vertical.roundToPx())
            layout(placeable.width, height) { placeable.place(0, 0) }
        }
