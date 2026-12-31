package app.simt.ui.components.layout

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.material3.IconButton
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.Dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.TitleBar
import app.simt.ui.components.TitleBarLimits
import app.simt.ui.components.selectedIconSize
import app.simt.ui.effects.LongPressTooltip

/**
 * [title] at the start and [actions] at the end, centred on one another.
 *
 * Up to three actions show as buttons, and a [MoreActionsMenu] lists the rest. With two actions or
 * more, buttons show only beside the whole title on one line: where little room is left, the menu
 * alone holds every action and the title wraps beside it, never cut. A single action is always a
 * button. Put the most used actions first.
 *
 * With two actions or more, [title] is asked for its intrinsic width, so it cannot be a
 * `SubcomposeLayout` or a `BoxWithConstraints`.
 *
 * @param moreContentDescription what the menu button is called, for example "More actions for Sirius".
 * @param actionsModifier goes on the group of buttons, that of the menu among them.
 * @param moreModifier goes on the menu button.
 */
@Composable
public fun TitleActionsRow(
    title: @Composable () -> Unit,
    actions: List<RowAction>,
    moreContentDescription: String,
    modifier: Modifier = Modifier,
    actionsModifier: Modifier = Modifier,
    moreModifier: Modifier = Modifier,
) {
    TitleBar(
        navigation = null,
        title = { Box { title() } },
        actionCount = actions.size,
        limits = TitleRowLimits,
        modifier = modifier,
    ) { onBar ->
        Row(actionsModifier, verticalAlignment = Alignment.CenterVertically) {
            actions.take(onBar).forEach { TitleActionButton(it) }
            MoreActionsMenu(actions.drop(onBar), moreContentDescription, moreModifier)
        }
    }
}

@Composable
private fun TitleActionButton(action: RowAction) {
    LongPressTooltip(action.label) {
        IconButton(onClick = action.onClick, modifier = action.modifier, enabled = action.enabled) {
            SimtIcon(
                icon = action.icon,
                contentDescription = action.label,
                size = selectedIconSize(action.isSelected),
                tint = action.ownTint ?: if (action.isDestructive && action.enabled) MaterialTheme.colorScheme.error else LocalContentColor.current,
            )
        }
    }
}

private val TitleRowLimits = TitleBarLimits(maxActions = 3, shortTitleRoom = Dp.Infinity)
