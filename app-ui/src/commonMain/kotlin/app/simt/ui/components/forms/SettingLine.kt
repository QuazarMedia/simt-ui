package app.simt.ui.components.forms

import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.FilledTonalButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.simt.ui.components.controls.SimtSwitch
import app.simt.ui.effects.gradualSize
import app.simt.ui.theme.SimtSpacing

@Composable
public fun SettingLine(
    label: String,
    checked: Boolean,
    onCheckedChange: (Boolean) -> Unit,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    supportingText: String? = null,
    labelBadge: (@Composable () -> Unit)? = null,
    permissionGranted: Boolean = true,
    onGrantPermissionClick: (() -> Unit)? = null,
    grantPermissionLabel: String? = null,
) {
    val grantClick = onGrantPermissionClick

    Column(modifier = modifier.fillMaxWidth()) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x8),
                modifier = Modifier.weight(1f),
            ) {
                Text(
                    text = label,
                    style = MaterialTheme.typography.bodyLarge,
                )
                if (labelBadge != null) {
                    Row(modifier = Modifier.padding(top = SimtSpacing.x4)) { labelBadge() }
                }
            }
            if (enabled && !permissionGranted && grantClick != null && grantPermissionLabel != null) {
                FilledTonalButton(
                    onClick = grantClick,
                    contentPadding = PaddingValues(horizontal = SimtSpacing.x12, vertical = SimtSpacing.x4),
                    modifier = Modifier.widthIn(min = 48.dp).heightIn(min = 48.dp),
                ) {
                    Text(
                        text = grantPermissionLabel,
                        style = MaterialTheme.typography.labelMedium,
                    )
                }
            } else {
                SimtSwitch(
                    checked = checked,
                    onCheckedChange = onCheckedChange,
                    // Beside the text and not one control with it, so it has to say what it switches.
                    modifier = Modifier.semantics { contentDescription = label },
                    enabled = enabled,
                )
            }
        }

        // Only the text grows: the clip this brings would cut the focus ring of the switch.
        Column(Modifier.fillMaxWidth().gradualSize()) {
            if (!supportingText.isNullOrBlank()) {
                Text(
                    text = supportingText,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }
    }
}
