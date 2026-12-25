package app.simt.ui.components.sheets

import androidx.compose.animation.core.animate
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.setValue
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.input.nestedscroll.NestedScrollConnection
import androidx.compose.ui.input.nestedscroll.NestedScrollSource
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Velocity
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtHaptics
import app.simt.ui.effects.SimtSprings
import app.simt.ui.effects.rememberSimtHaptics
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Job
import kotlinx.coroutines.launch

/** Past this part of its height, letting go closes the sheet. */
private const val CLOSING_PART = 1f / 3f

/** A fling this fast, per second, decides by itself. */
private val CLEAR_FLING = 800.dp

/** A closing spring aims this far past the edge and ends as close to it, so it ends off screen. */
private const val PAST_THE_EDGE = 0.1f

/**
 * A sheet held by the finger. [offset] is how far it is pulled towards its edge, in pixels.
 * [onPulledAway] takes the exit to play and says whether the sheet closes.
 */
@Stable
internal class SheetPull(
    /** 1 for a bottom sheet, -1 for a top one. */
    val direction: Float,
    private val flingPx: Float,
    private val scope: CoroutineScope,
    private val haptics: SimtHaptics,
) {
    var offset by mutableFloatStateOf(0f)
        private set
    var height by mutableFloatStateOf(0f)
    val fraction: Float get() = if (height > 0f) (offset / height).coerceIn(0f, 1f) else 0f

    var motion = SurfaceMotion.TRAVEL
    var enabled = true
    var onPulledAway: (exit: suspend () -> Unit) -> Boolean = { false }

    private var settling: Job? = null
    private var passed = false

    fun start() {
        settling?.cancel()
        passed = offset > height * CLOSING_PART
    }

    /** Moves by [delta] screen pixels, down being positive. */
    fun dragBy(delta: Float) {
        if (!enabled || height <= 0f) return
        settling?.cancel()
        offset = (offset + delta * direction).coerceIn(0f, height)
        if (!passed && offset > height * CLOSING_PART) {
            passed = true
            haptics.perform(SimtHaptic.DETENT)
        }
    }

    /** Lets go at [velocity] screen pixels per second. */
    fun release(velocity: Float) {
        val speed = velocity * direction
        passed = false
        if (offset <= 0f) return
        val closes = enabled && (speed > flingPx || (speed > -flingPx && offset > height * CLOSING_PART))
        if (closes && onPulledAway { leave(speed) }) return
        settling =
            scope.launch {
                if (motion == SurfaceMotion.TRAVEL) {
                    animate(offset, 0f, speed, SimtSprings.smooth(1f)) { value, _ -> offset = value.coerceAtLeast(0f) }
                }
                offset = 0f
            }
    }

    private suspend fun leave(speed: Float) {
        if (motion != SurfaceMotion.TRAVEL) return
        val past = height * PAST_THE_EDGE
        animate(offset, height + past, speed.coerceAtLeast(0f), SimtSprings.smooth(past)) { value, _ -> offset = value }
    }

    val nestedScroll =
        object : NestedScrollConnection {
            // The sheet comes back before its content scrolls again.
            override fun onPreScroll(
                available: Offset,
                source: NestedScrollSource,
            ): Offset {
                if (source != NestedScrollSource.UserInput || offset <= 0f || available.y * direction >= 0f) return Offset.Zero
                val before = offset
                dragBy(available.y)
                return Offset(0f, (offset - before) * direction)
            }

            // What the content could not scroll pulls the sheet.
            override fun onPostScroll(
                consumed: Offset,
                available: Offset,
                source: NestedScrollSource,
            ): Offset {
                if (source != NestedScrollSource.UserInput || !enabled || available.y * direction <= 0f) return Offset.Zero
                if (offset <= 0f) start()
                dragBy(available.y)
                return Offset(0f, available.y)
            }

            override suspend fun onPreFling(available: Velocity): Velocity {
                if (offset <= 0f) return Velocity.Zero
                release(available.y)
                return available
            }
        }
}

@Composable
internal fun rememberSheetPull(
    edge: SheetEdge,
    motion: SurfaceMotion,
    enabled: Boolean,
    onPulledAway: (exit: suspend () -> Unit) -> Boolean,
): SheetPull {
    val scope = rememberCoroutineScope()
    val haptics = rememberSimtHaptics()
    val flingPx = with(LocalDensity.current) { CLEAR_FLING.toPx() }
    val pull =
        remember(edge, flingPx, haptics) {
            SheetPull(if (edge == SheetEdge.Bottom) 1f else -1f, flingPx, scope, haptics)
        }
    pull.motion = motion
    pull.enabled = enabled
    pull.onPulledAway = onPulledAway
    return pull
}
