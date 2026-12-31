package app.simt.ui.components.buttons

import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.rememberTooltipState
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.layout.RowAction
import app.simt.ui.components.selectedIconSize
import app.simt.ui.icons.SimtIcons
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_add_to_favorites
import app.simt.ui.resources.simt_ui_remove_from_favorites
import org.jetbrains.compose.resources.stringResource

/**
 * Marking and unmarking a favorite as a [RowAction], with the name, star and gold of
 * [FavoriteToggleButton].
 */
@Composable
public fun favoriteAction(
    isFavorite: Boolean,
    onToggle: (Boolean) -> Unit,
): RowAction =
    RowAction(
        label = stringResource(if (isFavorite) Res.string.simt_ui_remove_from_favorites else Res.string.simt_ui_add_to_favorites),
        icon = if (isFavorite) SimtIcons.Selected.Star else SimtIcons.Star,
        iconTint = if (isFavorite) FavoriteGold else null,
        isSelected = isFavorite,
    ) { onToggle(!isFavorite) }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun FavoriteToggleButton(
    isFavorite: Boolean,
    onToggle: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
) {
    val action = favoriteAction(isFavorite, onToggle)

    TooltipBox(
        positionProvider = TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Above),
        tooltip = { PlainTooltip { Text(action.label) } },
        state = rememberTooltipState(),
    ) {
        IconButton(
            onClick = action.onClick,
            modifier = modifier,
            shape = CircleShape,
        ) {
            SimtIcon(
                icon = action.icon,
                contentDescription = action.label,
                size = selectedIconSize(action.isSelected),
                tint = action.iconTint ?: MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
    }
}

private val FavoriteGold = Color(0xFFFFD700)
