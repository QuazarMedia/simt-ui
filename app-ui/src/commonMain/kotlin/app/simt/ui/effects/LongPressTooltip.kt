package app.simt.ui.effects

import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.gestures.waitForUpOrCancellation
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.statusBars
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.TooltipState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerType
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.window.PopupPositionProvider
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.launch

/**
 * Shows [text] above [content], or below it under the status bar, that handles its own taps, on a long press. The long press
 * does not click the button, and a button that is off still says its name.
 *
 * It adds nothing to the semantics tree: [content] has to name itself for a screen reader.
 * [LongPressTooltipEffect] is for content that is not a button yet.
 *
 * @param modifier for the place in the parent, such as `weight`, `align` or `padding`. Size and tags
 * stay on the button.
 * @param enabled false while the name must not show, for example while the menu of the button is open.
 * The button then behaves as if it had no wrapper.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun LongPressTooltip(
    text: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable () -> Unit,
) {
    // Made at the first long press, so that a button in a long list costs next to nothing.
    var tooltip by remember { mutableStateOf<TooltipState?>(null) }
    val isEnabled by rememberUpdatedState(enabled)
    Box(
        modifier =
            modifier.pointerInput(Unit) {
                coroutineScope {
                    awaitEachGesture {
                        // Before the button sees it, so that its release can be taken away.
                        val pass = PointerEventPass.Initial
                        val down = awaitFirstDown(requireUnconsumed = false, pass = pass)
                        if (down.type != PointerType.Touch && down.type != PointerType.Stylus) return@awaitEachGesture
                        val endedEarly =
                            withTimeoutOrNull(viewConfiguration.longPressTimeoutMillis) {
                                waitForUpOrCancellation(pass)
                                true
                            }
                        if (endedEarly != null || !isEnabled) return@awaitEachGesture
                        val state = tooltip ?: TooltipState(isPersistent = false).also { tooltip = it }
                        launch { state.show() }
                        do {
                            val event = awaitPointerEvent(pass)
                            event.changes.forEach { it.consume() }
                        } while (event.changes.any { it.pressed })
                    }
                }
            },
        propagateMinConstraints = true,
    ) {
        content()
        val state = tooltip
        if (state != null && enabled) {
            // Beside the button and not around it: the button is not composed anew.
            Box(Modifier.matchParentSize()) {
                TooltipBox(
                    positionProvider = rememberClearOfStatusBar(),
                    tooltip = { PlainTooltip { Text(text) } },
                    state = state,
                    enableUserInput = false,
                ) {
                    Spacer(Modifier.fillMaxSize())
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun rememberClearOfStatusBar(): PopupPositionProvider {
    val above = TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Above)
    val below = TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Below)
    val statusBar = WindowInsets.statusBars.getTop(LocalDensity.current)
    return remember(above, below, statusBar) { ClearOfStatusBar(above, below, statusBar) }
}

/** [above], unless that reaches into the first [statusBar] pixels of the window: then [below]. */
internal class ClearOfStatusBar(
    private val above: PopupPositionProvider,
    private val below: PopupPositionProvider,
    private val statusBar: Int,
) : PopupPositionProvider {
    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize,
    ): IntOffset {
        val place = above.calculatePosition(anchorBounds, windowSize, layoutDirection, popupContentSize)
        return if (place.y >= statusBar) place else below.calculatePosition(anchorBounds, windowSize, layoutDirection, popupContentSize)
    }
}
