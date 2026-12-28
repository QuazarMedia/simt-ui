package app.simt.ui.icons

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.LayoutDirection

/**
 * Draws the status dot, for unread, live or online only, over an icon of
 * [SimtIcons.Status] or [SimtIcons.StatusSelected]. Put it on the icon's own
 * modifier, after its size and before any padding inside it. The dot has no
 * meaning to a screen reader, so say the same in text.
 *
 * [mirrored] is the `autoMirror` of the icon underneath: an icon that points
 * somewhere flips in a right-to-left layout, and the room for the dot with it.
 */
public fun Modifier.simtStatusDot(
    color: Color,
    mirrored: Boolean = false,
): Modifier =
    drawWithContent {
        drawContent()
        // The icon is drawn as large as fits, in the middle.
        val side = size.minDimension
        val unit = side / GRID
        val x = if (mirrored && layoutDirection == LayoutDirection.Rtl) GRID - STATUS_X else STATUS_X
        drawCircle(
            color = color,
            radius = STATUS_RADIUS * unit,
            center = Offset((size.width - side) / 2 + x * unit, (size.height - side) / 2 + STATUS_Y * unit),
        )
    }
