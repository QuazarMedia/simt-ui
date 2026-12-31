package app.simt.ui.components

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * A ring set off from the edge by [gap], so that focus shows by shape and not by colour alone. It is
 * drawn outside the bounds, so put it before anything that clips or makes a layer.
 */
internal fun Modifier.focusRing(
    visible: Boolean,
    color: Color,
    shape: Shape,
    gap: Dp = FOCUS_RING_GAP,
): Modifier =
    drawWithContent {
        drawContent()
        if (visible) {
            val stroke = FOCUS_RING_WIDTH.toPx()
            val outset = gap.toPx() + stroke / 2
            val outline = shape.createOutline(Size(size.width + 2 * outset, size.height + 2 * outset), layoutDirection, this)
            translate(-outset, -outset) { drawOutline(outline, color, style = Stroke(stroke)) }
        }
    }

private val FOCUS_RING_WIDTH = 2.dp
private val FOCUS_RING_GAP = 3.dp
