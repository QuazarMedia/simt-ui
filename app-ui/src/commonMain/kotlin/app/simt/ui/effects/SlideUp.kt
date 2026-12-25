package app.simt.ui.effects

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Box
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.semantics.clearAndSetSemantics

/**
 * A panel at the bottom of its parent. It slides in from under the edge while there is a [value],
 * and slides back out with the last one. What is above it in a column moves along, and does so too
 * when the panel grows or shrinks. A panel on its way out takes no more taps.
 *
 * @param onHeight told of the height the panel ends at, in pixels, as soon as it starts to come in,
 *   and of 0 as soon as it starts to leave: for a map or a list that makes room for it once, and not
 *   on every frame.
 */
@Composable
public fun <T : Any> SlideUp(
    value: T?,
    modifier: Modifier = Modifier,
    onHeight: (Int) -> Unit = {},
    content: @Composable (T) -> Unit,
) {
    var last by remember { mutableStateOf(value) }
    if (value != null) last = value
    val isOpen = value != null
    var height by remember { mutableIntStateOf(0) }
    val currentOnHeight by rememberUpdatedState(onHeight)
    val endHeight = if (isOpen) height else 0
    LaunchedEffect(endHeight) { currentOnHeight(endHeight) }

    val moves = LocalUiMotionEnabled.current && LocalCosmosTier.current.allowsEntranceAnimations
    AnimatedVisibility(
        visible = isOpen,
        modifier = modifier,
        // The top edge rises and takes the panel with it; what is not in yet is cut off below. The
        // standard curve starts gently: the entrance curve is half way after one frame, which reads as
        // a jump on a panel that pushes others along.
        enter = if (moves) expandVertically(SimtMotion.standardSpec(SimtMotion.MEDIUM), expandFrom = Alignment.Top) else EnterTransition.None,
        exit = if (moves) shrinkVertically(SimtMotion.standardSpec(), shrinkTowards = Alignment.Top) else ExitTransition.None,
    ) {
        Box(
            Modifier
                .then(if (moves) Modifier.gradualSize() else Modifier)
                .onSizeChanged { height = it.height }
                .then(if (isOpen) Modifier else Modifier.untouchable()),
        ) {
            CompositionLocalProvider(LocalSurfaceLeaving provides !isOpen) { last?.let { content(it) } }
        }
    }
}

private fun Modifier.untouchable(): Modifier =
    clearAndSetSemantics {}.pointerInput(Unit) {
        awaitPointerEventScope {
            while (true) awaitPointerEvent(PointerEventPass.Initial).changes.forEach { it.consume() }
        }
    }
