package app.simt.ui.components.toasts

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.vector.ImageVector
import app.simt.ui.components.layout.UNDO_MINIMUM_MILLIS
import app.simt.ui.icons.SimtIcons
import kotlinx.coroutines.flow.StateFlow

/** Visual style of a toast emitted through [ToastController]. */
public enum class ToastStyle {
    SUCCESS,
    ERROR,
    INFO,

    /** Something was done that can be taken back, such as a removal. It carries a [ToastUndo]. */
    UNDOABLE,
}

/**
 * The offer of a [ToastStyle.UNDOABLE] toast to take back what was just done.
 *
 * @param onUndo takes it back. The host calls it once, when the person taps Undo.
 * @param durationMillis how long the toast stays, at least [UNDO_MINIMUM_MILLIS] and longer where
 *   accessibility settings ask for it, or `null` to keep it until the caller dismisses it, for a
 *   caller that owns the moment at which the offer ends.
 */
@Immutable
public class ToastUndo(
    public val onUndo: () -> Unit,
    public val durationMillis: Long? = UNDO_MINIMUM_MILLIS,
)

/**
 * One toast in the stack that [GlobalToastHost] is currently rendering.
 *
 * [id] is monotonic and unique per emission so the host can key each stacked entry independently —
 * this keeps every toast's enter/exit animation and auto-dismiss timer scoped to its own slot, even
 * when two toasts carry the same [message].
 */
@Immutable
public data class ToastUiState(
    public val id: Long,
    public val message: String,
    public val style: ToastStyle,
    /** Custom leading icon of [ToastStyle.INFO] and [ToastStyle.UNDOABLE]; success/error use their fixed icons. */
    public val icon: ImageVector? = null,
    /** Set for [ToastStyle.UNDOABLE]: the toast then ends in an Undo button. */
    public val undo: ToastUndo? = null,
)

/**
 * Application-wide controller for the global toast banner overlay.
 *
 * Designed to be injected like [app.simt.ui.components.loader.BlockingLoaderController] and consumed
 * from anywhere — view-models, navigation graphs, screens — so that one-shot success / error
 * messages render above whichever screen happens to be on top, rather than being tied to a single
 * feature's renderer.
 *
 * The controller holds a stack of toasts: emitting a new one appends it below the others so several
 * messages can be shown at once. Each entry animates in and auto-dismisses independently via
 * [GlobalToastHost].
 */
public interface ToastController {
    public val uiState: StateFlow<List<ToastUiState>>

    /** Show a success (green check) toast with [message]. Added to the bottom of the toast stack. */
    public fun showSuccess(message: String)

    /** Show an error (red warning) toast with [message]. Added to the bottom of the toast stack. */
    public fun showError(message: String)

    /**
     * Show an informational toast with [message] and a custom leading [icon]. Added to the bottom of
     * the toast stack. Used for transient notifications that should appear over any screen via the
     * global toast host.
     */
    public fun showInfo(
        message: String,
        icon: ImageVector,
    )

    /**
     * Show that something was done, with an Undo button. Added to the bottom of the toast stack. See
     * [ToastUndo] for [onUndo] and [durationMillis].
     *
     * An implementation overrides this by adding a [ToastStyle.UNDOABLE] toast with a [ToastUndo] to
     * the stack. The default throws, so that an offer to undo is never dropped unnoticed.
     *
     * @return the id of the toast, to [dismiss] it when the offer ends early, for example because it
     *   was taken back elsewhere or has become final.
     */
    public fun showUndoable(
        message: String,
        onUndo: () -> Unit,
        icon: ImageVector = SimtIcons.Trash,
        durationMillis: Long? = UNDO_MINIMUM_MILLIS,
    ): Long = throw UnsupportedOperationException("This ToastController does not override showUndoable")

    /** Dismiss the toast identified by [id]. No-op when no toast with that id is in the stack. */
    public fun dismiss(id: Long)

    /** Force-clear every toast currently in the stack. */
    public fun clear()
}

/** [ProvidableCompositionLocal] for providing [ToastController] throughout the Compose tree. */
public val LocalToastController: ProvidableCompositionLocal<ToastController?> =
    staticCompositionLocalOf {
        null
    }
