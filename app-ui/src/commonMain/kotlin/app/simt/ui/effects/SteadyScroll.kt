package app.simt.ui.effects

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.node.GlobalPositionAwareModifierNode
import androidx.compose.ui.node.LayoutAwareModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.node.TraversableNode
import androidx.compose.ui.node.findNearestAncestor
import androidx.compose.ui.platform.InspectorInfo
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.time.Duration.Companion.milliseconds

/** Longer than a debounced value and the animation it may start. */
private const val HOLD_MS = 1_000L

/**
 * [verticalScroll] that keeps a control under the finger while it is used, even when the value it
 * changes makes something above it grow, shrink or go. Controls such as `NumberStepperField` do
 * their part by themselves.
 *
 * Near the top there may be nothing left to scroll, so what comes and goes above a control should
 * still use [Reveal].
 */
public fun Modifier.steadyVerticalScroll(
    state: ScrollState,
    enabled: Boolean = true,
): Modifier = verticalScroll(state, enabled = enabled).then(SteadyScrollElement(state))

private data class SteadyScrollElement(private val state: ScrollState) : ModifierNodeElement<SteadyScrollNode>() {
    override fun create() = SteadyScrollNode(state)

    override fun update(node: SteadyScrollNode) {
        node.state = state
    }

    override fun InspectorInfo.inspectableProperties() {
        name = "steadyVerticalScroll"
    }
}

/** Sits inside the scroll, so a position in [content] does not change by scrolling. */
private class SteadyScrollNode(var state: ScrollState) :
    Modifier.Node(),
    TraversableNode,
    LayoutAwareModifierNode {
    override val traverseKey: Any = KEY
    var content: LayoutCoordinates? = null
        private set

    override fun onPlaced(coordinates: LayoutCoordinates) {
        content = coordinates
    }

    companion object KEY
}

/** Keeps one control in place for a moment after each [hold], once it is given to [steadied]. */
internal class SteadyControl {
    internal var onHold: (() -> Unit)? = null

    fun hold() {
        onHold?.invoke()
    }
}

internal fun Modifier.steadied(control: SteadyControl): Modifier = then(SteadiedElement(control))

private data class SteadiedElement(private val control: SteadyControl) : ModifierNodeElement<SteadiedNode>() {
    override fun create() = SteadiedNode(control)

    override fun update(node: SteadiedNode) = node.follow(control)

    override fun InspectorInfo.inspectableProperties() {
        name = "steadied"
    }
}

private class SteadiedNode(private var control: SteadyControl) :
    Modifier.Node(),
    GlobalPositionAwareModifierNode {
    private var top: Float? = null
    private var holding: Job? = null

    override fun onAttach() = follow(control)

    override fun onDetach() {
        control.onHold = null
        top = null
    }

    fun follow(next: SteadyControl) {
        control.onHold = null
        control = next
        next.onHold = {
            holding?.cancel()
            holding = coroutineScope.launch { delay(HOLD_MS.milliseconds) }
        }
    }

    override fun onGloballyPositioned(coordinates: LayoutCoordinates) {
        val scroll = findNearestAncestor(SteadyScrollNode.KEY) as? SteadyScrollNode
        val now = scroll?.content?.takeIf { it.isAttached }?.localPositionOf(coordinates, Offset.Zero)?.y
        val before = top
        top = now
        if (holding?.isActive == true && scroll != null && now != null && before != null && now != before) {
            scroll.state.dispatchRawDelta(now - before)
        }
    }
}
