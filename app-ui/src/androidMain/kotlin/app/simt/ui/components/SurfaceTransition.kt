package app.simt.ui.components

import android.view.Window
import android.view.WindowManager
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalInspectionMode
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.window.DialogWindowProvider
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import java.util.WeakHashMap

/** How a dialog or a sheet may arrive and leave, from the published tiers of `sheetRise`. */
internal enum class SurfaceMotion {
    TRAVEL,
    FADE,
    NONE,
    ;

    fun enterSpec(): FiniteAnimationSpec<Float> = SimtMotion.enterSpec(if (this == TRAVEL) SimtMotion.MEDIUM else SimtMotion.FAST)

    fun exitSpec(): FiniteAnimationSpec<Float> = SimtMotion.exitSpec(SimtMotion.FAST)
}

@Composable
internal fun rememberSurfaceMotion(): SurfaceMotion {
    val tier = LocalCosmosTier.current
    return when {
        !LocalUiMotionEnabled.current || tier == CosmosTier.STATIC -> SurfaceMotion.NONE
        tier == CosmosTier.REDUCED -> SurfaceMotion.FADE
        else -> SurfaceMotion.TRAVEL
    }
}

/** Where a surface is between gone (0) and at rest (1), and how it is being closed. */
@Stable
internal class SurfaceTransition(
    initial: Float,
) {
    val progress = Animatable(initial)

    var closing by mutableStateOf<Closing?>(null)
        private set

    /** Set for good once a surface that does not come back has left. */
    var isGone by mutableStateOf(false)

    val isLeaving: Boolean get() = closing != null

    /** Plays [exit], or the entrance backwards, then calls [then] once. Ignored while leaving. */
    fun close(
        exit: (suspend () -> Unit)? = null,
        then: () -> Unit,
    ) {
        if (closing == null) closing = Closing(then, exit)
    }

    fun reopen() {
        closing = null
    }

    class Closing(
        val then: () -> Unit,
        val exit: (suspend () -> Unit)?,
    )
}

/**
 * Runs the entrance and the exit. With [returnsIfKept], a surface that its caller still shows a few
 * frames after being told to close comes back.
 */
@Composable
internal fun rememberSurfaceTransition(
    motion: SurfaceMotion,
    returnsIfKept: Boolean,
): SurfaceTransition {
    val inInspectionMode = LocalInspectionMode.current
    val transition = remember { SurfaceTransition(if (inInspectionMode || motion == SurfaceMotion.NONE) 1f else 0f) }
    val closing = transition.closing
    LaunchedEffect(closing) {
        if (closing == null) {
            if (motion == SurfaceMotion.NONE) {
                transition.progress.snapTo(1f)
            } else {
                transition.progress.animateTo(1f, motion.enterSpec())
            }
            return@LaunchedEffect
        }
        if (motion != SurfaceMotion.NONE) {
            // One frame for the content to stand still before anything moves.
            withFrameNanos {}
            closing.exit?.invoke() ?: transition.progress.animateTo(0f, motion.exitSpec())
        }
        closing.then()
        if (returnsIfKept) {
            repeat(FRAMES_TO_BE_REMOVED) { withFrameNanos {} }
            transition.reopen()
        } else {
            transition.isGone = true
        }
    }
    return transition
}

private const val FRAMES_TO_BE_REMOVED = 3

/** The content of a leaving surface is not read by a screen reader. */
internal fun Modifier.leavingSemantics(isLeaving: Boolean): Modifier = if (isLeaving) clearAndSetSemantics {} else this

/** Put over a leaving surface, so that no touch reaches its content. */
internal fun Modifier.swallowTouches(): Modifier =
    pointerInput(Unit) {
        awaitPointerEventScope {
            while (true) {
                awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() }
            }
        }
    }

/** What was taken from each window, for a surface that is composed again in the same one. */
private val takenDims = WeakHashMap<Window, Float>()

private fun dimToDraw(window: Window): Float {
    val attributes = window.attributes
    if (attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND != 0) takenDims[window] = attributes.dimAmount
    return takenDims[window] ?: 0f
}

/**
 * Takes the dark layer of the dialog window away and returns how dark it was, so that the caller
 * can draw it and fade it. 0 outside a dialog window.
 */
@Composable
internal fun takeOverWindowDim(): Float {
    val window = (LocalView.current.parent as? DialogWindowProvider)?.window
    val dim = remember(window) { window?.let(::dimToDraw) ?: 0f }
    SideEffect { window?.clearFlags(WindowManager.LayoutParams.FLAG_DIM_BEHIND) }
    return dim
}
