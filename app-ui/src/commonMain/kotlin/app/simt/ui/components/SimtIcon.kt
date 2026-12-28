package app.simt.ui.components

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.icons.forIconSize

/**
 * Draws [icon] at [size] with the line that size needs: a SIMT icon below 20 dp is heavier
 * ([forIconSize]). Every other vector is drawn as it is.
 *
 * [modifier] goes around the size, so a padding in it stays outside the icon. Give the size here and
 * not in [modifier]: a size there wins, and the line would not follow it.
 */
@Composable
public fun SimtIcon(
    icon: ImageVector,
    contentDescription: String?,
    modifier: Modifier = Modifier,
    size: Dp = 24.dp,
    tint: Color = LocalContentColor.current,
) {
    Icon(icon.forIconSize(size), contentDescription, modifier.size(size), tint)
}
