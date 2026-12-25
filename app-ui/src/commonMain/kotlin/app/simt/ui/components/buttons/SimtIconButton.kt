package app.simt.ui.components.buttons

import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonColors
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.LocalContentColor
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.LongPressTooltip

/**
 * An icon button that always has a name: a screen reader reads [label], and a long press shows it,
 * also while the button is off.
 *
 * @param modifier for the place and the size, such as `align`, `padding` or `size`.
 * @param buttonModifier for the button itself, such as a background, a test tag or semantics.
 */
@Composable
public fun SimtIconButton(
    icon: ImageVector,
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    buttonModifier: Modifier = Modifier,
    enabled: Boolean = true,
    tint: Color = Color.Unspecified,
    iconSize: Dp = 24.dp,
    colors: IconButtonColors = IconButtonDefaults.iconButtonColors(),
) {
    SimtIconButton(label, onClick, modifier, buttonModifier, enabled, colors) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            modifier = Modifier.size(iconSize),
            tint = if (tint == Color.Unspecified) LocalContentColor.current else tint,
        )
    }
}

/** The same button for a [content] that is more than one icon. [content] does not name itself: [label] does. */
@Composable
public fun SimtIconButton(
    label: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    buttonModifier: Modifier = Modifier,
    enabled: Boolean = true,
    colors: IconButtonColors = IconButtonDefaults.iconButtonColors(),
    content: @Composable () -> Unit,
) {
    LongPressTooltip(text = label, modifier = modifier) {
        IconButton(
            onClick = onClick,
            modifier = buttonModifier.semantics { contentDescription = label },
            enabled = enabled,
            colors = colors,
            content = content,
        )
    }
}
