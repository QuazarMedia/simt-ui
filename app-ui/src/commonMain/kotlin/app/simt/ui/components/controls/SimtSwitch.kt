package app.simt.ui.components.controls

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.foundation.layout.wrapContentSize
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.minimumInteractiveComponentSize
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.focusRing
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import app.simt.ui.theme.isLight
import app.simt.ui.theme.isRed
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.launch
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt

/**
 * The SIMT switch (motif `apertureOpen`): the size of a Material switch, with a camera shutter for a
 * thumb. Off, the shutter is closed; on, it has opened, stands at the other side and its light fills
 * the track, so the state is told by shape as well as by colour.
 *
 * It looks 52 x 32 dp. With [onCheckedChange] it is a switch for a screen reader, takes touches on at
 * least 48 dp and shows presses, and focus with a ring outside it: leave 4 dp of room. Without it, it is only a picture, for a row that takes the
 * tap itself: no role and no 48 dp minimum.
 *
 * The thumb travels on [SimtSprings.smooth] and opens on [SimtSprings.aperture]; a change in
 * mid-flight turns it round from where it is. On [CosmosTier.REDUCED] the new state only fades in, in
 * 150 ms. On [CosmosTier.STATIC] or with [LocalUiMotionEnabled] off it is there at once. It plays no
 * haptic. Disabled, the whole switch is shown at 38%.
 */
@Composable
public fun SimtSwitch(
    checked: Boolean,
    onCheckedChange: ((Boolean) -> Unit)?,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
) {
    val tier = LocalCosmosTier.current
    val change =
        when {
            !LocalUiMotionEnabled.current || tier == CosmosTier.STATIC -> Change.AT_ONCE
            tier == CosmosTier.REDUCED -> Change.FADE
            else -> Change.TRAVEL
        }
    val state = remember { ApertureState(checked) }
    val target by rememberUpdatedState(checked)
    // One long effect, so that a new target finds the running springs and keeps their velocity.
    LaunchedEffect(state, change) {
        snapshotFlow { target }.collect { moveTo(state, it, change) }
    }

    val colors = MaterialTheme.colorScheme.apertureColors()
    val interactions = remember { MutableInteractionSource() }
    val focused by interactions.collectIsFocusedAsState()
    val control =
        if (onCheckedChange == null) {
            Modifier
        } else {
            Modifier
                .minimumInteractiveComponentSize()
                .toggleable(
                    value = checked,
                    interactionSource = interactions,
                    indication = null,
                    enabled = enabled,
                    role = Role.Switch,
                    onValueChange = onCheckedChange,
                )
        }

    Box(
        modifier
            .then(control)
            .wrapContentSize()
            .requiredSize(WIDTH.dp, HEIGHT.dp)
            // Set off, or it would vanish against the filled track.
            .focusRing(focused, MaterialTheme.colorScheme.primary, CircleShape, FOCUS_GAP)
            .graphicsLayer { alpha = state.fade.value * if (enabled) 1f else DISABLED_ALPHA }
            .clip(CircleShape)
            .indication(interactions, ripple())
            .drawAperture(state, colors),
    )
}

private val FOCUS_GAP = 2.dp

private enum class Change { AT_ONCE, FADE, TRAVEL }

/** Where the thumb is from off (0) to on (1), how far its shutter is open and how opaque it all is. */
private class ApertureState(
    on: Boolean,
) {
    val travel = Animatable(position(on), THRESHOLD)
    val open = Animatable(position(on), THRESHOLD)
    val fade = Animatable(1f)
}

private fun position(on: Boolean): Float = if (on) 1f else 0f

private fun CoroutineScope.moveTo(
    state: ApertureState,
    on: Boolean,
    change: Change,
) {
    val end = position(on)
    if (change == Change.TRAVEL) {
        // Ends a fade that a change of tier cut short.
        launch { state.fade.snapTo(1f) }
        launch { state.travel.animateTo(end, SimtSprings.smooth(THRESHOLD)) }
        launch { state.open.animateTo(end, if (on) SimtSprings.aperture(THRESHOLD) else SimtSprings.smooth(THRESHOLD)) }
        return
    }
    launch {
        val changed = state.open.targetValue != end
        state.fade.snapTo(if (change == Change.FADE && changed) 0f else 1f)
        state.travel.snapTo(end)
        state.open.snapTo(end)
        state.fade.animateTo(1f, tween(SimtMotion.FAST))
    }
}

/** The colours of the switch in one scheme. */
@Immutable
private class ApertureColors(
    /** The track when off, and what is seen through the seams and the hexagon then. */
    val track: Color,
    /** The line and the blades when off. */
    val offBlade: Color,
    /** The light that fills the track, and the line and the seams when on. */
    val light: Color,
    val onBlade: Color,
    val onHexagon: Color,
)

private fun ColorScheme.apertureColors(): ApertureColors =
    ApertureColors(
        track = surfaceContainerHighest,
        // Red light only: the outline is too faint there, and there is no white and no gold.
        offBlade = if (isRed) primary else outline,
        light = primary,
        onBlade = if (isRed) background else onPrimary,
        onHexagon = if (isLight || isRed) primary else SimtGold,
    )

/** Draws the switch in a box of [WIDTH] x [HEIGHT] units, reading the animation while drawing only. */
private fun Modifier.drawAperture(
    state: ApertureState,
    colors: ApertureColors,
): Modifier =
    drawWithCache {
        val unit = size.width / WIDTH
        val inset = LINE / 2
        val capsule =
            Path().apply {
                addRoundRect(RoundRect(inset, inset, WIDTH - inset, HEIGHT - inset, CornerRadius(HEIGHT / 2 - inset)))
            }
        val line = Stroke(LINE)
        val hexagon = Path()
        val hexagonEdge = Stroke(HEXAGON_EDGE, join = StrokeJoin.Round)
        onDrawBehind {
            val open = state.open.value
            val shown = open.coerceIn(0f, 1f)
            val travelled = THUMB_START + (WIDTH - 2 * THUMB_START) * state.travel.value
            val x = if (layoutDirection == LayoutDirection.Rtl) WIDTH - travelled else travelled
            val centre = Offset(x, HEIGHT / 2)
            scale(unit, Offset.Zero) {
                drawPath(capsule, colors.track)
                clipPath(capsule) { drawCircle(colors.light, LIGHT_RADIUS * shown, centre) }
                drawPath(capsule, lerp(colors.offBlade, colors.light, shown), style = line)

                drawCircle(lerp(colors.offBlade, colors.onBlade, shown), THUMB_RADIUS, centre)
                val corner = CLOSED_CORNER + CORNER_GROWTH * open.coerceIn(0f, MAX_OPEN)
                val turn = OPEN_TURN - TURN_SWEEP * (1f - open)
                val seam = lerp(colors.track, colors.light, shown)
                // Reaches its own colour a little sooner than the blades do.
                val fill = lerp(colors.track, colors.onHexagon, (open * HEXAGON_LEAD).coerceIn(0f, 1f))
                rotate(turn, centre) {
                    drawSeams(centre, corner, seam)
                    hexagon.setHexagon(centre, corner)
                    drawPath(hexagon, fill)
                    drawPath(hexagon, seam, style = hexagonEdge)
                }
            }
        }
    }

/**
 * The six seams of a hexagon with its first corner at angle 0: each follows one side on, from its
 * corner to the rim of the thumb.
 */
private fun DrawScope.drawSeams(
    centre: Offset,
    corner: Float,
    color: Color,
) {
    // The second corner, and how far the first side runs on from there to the rim.
    val start = centre + Offset(corner * cos(SIDE_ANGLE), corner * sin(SIDE_ANGLE))
    val length = sqrt(THUMB_RADIUS * THUMB_RADIUS - 0.75f * corner * corner) - corner / 2
    val end = start + Offset(length * cos(2 * SIDE_ANGLE), length * sin(2 * SIDE_ANGLE))
    repeat(SIDES) { rotate(it * SIDE_DEGREES, centre) { drawLine(color, start, end, SEAM) } }
}

private fun Path.setHexagon(
    centre: Offset,
    corner: Float,
) {
    rewind()
    moveTo(centre.x + corner, centre.y)
    for (index in 1 until SIDES) {
        lineTo(centre.x + corner * cos(index * SIDE_ANGLE), centre.y + corner * sin(index * SIDE_ANGLE))
    }
    close()
}

/** SIMT gold, the light seen through the open shutter in a dark theme. */
private val SimtGold = Color(0xFFFFC766)

// In dp of the 52 x 32 box.
private const val WIDTH = 52f
private const val HEIGHT = 32f
private const val LINE = 1.5f
private const val THUMB_START = 16f
private const val THUMB_RADIUS = 12f
private const val SEAM = 1f
private const val HEXAGON_EDGE = 0.8f
private const val LIGHT_RADIUS = 44f
private const val CLOSED_CORNER = 1.2f
private const val CORNER_GROWTH = 6.6f

private const val SIDES = 6
private const val SIDE_DEGREES = 360f / SIDES
private const val SIDE_ANGLE = (kotlin.math.PI / 3).toFloat()

/** The turn of the open hexagon, which stands it with a corner up, and how far it turns to get there. */
private const val OPEN_TURN = 90f
private const val TURN_SWEEP = 100f

/** How far the spring may carry the shutter past open. */
private const val MAX_OPEN = 1.2f
private const val HEXAGON_LEAD = 1.5f
private const val DISABLED_ALPHA = 0.38f
private const val THRESHOLD = 0.001f
