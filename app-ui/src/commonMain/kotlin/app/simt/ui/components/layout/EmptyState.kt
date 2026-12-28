package app.simt.ui.components.layout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.FilledTonalIconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.effects.LongPressTooltip
import app.simt.ui.theme.SimtSpacing

/**
 * The action of an [EmptyState]. With a [label] it is a button with icon and text; without one it is
 * a round icon button named by [contentDescription], for places where its purpose is obvious.
 */
@Immutable
public data class EmptyStateAction(
    val onClick: () -> Unit,
    val icon: ImageVector,
    val contentDescription: String,
    val label: String? = null,
    val enabled: Boolean = true,
)

/**
 * What a screen, list or sheet shows when it has nothing to show (C16): an icon, a [title], an
 * optional [hint] that says what to do, and an optional [action]. It fills the width; give it
 * `fillMaxSize()` to centre it in the height too.
 */
@Composable
public fun EmptyState(
    icon: ImageVector,
    title: String,
    hint: String? = null,
    action: EmptyStateAction? = null,
    modifier: Modifier = Modifier,
    iconSize: Dp = 32.dp,
) {
    Column(
        modifier =
            modifier
                .fillMaxWidth()
                .padding(vertical = SimtSpacing.x24, horizontal = SimtSpacing.x16),
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Box(
            modifier =
                Modifier
                    .size(iconSize + 24.dp)
                    .clip(CircleShape)
                    .background(MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.6f)),
            contentAlignment = Alignment.Center,
        ) {
            SimtIcon(
                icon = icon,
                contentDescription = null,
                size = iconSize,
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }
        Spacer(Modifier.height(SimtSpacing.x12))
        Text(
            text = title,
            style = MaterialTheme.typography.titleMedium,
            color = MaterialTheme.colorScheme.onSurface,
            textAlign = TextAlign.Center,
        )
        if (hint != null) {
            Spacer(Modifier.height(SimtSpacing.x4))
            Text(
                text = hint,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                textAlign = TextAlign.Center,
            )
        }
        if (action != null) {
            Spacer(Modifier.height(SimtSpacing.x16))
            if (action.label == null) {
                LongPressTooltip(action.contentDescription) {
                    FilledTonalIconButton(
                        onClick = action.onClick,
                        enabled = action.enabled,
                        modifier = Modifier.size(56.dp),
                    ) {
                        SimtIcon(
                            icon = action.icon,
                            contentDescription = action.contentDescription,
                            size = 28.dp,
                        )
                    }
                }
            } else {
                FilledTonalButton(onClick = action.onClick, enabled = action.enabled) {
                    SimtIcon(
                        icon = action.icon,
                        contentDescription = null,
                        size = 18.dp,
                    )
                    Spacer(Modifier.width(SimtSpacing.x8))
                    Text(action.label)
                }
            }
        }
    }
}
