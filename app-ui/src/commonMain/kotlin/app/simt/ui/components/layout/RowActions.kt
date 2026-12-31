package app.simt.ui.components.layout

import androidx.compose.foundation.layout.Box
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.compositionLocalOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import app.simt.ui.effects.LongPressTooltip
import app.simt.ui.icons.SimtIcons

/**
 * One thing a person can do with a row or a title. One list of these feeds the buttons of a
 * [TitleActionsRow], the swipe, the menu and the screen reader.
 *
 * @param iconTint the color of the icon; none for a destructive or disabled action.
 * @param isSelected the action stands for a state that is on: its button draws the icon a little larger.
 * @param modifier goes on the button or the menu item of the action, for example for a test tag.
 */
@Immutable
public data class RowAction(
    val label: String,
    val icon: ImageVector,
    val isDestructive: Boolean = false,
    val enabled: Boolean = true,
    val iconTint: Color? = null,
    val isSelected: Boolean = false,
    val modifier: Modifier = Modifier,
    val onClick: () -> Unit,
)

/** [RowAction.iconTint] where it applies: the colors of a destructive or disabled action say more. */
internal val RowAction.ownTint: Color?
    get() = iconTint.takeIf { enabled && !isDestructive }

/**
 * The actions of the row being drawn. [SwipeActions] provides it and [RecordRow] reads it, so that
 * the actions behind the swipe are also offered to a screen reader on the row itself.
 */
public val LocalRowActions: ProvidableCompositionLocal<List<RowAction>> = compositionLocalOf { emptyList() }

/**
 * A 48 dp "more" button that lists [actions] in a menu. It is the way to every action for a person
 * who does not swipe (C19). Draws nothing when [actions] is empty.
 *
 * @param contentDescription what the button is called, for example "More actions for Sirius".
 */
@Composable
public fun MoreActionsMenu(
    actions: List<RowAction>,
    contentDescription: String,
    modifier: Modifier = Modifier,
) {
    if (actions.isEmpty()) return
    var expanded by remember { mutableStateOf(false) }
    Box(modifier) {
        LongPressTooltip(contentDescription, enabled = !expanded) {
            IconButton(onClick = { expanded = true }) {
                Icon(SimtIcons.More, contentDescription)
            }
        }
        DropdownMenu(expanded = expanded, onDismissRequest = { expanded = false }) {
            actions.forEach { action ->
                val error = MaterialTheme.colorScheme.error
                DropdownMenuItem(
                    text = { Text(action.label) },
                    leadingIcon = { Icon(action.icon, contentDescription = null) },
                    modifier = action.modifier,
                    enabled = action.enabled,
                    colors =
                        if (action.isDestructive) {
                            MenuDefaults.itemColors(textColor = error, leadingIconColor = error)
                        } else {
                            MenuDefaults.itemColors(leadingIconColor = action.ownTint ?: Color.Unspecified)
                        },
                    onClick = {
                        expanded = false
                        action.onClick()
                    },
                )
            }
        }
    }
}
