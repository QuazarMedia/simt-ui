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
import androidx.compose.foundation.layout.size
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedCard
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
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
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = if (enabled) colors.primary else muted,
                modifier = Modifier.size(24.dp),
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

/** A ring set off from the edge, so that focus shows by shape and not by colour alone. */
private fun Modifier.focusRing(
    visible: Boolean,
    color: Color,
    shape: Shape,
): Modifier =
    drawWithContent {
        drawContent()
        if (visible) {
            val stroke = FOCUS_RING_WIDTH.toPx()
            val outset = FOCUS_RING_OFFSET.toPx() + stroke / 2
            val outline = shape.createOutline(Size(size.width + 2 * outset, size.height + 2 * outset), layoutDirection, this)
            translate(-outset, -outset) { drawOutline(outline, color, style = Stroke(stroke)) }
        }
    }

private val FOCUS_RING_WIDTH = 2.dp
private val FOCUS_RING_OFFSET = 3.dp
private val PRESSED_SINK = 1.dp
private const val PRESSED_SCALE = 0.98f
private const val DISABLED_ALPHA = 0.38f
