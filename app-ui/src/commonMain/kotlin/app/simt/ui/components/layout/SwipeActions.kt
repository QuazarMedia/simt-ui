package app.simt.ui.components.layout

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.gestures.awaitEachGesture
import androidx.compose.foundation.gestures.awaitFirstDown
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clipToBounds
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.PointerEventPass
import androidx.compose.ui.input.pointer.PointerInputScope
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.input.pointer.positionChange
import androidx.compose.ui.input.pointer.util.VelocityTracker
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.boundsInRoot
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtSprings
import app.simt.ui.effects.rememberSimtHaptics
import app.simt.ui.theme.SimtSpacing
import kotlinx.coroutines.launch
import kotlin.math.abs
import kotlin.math.max
import kotlin.math.min
import kotlin.math.roundToInt

/** Which [SwipeActions] row of one list is open. At most one is. */
@Stable
public class SwipeActionsState {
    internal var openRow: Any? by mutableStateOf(null)
    internal var openCoordinates: LayoutCoordinates? = null
    internal var hostCoordinates: LayoutCoordinates? = null

    /** True while a row is open or being swiped. */
    public val isOpen: Boolean get() = openRow != null

    /** Closes the open row, if any. */
    public fun close() {
        openRow = null
    }

    internal val scrollConnection =
        object : NestedScrollConnection {
            override fun onPreScroll(
                available: Offset,
                source: NestedScrollSource,
            ): Offset {
                if (source == NestedScrollSource.UserInput && available.y != 0f) close()
                return Offset.Zero
            }
        }
}

/** A [SwipeActionsState] for one list. */
@Composable
public fun rememberSwipeActionsState(): SwipeActionsState = remember { SwipeActionsState() }

/**
 * Closes the open row of [state] when the list inside is scrolled, or when the person touches this
 * area outside that row. That touch does nothing else. Put it on the list or on the screen.
 */
public fun Modifier.closesSwipeActions(state: SwipeActionsState): Modifier =
    this
        .onGloballyPositioned { state.hostCoordinates = it }
        .nestedScroll(state.scrollConnection)
        .pointerInput(state) {
            awaitEachGesture {
                val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
                val host = state.hostCoordinates?.takeIf { it.isAttached }
                val row = state.openCoordinates?.takeIf { it.isAttached }
                if (state.isOpen && host != null && row != null &&
                    !row.boundsInRoot().contains(host.localToRoot(down.position))
                ) {
                    state.close()
                    down.consume()
                }
            }
        }

/**
 * Wraps a row. A swipe from its end (mirrored in right-to-left) shows up to the first three
 * [actions]. A swipe only shows them: an action runs when it is tapped. Every action is also offered
 * through [LocalRowActions], and a [MoreActionsMenu] with the same list serves a person who does not
 * swipe (C19).
 *
 * A mostly vertical move is left to the list. The row follows the finger, then settles on
 * [SimtSprings.smooth]; with reduced, static or no motion it opens and closes at once.
 *
 * @param state shared by the rows of one list, see [closesSwipeActions].
 */
@Composable
public fun SwipeActions(
    actions: List<RowAction>,
    state: SwipeActionsState,
    modifier: Modifier = Modifier,
    content: @Composable () -> Unit,
) {
    val token = remember { Any() }
    val motion = remember(state) { SwipeMotion() }
    val scope = rememberCoroutineScope()
    val haptics = rememberSimtHaptics()
    val moves by rememberUpdatedState(LocalUiMotionEnabled.current && LocalCosmosTier.current == CosmosTier.FULL)
    val mirrored = LocalLayoutDirection.current == LayoutDirection.Rtl
    val shown = actions.take(MAX_SWIPE_ACTIONS)
    val count by rememberUpdatedState(shown.size)
    val revealed by remember(motion) { derivedStateOf { motion.dragging || motion.offset.value > 0f } }

    suspend fun settle(
        open: Boolean,
        velocity: Float,
    ) {
        // The actions are composed on the first move, so their width may come one frame later.
        if (open && motion.revealPx == 0) withFrameNanos {}
        val target = if (open) motion.revealPx.toFloat() else 0f
        if (moves) {
            motion.offset.animateTo(target, SimtSprings.smooth(), velocity)
        } else {
            motion.offset.snapTo(target)
        }
    }

    LaunchedEffect(state, motion) {
        snapshotFlow { state.openRow === token }.collect { mine ->
            // A release that is already closing keeps the finger's speed.
            if (!mine && motion.offset.value > 0f && motion.offset.targetValue != 0f) {
                launch { settle(open = false, velocity = 0f) }
            }
        }
    }
    DisposableEffect(state) {
        onDispose { if (state.openRow === token) state.close() }
    }

    fun release(velocity: Float) {
        motion.dragging = false
        val fling = abs(velocity) > motion.flingPx
        val open = state.openRow === token && if (fling) velocity > 0f else motion.offset.value > motion.halfPx
        if (open) {
            if (!motion.ticked) haptics.perform(SimtHaptic.TICK)
        } else if (state.openRow === token) {
            state.close()
        }
        scope.launch { settle(open, velocity) }
    }

    val gestures =
        Modifier.pointerInput(state, mirrored, shown.isEmpty()) {
            if (shown.isEmpty()) return@pointerInput
            swipeFromEnd(
                mirrored = mirrored,
                openedBy = { motion.offset.value },
                onTapWhileOpen = { state.close() },
                onStart = {
                    motion.dragging = true
                    motion.flingPx = FLING.toPx()
                    motion.fallbackPx = count * ACTION_MIN_WIDTH.roundToPx()
                    motion.ticked = motion.offset.value > motion.halfPx
                    motion.position = motion.offset.value
                    state.openRow = token
                    state.openCoordinates = motion.coordinates
                },
                onDrag = { delta ->
                    val limit = if (motion.revealPx > 0) motion.revealPx else size.width
                    motion.position = (motion.position + delta).coerceIn(0f, limit.toFloat())
                    if (!motion.ticked && motion.position > motion.halfPx) {
                        motion.ticked = true
                        haptics.perform(SimtHaptic.TICK)
                    }
                    scope.launch { motion.offset.snapTo(motion.position) }
                },
                onEnd = { velocity -> release(velocity) },
            )
        }

    Layout(
        modifier =
            modifier
                .onGloballyPositioned {
                    motion.coordinates = it
                    if (state.openRow === token) state.openCoordinates = it
                }.clipToBounds()
                .then(gestures),
        content = {
            Box(propagateMinConstraints = true) {
                CompositionLocalProvider(LocalRowActions provides actions, content = content)
            }
            if (revealed) {
                shown.forEach { action ->
                    SwipeActionButton(action) {
                        state.close()
                        action.onClick()
                    }
                }
            }
        },
    ) { measurables, constraints ->
        val row = measurables[0].measure(constraints)
        val buttons = measurables.drop(1)
        var cell = 0
        var height = row.height
        if (buttons.isNotEmpty()) {
            val widest = buttons.maxOf { it.maxIntrinsicWidth(Constraints.Infinity) }
            val room = (row.width - ACTION_MIN_WIDTH.roundToPx()) / buttons.size
            cell = min(max(widest, ACTION_MIN_WIDTH.roundToPx()), max(room, MIN_TARGET.roundToPx()))
            height = max(height, buttons.maxOf { it.minIntrinsicHeight(cell) })
            motion.revealPx = cell * buttons.size
        }
        val placeables = buttons.map { it.measure(Constraints.fixed(cell, height)) }
        layout(row.width, height) {
            val offset = motion.offset.value.roundToInt()
            row.placeRelative(-offset, (height - row.height) / 2)
            placeables.forEachIndexed { index, button ->
                button.placeRelative(row.width - offset + index * cell, 0)
            }
        }
    }
}

/**
 * Takes a drag only when it is mostly sideways and either goes toward the start or the row is
 * already open, so the list, a parent pager and the system back gesture keep their own moves.
 * [onDrag] gets the movement toward open.
 */
private suspend fun PointerInputScope.swipeFromEnd(
    mirrored: Boolean,
    openedBy: () -> Float,
    onTapWhileOpen: () -> Unit,
    onStart: PointerInputScope.() -> Unit,
    onDrag: PointerInputScope.(Float) -> Unit,
    onEnd: (Float) -> Unit,
) {
    val towardOpen = if (mirrored) 1f else -1f
    awaitEachGesture {
        val down = awaitFirstDown(requireUnconsumed = false, pass = PointerEventPass.Initial)
        val opened = openedBy()
        val wasOpen = opened > 0f
        // A touch on the moved row closes it and does not press it. The actions keep their taps.
        val onRow =
            wasOpen &&
                if (mirrored) down.position.x > opened else down.position.x < size.width - opened
        if (onRow) down.consume()
        val velocity = VelocityTracker()
        velocity.addPosition(down.uptimeMillis, down.position)
        var moved = Offset.Zero
        var dragging = false
        while (true) {
            val change = awaitPointerEvent().changes.firstOrNull { it.id == down.id } ?: break
            if (!change.pressed) {
                if (!dragging && onRow && moved.getDistance() <= viewConfiguration.touchSlop) {
                    change.consume()
                    onTapWhileOpen()
                }
                break
            }
            if (!dragging && change.previousPressed && change.isConsumed) break
            velocity.addPosition(change.uptimeMillis, change.position)
            val delta = change.positionChange()
            moved += delta
            if (!dragging) {
                if (moved.getDistance() <= viewConfiguration.touchSlop) continue
                if (abs(moved.x) <= abs(moved.y)) break
                if (!wasOpen && moved.x * towardOpen <= 0f) break
                dragging = true
                onStart()
            }
            change.consume()
            onDrag(delta.x * towardOpen)
        }
        if (dragging) onEnd(velocity.calculateVelocity().x * towardOpen)
    }
}

@Composable
private fun SwipeActionButton(
    action: RowAction,
    onClick: () -> Unit,
) {
    val colors = MaterialTheme.colorScheme
    val background = if (action.isDestructive) colors.errorContainer else colors.secondaryContainer
    val foreground = if (action.isDestructive) colors.onErrorContainer else colors.onSecondaryContainer
    Surface(
        onClick = onClick,
        modifier = action.modifier,
        enabled = action.enabled,
        color = background,
        contentColor = if (action.enabled) foreground else colors.onSurfaceVariant,
    ) {
        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.Center,
            modifier =
                Modifier
                    .widthIn(min = MIN_TARGET)
                    .heightIn(min = MIN_TARGET)
                    .padding(horizontal = SimtSpacing.x4, vertical = SimtSpacing.x8),
        ) {
            SimtIcon(
                icon = action.icon,
                contentDescription = null,
                tint = action.ownTint ?: LocalContentColor.current,
            )
            Text(action.label, style = MaterialTheme.typography.labelSmall, textAlign = TextAlign.Center)
        }
    }
}

/** What one row remembers between gestures. Only [offset] and [dragging] are observed. */
private class SwipeMotion {
    /** How far the row is moved toward its start, in pixels. Read while placing only. */
    val offset = Animatable(0f)
    var dragging by mutableStateOf(false)
    var revealPx = 0
    var fallbackPx = 0
    var position = 0f
    var flingPx = 0f
    var ticked = false
    var coordinates: LayoutCoordinates? = null

    /** Past this the row stays open. */
    val halfPx: Float get() = (if (revealPx > 0) revealPx else fallbackPx) / 2f
}

private const val MAX_SWIPE_ACTIONS = 3
private val ACTION_MIN_WIDTH = 72.dp
private val MIN_TARGET = 48.dp
private val FLING = 400.dp
