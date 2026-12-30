package app.simt.ui.components.chips

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.theme.SimtSpacing

/**
 * A small label that only informs, such as what a session records. It takes no click and is no
 * button to a screen reader, and it is lower than a touch target, so that nobody takes it for one.
 *
 * It is filled; with [isMuted], for something that is off or not available, it is an outline, so the
 * two differ by more than colour. A screen reader reads [text] alone: give the state as a
 * `stateDescription` through [modifier]. [icon] is decoration. The colours are those of the theme,
 * for a chip on one of its surfaces.
 */
@Composable
public fun InfoChip(
    text: String,
    modifier: Modifier = Modifier,
    icon: ImageVector? = null,
    isMuted: Boolean = false,
) {
    val colors = MaterialTheme.colorScheme
    val content = if (isMuted) colors.onSurfaceVariant else colors.onSurface
    val look =
        if (isMuted) {
            Modifier.border(BorderStroke(1.dp, colors.outline.copy(alpha = BORDER_ALPHA)), ChipShape)
        } else {
            Modifier.background(colors.surfaceContainerHighest, ChipShape)
        }
    Row(
        modifier =
            modifier
                .semantics(mergeDescendants = true) {}
                .then(look)
                .heightIn(min = IconSize + SimtSpacing.x4 * 2)
                .padding(horizontal = SimtSpacing.x8, vertical = SimtSpacing.x4),
        horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x4),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        if (icon != null) {
            SimtIcon(icon = icon, contentDescription = null, size = IconSize, tint = content)
        }
        Text(text = text, style = MaterialTheme.typography.labelSmall, color = content)
    }
}

private val ChipShape = RoundedCornerShape(8.dp)
private val IconSize = 18.dp

/** Enough to see the shape of a muted chip on a dark red surface, and quieter than a button's outline. */
private const val BORDER_ALPHA = 0.6f
