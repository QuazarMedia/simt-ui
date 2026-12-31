package app.simt.ui.components.layout

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.focusRing
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.theme.SimtSpacing

/**
 * A large button for a start screen where a person picks one of a few things: an [icon], a [title]
 * and one line of [text] that says what it means. The words wrap and are never cut.
 *
 * The whole card is one button and one screen reader node; the icon is decoration. Keyboard focus
 * draws a ring outside the card, so leave a few dp of room around it. A press sinks the card, unless
 * motion is off ([LocalUiMotionEnabled]).
 */
@Composable
public fun ChoiceCard(
    title: String,
    text: String,
    icon: ImageVector,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val interactions = remember { MutableInteractionSource() }
    val focused by interactions.collectIsFocusedAsState()
    val pressed by interactions.collectIsPressedAsState()
    val sunk = pressed && LocalUiMotionEnabled.current
    val colors = MaterialTheme.colorScheme
    // The inactive-control exception to contrast (C05): muted words and a decorative line.
    val muted = colors.onSurface.copy(alpha = DISABLED_ALPHA)
    val shape = CardDefaults.outlinedShape
    OutlinedCard(
        onClick = onClick,
        enabled = enabled,
        shape = shape,
        border = BorderStroke(1.dp, if (enabled) colors.outline else colors.outlineVariant),
        interactionSource = interactions,
        modifier =
            modifier
                .fillMaxWidth()
                .graphicsLayer {
                    if (sunk) {
                        scaleX = PRESSED_SCALE
                        scaleY = PRESSED_SCALE
                        translationY = PRESSED_SINK.toPx()
                    }
                }.focusRing(focused, colors.primary, shape)
                .semantics { role = Role.Button },
    ) {
        Row(
            horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x12),
            modifier = Modifier.fillMaxWidth().padding(SimtSpacing.x16),
        ) {
            SimtIcon(
                icon = icon,
                contentDescription = null,
                tint = if (enabled) colors.primary else muted,
            )
            Column(
                verticalArrangement = Arrangement.spacedBy(SimtSpacing.x4),
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleMedium,
                    color = if (enabled) colors.onSurface else muted,
                )
                Text(
                    text = text,
                    style = MaterialTheme.typography.bodyMedium,
                    color = if (enabled) colors.onSurfaceVariant else muted,
                )
            }
        }
    }
}

private val PRESSED_SINK = 1.dp
private const val PRESSED_SCALE = 0.98f
private const val DISABLED_ALPHA = 0.38f
