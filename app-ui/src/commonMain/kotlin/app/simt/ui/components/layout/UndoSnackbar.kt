package app.simt.ui.components.layout

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import app.simt.ui.components.toasts.ToastSurface
import app.simt.ui.icons.SimtIcons
import app.simt.ui.theme.SimtSpacing

/** The shortest time an [UndoSnackbar] may stay (A16). */
public const val UNDO_MINIMUM_MILLIS: Long = 6_000L

/** The widest an [UndoSnackbar] grows, so that its action stays near its words on a wide screen. */
private val UndoMaxWidth = 600.dp

/**
 * How long an offer to undo stays: [standardMillis], at least [UNDO_MINIMUM_MILLIS], lengthened as
 * the accessibility settings recommend for something with words and a control (A16).
 */
@Composable
public fun rememberUndoWindowMillis(standardMillis: Long = UNDO_MINIMUM_MILLIS): Long {
    val accessibility = LocalAccessibilityManager.current
    val standard = standardMillis.coerceAtLeast(UNDO_MINIMUM_MILLIS)
    return remember(accessibility, standard) {
        accessibility?.calculateRecommendedTimeoutMillis(standard, containsText = true, containsControls = true)
            ?: standard
    }
}

/**
 * Says what was just done and offers to take it back (A16). It is announced once.
 *
 * It looks like a toast, a [ToastSurface] with the undo as its action, but lies in the caller's
 * layout, centered in the width it gets. It never leaves by itself. The caller keeps it for at least
 * [UNDO_MINIMUM_MILLIS] and until the person's next action there.
 *
 * @param icon says what was done; a removal by default.
 */
@Composable
public fun UndoSnackbar(
    message: String,
    actionLabel: String,
    onUndo: () -> Unit,
    modifier: Modifier = Modifier,
    icon: ImageVector = SimtIcons.Trash,
) {
    Box(
        modifier = modifier.fillMaxWidth().padding(SimtSpacing.x16).semantics { liveRegion = LiveRegionMode.Polite },
        contentAlignment = Alignment.TopCenter,
    ) {
        ToastSurface(
            message = message,
            icon = icon,
            accentColor = MaterialTheme.colorScheme.primary,
            // A tap on the notice must not reach what lies under it.
            modifier = Modifier.widthIn(max = UndoMaxWidth).pointerInput(Unit) {},
            actionLabel = actionLabel,
            onAction = onUndo,
        )
    }
}
