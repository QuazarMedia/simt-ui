package app.simt.ui.internal

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp

/**
 * Takes [width] by [height] in the layout while [content] keeps its own size, centred over that room.
 * For a control that has to be larger under the finger than the place it has.
 */
@Composable
internal fun Overhang(
    width: Dp,
    height: Dp,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    Layout(content = content, modifier = modifier) { measurables, _ ->
        val placeable = measurables.single().measure(Constraints())
        val room = width.roundToPx()
        val tall = height.roundToPx()
        layout(room, tall) { placeable.place((room - placeable.width) / 2, (tall - placeable.height) / 2) }
    }
}
