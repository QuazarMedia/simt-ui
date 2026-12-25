package app.simt.ui.components.layout

import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Snackbar
import androidx.compose.material3.SnackbarDefaults
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import app.simt.ui.theme.SimtSpacing

/** The shortest time an [UndoSnackbar] may stay (A16). */
public const val UNDO_MINIMUM_MILLIS: Long = 6_000L

/**
 * Says what was just done and offers to take it back (A16). It is announced once.
 *
 * It never leaves by itself. The caller keeps it for at least [UNDO_MINIMUM_MILLIS] and until the
 * person's next action there.
 */
@Composable
public fun UndoSnackbar(
    message: String,
    actionLabel: String,
    onUndo: () -> Unit,
    modifier: Modifier = Modifier,
) {
    Snackbar(
        modifier = modifier.padding(SimtSpacing.x16).semantics { liveRegion = LiveRegionMode.Polite },
        action = {
            TextButton(onClick = onUndo) {
                Text(actionLabel, color = SnackbarDefaults.actionColor)
            }
        },
    ) {
        Text(message)
    }
}
