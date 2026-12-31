package app.simt.ui.components.toasts

import android.view.Gravity
import android.view.ViewGroup
import android.view.WindowManager
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.MutableTransitionState
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.animation.slideInVertically
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.requiredWidthIn
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import app.simt.ui.components.layout.rememberUndoWindowMillis
import app.simt.ui.icons.SimtIcons
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_undo
import app.simt.ui.theme.SimtSpacing
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.first
import org.jetbrains.compose.resources.stringResource

/**
 * Global toast overlay rendered above every screen — including open dialogs, modals and drawers.
 *
 * The stack is hosted in its own [Dialog] window so it draws on top of any other [Dialog] that is
 * open when it appears; an inline overlay would be stuck behind those separate dialog windows. The
 * window is only as large as the stack and never takes the focus, so the screen / dialog behind it
 * stays usable. It takes touches only while a toast offers an Undo; otherwise they pass through it.
 *
 * Every toast in [ToastController.uiState] is rendered, stacked top-to-bottom, so several messages
 * can be visible at once. Each entry animates in (slide + fade), stays for its time, then animates
 * out (shrink + fade); only once its exit animation finishes does it call back into
 * [ToastController.dismiss], which keeps neighbours reflowing smoothly as the stack grows and drains.
 * A toast that leaves the state by another way, such as [ToastController.dismiss] by the caller,
 * animates out too.
 *
 * A toast stays for [TOAST_DURATION_MILLIS]; one with a [ToastUndo] as long as that says.
 */
@Composable
public fun GlobalToastHost(
    controller: ToastController,
    modifier: Modifier = Modifier,
) {
    val toasts by controller.uiState.collectAsStateWithLifecycle()
    val entries = remember { mutableStateListOf<ToastEntry>() }
    LaunchedEffect(toasts) {
        val ids = toasts.mapTo(HashSet()) { it.id }
        entries.filterNot { it.toast.id in ids }.forEach(ToastEntry::leave)
        toasts.forEach { toast ->
            val entry = entries.find { it.toast.id == toast.id }
            if (entry == null) entries.add(ToastEntry(toast)) else entry.toast = toast
        }
    }

    // The timers run here and not in the window, so they see the accessibility settings of the caller.
    entries.forEach { entry ->
        key(entry.toast.id) {
            ToastLifetime(
                entry = entry,
                onGone = {
                    entries.remove(entry)
                    controller.dismiss(entry.toast.id)
                },
            )
        }
    }
    if (entries.isEmpty()) return

    ToastWindow(takesTouches = entries.any { it.toast.undo != null }, modifier = modifier) {
        entries.forEach { entry ->
            key(entry.toast.id) { ToastStackItem(entry) }
        }
    }
}

/** A toast of the stack from its arrival until its exit animation has ended. */
private class ToastEntry(
    toast: ToastUiState,
) {
    var toast by mutableStateOf(toast)

    // Start hidden then immediately target visible so the enter transition animates once.
    val visibility = MutableTransitionState(false).apply { targetState = true }

    val hasLeft: Boolean
        get() = visibility.isIdle && !visibility.currentState && !visibility.targetState

    fun leave() {
        visibility.targetState = false
    }

    /** Takes the action back, unless the toast is already leaving, as after a first tap. */
    fun undo() {
        if (!visibility.targetState) return
        leave()
        toast.undo?.onUndo?.invoke()
    }
}

/** Sends [entry] away when its time is up, and calls [onGone] once it has left the screen. */
@Composable
private fun ToastLifetime(
    entry: ToastEntry,
    onGone: () -> Unit,
) {
    val undo = entry.toast.undo
    val duration = if (undo == null) TOAST_DURATION_MILLIS else undo.durationMillis?.let { rememberUndoWindowMillis(it) }
    LaunchedEffect(duration) {
        if (duration != null) {
            delay(duration)
            entry.leave()
        }
    }
    LaunchedEffect(entry) {
        snapshotFlow { entry.hasLeft }.first { it }
        onGone()
    }
}

/**
 * The window of the stack: at the top, below the status bar, as large as [content] and never
 * focused. With [takesTouches] false, touches pass through all of it.
 */
@Composable
private fun ToastWindow(
    takesTouches: Boolean,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    // Read outside the dialog: inside, the window is as narrow as the toasts already in it.
    val maxWidth = LocalConfiguration.current.screenWidthDp.dp - SimtSpacing.x16 * 2
    // A dialog takes its own from the window; the toasts read as the screen of the caller does.
    val layoutDirection = LocalLayoutDirection.current
    Dialog(
        onDismissRequest = { /* The window is never focused, so nothing asks to dismiss it. */ },
        properties =
            DialogProperties(
                dismissOnBackPress = false,
                dismissOnClickOutside = false,
                usePlatformDefaultWidth = false,
            ),
    ) {
        val window = (LocalView.current.parent as? DialogWindowProvider)?.window
        val top = with(LocalDensity.current) { SimtSpacing.x24.roundToPx() }
        SideEffect {
            window?.apply {
                // Only the per-toast Compose transitions drive the motion.
                setWindowAnimations(0)
                setGravity(Gravity.TOP or Gravity.CENTER_HORIZONTAL)
                attributes = attributes.apply { y = top }
                addFlags(
                    WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                        WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL,
                )
                if (takesTouches) {
                    clearFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
                } else {
                    addFlags(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE)
                }
                clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND)
                setDimAmount(0f)
            }
        }

        CompositionLocalProvider(LocalLayoutDirection provides layoutDirection) {
            Column(
                modifier =
                    modifier
                        .requiredWidthIn(max = maxWidth)
                        // The window is given its width in pixels: one that wraps its content is
                        // held to the narrow width of a platform dialog.
                        .onSizeChanged { window?.setLayout(it.width.coerceAtLeast(1), ViewGroup.LayoutParams.WRAP_CONTENT) },
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(SimtSpacing.x8),
            ) {
                content()
            }
        }
    }
}

/** One entry of the stack as it is drawn, with its enter and exit animation. */
@Composable
private fun ToastStackItem(
    entry: ToastEntry,
    modifier: Modifier = Modifier,
) {
    val toast = entry.toast
    val accentColor: Color
    val icon: ImageVector
    when (toast.style) {
        ToastStyle.SUCCESS -> {
            accentColor = ToastSuccessColor
            icon = SimtIcons.CheckCircle
        }

        ToastStyle.ERROR -> {
            accentColor = ToastErrorColor
            icon = SimtIcons.Warning
        }

        ToastStyle.INFO -> {
            accentColor = ToastInfoColor
            icon = toast.icon ?: SimtIcons.Info
        }

        ToastStyle.UNDOABLE -> {
            accentColor = MaterialTheme.colorScheme.primary
            icon = toast.icon ?: SimtIcons.Trash
        }
    }

    AnimatedVisibility(
        visibleState = entry.visibility,
        enter = slideInVertically(initialOffsetY = { -it }) + fadeIn(),
        exit = shrinkVertically(shrinkTowards = Alignment.Top) + fadeOut(),
        modifier = modifier,
    ) {
        val offersUndo = toast.undo != null
        ToastSurface(
            message = toast.message,
            icon = icon,
            accentColor = accentColor,
            modifier = if (offersUndo) Modifier.semantics { liveRegion = LiveRegionMode.Polite } else Modifier,
            actionLabel = if (offersUndo) stringResource(Res.string.simt_ui_undo) else null,
            onAction = entry::undo,
        )
    }
}
