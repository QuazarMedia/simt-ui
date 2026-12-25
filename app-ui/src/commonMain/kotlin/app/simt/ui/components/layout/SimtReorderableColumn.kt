package app.simt.ui.components.layout

import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.animation.core.animate
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.foundation.gestures.detectDragGesturesAfterLongPress
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.relocation.BringIntoViewRequester
import androidx.compose.foundation.relocation.bringIntoViewRequester
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInRoot
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtHaptics
import app.simt.ui.effects.SimtSprings
import app.simt.ui.effects.rememberSimtHaptics
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

private const val HELD_SCALE = 1.03f

/**
 * A column whose items are held and dragged to another place (`reorderableRow`, motif `dragLift`).
 *
 * A long press lifts an item. Its neighbours make room as it passes them, and what scrolls around
 * the column follows when it comes near an edge. All items are composed, so this is for short lists.
 * Dragging must not be the only way: also give each item buttons or a menu that call the same move
 * (A17). Items that change places without a drag glide there too.
 *
 * @param key a stable and unique key of an item.
 * @param onMove moves the item at `from` to `to` in the list that comes back as [items]. It is
 *   called while the item is still held.
 * @param canLift `false` for an item that stays, such as a heading. Others can still pass it.
 * @param canMove whether an item may go from one place to another. It goes no further than the first
 *   place that is refused.
 * @param onDrop the held item was let go, wherever it is now. This is the time to save.
 * @param content one item, and whether it is held. A held item is over others, so give it an opaque
 *   surface and a shadow or an outline.
 */
@Composable
public fun <T> SimtReorderableColumn(
    items: List<T>,
    key: (T) -> Any,
    onMove: (from: Int, to: Int) -> Unit,
    modifier: Modifier = Modifier,
    canLift: (T) -> Boolean = { true },
    canMove: (from: Int, to: Int) -> Boolean = { _, _ -> true },
    onDrop: () -> Unit = {},
    content: @Composable (item: T, isHeld: Boolean) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val haptics = rememberSimtHaptics()
    val glides = LocalUiMotionEnabled.current && LocalCosmosTier.current == CosmosTier.FULL
    val state = remember(scope) { ReorderState(scope) }
    val keys = items.map(key)
    SideEffect {
        state.keys = keys
        state.haptics = haptics
        state.glides = glides
        state.canLift = { canLift(items[it]) }
        state.canMove = canMove
        state.onMove = onMove
        state.onDrop = onDrop
    }

    val intoView = remember { BringIntoViewRequester() }
    LaunchedEffect(state, state.held) {
        if (state.held == null) return@LaunchedEffect
        // As the column scrolls under the finger the item moves on in it, which asks for more.
        snapshotFlow { state.heldArea() }.collect { area -> if (area != null) intoView.bringIntoView(area) }
    }
    val scale =
        animateFloatAsState(
            targetValue = if (glides && state.held != null) HELD_SCALE else 1f,
            animationSpec = if (glides) SimtSprings.lift() else snap(),
            label = "heldScale",
        )

    Layout(
        content = {
            items.forEachIndexed { index, item ->
                key(keys[index]) { Box { content(item, state.held == keys[index]) } }
            }
        },
        modifier =
            modifier
                .bringIntoViewRequester(intoView)
                .onGloballyPositioned(state::onPlaced)
                .pointerInput(state) {
                    detectDragGesturesAfterLongPress(
                        onDragStart = { state.lift(it.y) },
                        onDrag = { change, _ -> state.dragTo(change.position.y) },
                        onDragEnd = state::drop,
                        onDragCancel = state::drop,
                    )
                },
    ) { measurables, constraints ->
        val placeables = measurables.map { it.measure(constraints.copy(minHeight = 0)) }
        val tops = placeables.runningFold(0) { top, placeable -> top + placeable.height }
        Snapshot.withoutReadObservation { state.arrange(keys, tops) }
        layout(placeables.maxOfOrNull { it.width } ?: constraints.minWidth, tops.last().coerceAtLeast(constraints.minHeight)) {
            placeables.forEachIndexed { index, placeable ->
                val itemKey = keys[index]
                placeable.placeRelativeWithLayer(0, tops[index], zIndex = if (state.onTop == itemKey) 1f else 0f) {
                    translationY = state.offsetOf(itemKey, tops[index])
                    if (state.onTop == itemKey) {
                        scaleX = scale.value
                        scaleY = scale.value
                    }
                }
            }
        }
    }
}

/** Where an item rests, and how far from there it is drawn. */
private class Slot(
    var top: Int,
    var height: Int,
) {
    var shift by mutableFloatStateOf(0f)
    var settling: Job? = null

    val middle: Float get() = top + height / 2f
}

private class ReorderState(
    private val scope: CoroutineScope,
) {
    var keys: List<Any> = emptyList()
    var haptics: SimtHaptics? = null
    var glides = false
    var canLift: (Int) -> Boolean = { true }
    var canMove: (Int, Int) -> Boolean = { _, _ -> true }
    var onMove: (Int, Int) -> Unit = { _, _ -> }
    var onDrop: () -> Unit = {}

    var held by mutableStateOf<Any?>(null)
        private set

    /** The item that is held or was held last: it lands over the others. */
    var onTop by mutableStateOf<Any?>(null)
        private set

    /** The upper edge of the held item, in the column. */
    private var heldTop by mutableFloatStateOf(0f)

    private val slots = mutableMapOf<Any, Slot>()
    private var column: LayoutCoordinates? = null
    private var grip = 0f

    /** The finger in the root, which does not scroll away under it. */
    private var finger = 0f

    /** The order in which the last move was made. No other move until the list has a new one. */
    private var movedIn: List<Any>? = null

    fun onPlaced(coordinates: LayoutCoordinates) {
        column = coordinates
        if (held != null) follow()
    }

    fun offsetOf(
        key: Any,
        top: Int,
    ): Float = if (key == held) heldTop - top else slots[key]?.shift ?: 0f

    /** Takes in the places at rest. An item that has moved starts from where it was seen. */
    fun arrange(
        order: List<Any>,
        tops: List<Int>,
    ) {
        order.forEachIndexed { index, key ->
            val top = tops[index]
            val height = tops[index + 1] - top
            val slot = slots.getOrPut(key) { Slot(top, height) }
            val moved = slot.top - top
            slot.top = top
            slot.height = height
            if (moved != 0 && key != held) settle(slot, slot.shift + moved, SimtSprings.smooth(1f))
        }
        slots.keys.retainAll(order.toSet())
    }

    private fun settle(
        slot: Slot,
        from: Float,
        spec: FiniteAnimationSpec<Float>,
    ) {
        slot.settling?.cancel()
        slot.shift = if (glides) from else 0f
        if (glides) slot.settling = scope.launch { animate(from, 0f, animationSpec = spec) { value, _ -> slot.shift = value } }
    }

    fun lift(y: Float) {
        val at = column ?: return
        val index = keys.indexOfFirst { key -> slots[key]?.let { y >= it.top && y < it.top + it.height } == true }
        if (index < 0 || !canLift(index)) return
        val slot = slots.getValue(keys[index])
        slot.settling?.cancel()
        heldTop = slot.top + slot.shift
        slot.shift = 0f
        grip = y - heldTop
        finger = at.positionInRoot().y + y
        movedIn = null
        held = keys[index]
        onTop = held
        haptics?.perform(SimtHaptic.LIFT)
    }

    fun dragTo(y: Float) {
        val at = column ?: return
        if (held == null) return
        finger = at.positionInRoot().y + y
        follow()
    }

    private fun follow() {
        val at = column?.takeIf { it.isAttached } ?: return
        val slot = slots[held] ?: return
        // Half of it may leave the column, so that it can pass a low item at either end.
        val spare = slot.height / 2f
        heldTop = (finger - at.positionInRoot().y - grip).coerceIn(-spare, (at.size.height - spare).coerceAtLeast(-spare))
        makeRoom(slot)
    }

    private fun makeRoom(slot: Slot) {
        val order = keys
        if (order === movedIn) return
        val from = order.indexOf(held)
        if (from < 0) return
        val middle = heldTop + slot.height / 2f

        fun passes(index: Int): Boolean {
            val other = slots[order.getOrNull(index)] ?: return false
            return (if (index > from) middle > other.middle else middle < other.middle) && canMove(from, index)
        }
        var to = from
        while (passes(to + 1) && to >= from) to++
        while (to <= from && passes(to - 1)) to--
        if (to == from) return
        movedIn = order
        onMove(from, to)
    }

    fun drop() {
        val slot = slots[held]
        if (held == null) return
        held = null
        if (slot != null) settle(slot, heldTop - slot.top, SimtSprings.lift(1f))
        haptics?.perform(SimtHaptic.DROP)
        onDrop()
    }

    /** The held item with half an item around it, to scroll before it reaches the edge. */
    fun heldArea(): Rect? {
        val height = slots[held]?.height ?: return null
        val width = column?.size?.width ?: return null
        return Rect(0f, heldTop - height / 2f, width.toFloat(), heldTop + height * 1.5f)
    }
}
