package app.simt.ui.components.controls

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.layout.RowAction
import app.simt.ui.components.layout.ownTint
import app.simt.ui.components.selectedIconSize
import app.simt.ui.effects.LongPressTooltip
import app.simt.ui.theme.SimtSpacing
import app.simt.ui.theme.isLight

/** The width of the control and the height that each of its actions adds. */
internal val VerticalControlTarget = 48.dp

private val CapsuleInset = SimtSpacing.x4
private val HairlineWidth = 1.dp
private val IconSize = SimtSpacing.x20
private const val DARK_CONTAINER_ALPHA = 0.92f
private const val DISABLED_ICON_ALPHA = 0.38f
private const val ROUND_CORNER_PERCENT = 50

/**
 * Independently enabled icon actions, one above the other, in a slim neutral capsule with a
 * hairline. Each action has a touch target of 48 x 48 dp, and the visible capsule is 4 dp smaller
 * on every side than all of them together. Draws nothing when [actions] is empty.
 */
@Composable
public fun VerticalControl(
    actions: List<RowAction>,
    modifier: Modifier = Modifier,
) {
    if (actions.isEmpty()) return
    val colorScheme = MaterialTheme.colorScheme
    val container =
        if (colorScheme.isLight) {
            colorScheme.surface
        } else {
            colorScheme.surfaceContainerHigh.copy(alpha = DARK_CONTAINER_ALPHA)
        }
    Box(modifier.size(width = VerticalControlTarget, height = VerticalControlTarget * actions.size)) {
        Box(
            Modifier
                .matchParentSize()
                .padding(CapsuleInset)
                .background(container, CircleShape)
                .border(HairlineWidth, colorScheme.outlineVariant, CircleShape),
        )
        Column(Modifier.fillMaxSize()) {
            actions.forEachIndexed { index, action ->
                VerticalControlSegment(
                    action = action,
                    isFirst = index == 0,
                    isLast = index == actions.lastIndex,
                    modifier = Modifier.weight(1f),
                )
            }
        }
    }
}

/** A touch target that presses and focuses only the visible part of the capsule inside it. */
@Composable
private fun VerticalControlSegment(
    action: RowAction,
    isFirst: Boolean,
    isLast: Boolean,
    modifier: Modifier = Modifier,
) {
    val interactionSource = remember { MutableInteractionSource() }
    val onSurface = MaterialTheme.colorScheme.onSurface
    val topPercent = if (isFirst) ROUND_CORNER_PERCENT else 0
    val bottomPercent = if (isLast) ROUND_CORNER_PERCENT else 0
    val shape =
        RoundedCornerShape(
            topStartPercent = topPercent,
            topEndPercent = topPercent,
            bottomStartPercent = bottomPercent,
            bottomEndPercent = bottomPercent,
        )
    val inset =
        PaddingValues(
            start = CapsuleInset,
            top = if (isFirst) CapsuleInset else 0.dp,
            end = CapsuleInset,
            bottom = if (isLast) CapsuleInset else 0.dp,
        )
    LongPressTooltip(action.label, modifier) {
        Box(
            action.modifier
                .fillMaxSize()
                .semantics(mergeDescendants = true) {
                    contentDescription = action.label
                    role = Role.Button
                }.clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = action.enabled,
                    role = Role.Button,
                    onClick = action.onClick,
                ),
        ) {
            Box(
                modifier =
                    Modifier
                        .matchParentSize()
                        .padding(inset)
                        .clip(shape)
                        .indication(interactionSource, ripple(color = onSurface)),
                contentAlignment = Alignment.Center,
            ) {
                SimtIcon(
                    icon = action.icon,
                    contentDescription = null,
                    size = selectedIconSize(action.isSelected, IconSize),
                    tint =
                        if (!action.enabled) {
                            onSurface.copy(alpha = DISABLED_ICON_ALPHA)
                        } else {
                            action.ownTint ?: if (action.isDestructive) MaterialTheme.colorScheme.error else onSurface
                        },
                )
            }
        }
    }
}
