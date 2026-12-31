package app.simt.ui.components.controls

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import app.simt.ui.effects.rememberSimtHaptics
import app.simt.ui.theme.SimtSpacing
import kotlinx.coroutines.flow.collectLatest
import kotlin.math.roundToInt

/**
 * One option of a [SimtSegmentedButton].
 *
 * @param badge a small mark after the label, such as a lock. Give its icon a content description
 * when it says something: it is read with the label.
 * @param contentDescription what a screen reader says instead of the label, for a label too short
 * to be understood alone. `null` leaves the label to be read.
 */
@Immutable
public class SimtSegment(
    public val label: String,
    public val icon: ImageVector? = null,
    public val badge: (@Composable () -> Unit)? = null,
    public val contentDescription: String? = null,
)

/**
 * A segmented control (`segmentedControl`, motif `thumbGlide`): two to seven named options, one of
 * them selected, with a thumb that glides under labels that never move (C12, C19).
 *
 * The control looks about 36 dp high; each option takes touches on at least 48 dp. Options that do
 * not fit scroll sideways and the selected one is brought into view. A tap on another option gives
 * one [SimtHaptic.TICK]; a change from outside gives none.
 *
 * @param position optional place of the thumb between options, such as 1.4 between the second and
 * the third, for a pager under the control. It is read while drawing only, so the thumb moves with
 * the finger. Without it the thumb goes to [selectedIndex] on [SimtSprings.snap]; with reduced,
 * static or no motion it is there at once.
 */
@Composable
public fun SimtSegmentedButton(
    options: List<SimtSegment>,
    selectedIndex: Int,
    onSelect: (Int) -> Unit,
    modifier: Modifier = Modifier,
    position: (() -> Float)? = null,
) {
    require(options.size in MIN_SEGMENTS..MAX_SEGMENTS) { "A segmented control has 2 to 7 options." }
    val selected = selectedIndex.coerceIn(0, options.lastIndex)
    val motion = LocalUiMotionEnabled.current
    val tier = LocalCosmosTier.current
    val glides = motion && tier == CosmosTier.FULL
    val fades = motion && tier == CosmosTier.REDUCED
    val haptics = rememberSimtHaptics()
    val glide = remember { Animatable(selected.toFloat()) }
    val alpha = remember { Animatable(1f) }
    LaunchedEffect(selected, position == null, glides, fades) {
        val target = selected.toFloat()
        if (position != null || !glides) {
            val moved = glide.value != target
            glide.snapTo(target)
            if (position == null && fades && moved) {
                alpha.snapTo(0f)
                alpha.animateTo(1f, tween(SimtMotion.FAST))
            } else {
                alpha.snapTo(1f)
            }
        } else {
            alpha.snapTo(1f)
            glide.animateTo(target, SimtSprings.snap(THUMB_THRESHOLD))
        }
    }

    // Where each option starts, from the start edge, then where the last one ends.
    val edges = remember { mutableStateOf(IntArray(0)) }
    val scroll = rememberScrollState()
    val current by rememberUpdatedState(selected)
    val smooth by rememberUpdatedState(glides)
    LaunchedEffect(scroll) {
        var shown = false
        snapshotFlow { Triple(current, edges.value, scroll.viewportSize) }.collectLatest { (index, places, viewport) ->
            if (viewport == 0 || viewport == Int.MAX_VALUE || index + 1 >= places.size) return@collectLatest
            val start = places[index]
            val end = places[index + 1]
            val target =
                when {
                    start < scroll.value -> start
                    end > scroll.value + viewport -> minOf(start, end - viewport)
                    else -> null
                }
            if (target != null) {
                if (shown && smooth) scroll.animateScrollTo(target) else scroll.scrollTo(target)
            }
            shown = true
        }
    }

    val colors = MaterialTheme.colorScheme
    val density = LocalDensity.current
    val stroke = remember(density) { Stroke(with(density) { 1.dp.toPx() }) }

    Box(modifier.horizontalScroll(scroll)) {
        Layout(
            modifier =
                Modifier
                    .selectableGroup()
                    .drawBehind {
                        val places = edges.value
                        if (places.size != options.size + 1) return@drawBehind
                        val inset = TRACK_INSET.toPx()
                        val trackHeight = size.height - 2 * inset
                        val trackCorner = CornerRadius(trackHeight / 2)
                        drawRoundRect(colors.surfaceContainer, Offset(0f, inset), Size(size.width, trackHeight), trackCorner)

                        val at = (position?.invoke() ?: glide.value).coerceIn(-OVERSHOOT, options.lastIndex + OVERSHOOT)
                        val from = at.toInt().coerceIn(0, options.lastIndex - 1)
                        val share = at - from
                        val pad = THUMB_INSET.toPx()
                        val start = places[from] + (places[from + 1] - places[from]) * share
                        val fromWidth = places[from + 1] - places[from]
                        val toWidth = places[from + 2] - places[from + 1]
                        val width = fromWidth + (toWidth - fromWidth) * share.coerceIn(0f, 1f) - 2 * pad
                        val left = (start + pad).coerceIn(pad, maxOf(pad, size.width - pad - width))
                        val x = if (layoutDirection == LayoutDirection.Rtl) size.width - left - width else left
                        val height = trackHeight - 2 * pad
                        val corner = CornerRadius(height / 2)
                        val topLeft = Offset(x, inset + pad)
                        val thumb = Size(width, height)
                        drawRoundRect(colors.secondaryContainer, topLeft, thumb, corner, alpha = alpha.value)
                        drawRoundRect(colors.outline, topLeft, thumb, corner, alpha = alpha.value, style = stroke)
                    },
            content = {
                options.forEachIndexed { index, option ->
                    Segment(option, index == selected) {
                        if (index != selected) haptics.perform(SimtHaptic.TICK)
                        onSelect(index)
                    }
                }
            },
        ) { measurables, constraints ->
            val natural = measurables.map { it.maxIntrinsicWidth(Constraints.Infinity) }
            val height = measurables.indices.maxOf { measurables[it].minIntrinsicHeight(natural[it]) }
            val spare = (constraints.minWidth - natural.sum()).coerceAtLeast(0)
            val places = IntArray(measurables.size + 1)
            val placeables =
                measurables.mapIndexed { index, measurable ->
                    val extra = (spare * (index + 1f) / measurables.size).roundToInt() - (spare * index.toFloat() / measurables.size).roundToInt()
                    val width = natural[index] + extra
                    places[index + 1] = places[index] + width
                    measurable.measure(Constraints.fixed(width, height))
                }
            if (!places.contentEquals(edges.value)) edges.value = places
            layout(places.last(), height) {
                placeables.forEachIndexed { index, placeable -> placeable.placeRelative(places[index], 0) }
            }
        }
    }
}

@Composable
private fun Segment(
    option: SimtSegment,
    selected: Boolean,
    onClick: () -> Unit,
) {
    val interactions = remember { MutableInteractionSource() }
    val color = if (selected) MaterialTheme.colorScheme.onSecondaryContainer else MaterialTheme.colorScheme.onSurfaceVariant
    Box(
        modifier =
            Modifier
                .defaultMinSize(minWidth = TOUCH, minHeight = TOUCH)
                .selectable(selected = selected, interactionSource = interactions, indication = null, role = Role.Tab, onClick = onClick),
        contentAlignment = Alignment.Center,
    ) {
        Row(
            modifier =
                Modifier
                    .padding(vertical = TRACK_INSET + THUMB_INSET)
                    .clip(RoundedCornerShape(percent = 50))
                    .indication(interactions, ripple())
                    .padding(horizontal = SimtSpacing.x16, vertical = SimtSpacing.x4),
            horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x8),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            option.icon?.let {
                SimtIcon(
                    icon = it,
                    contentDescription = null,
                    size = 18.dp,
                    tint = color,
                )
            }
            // Replaces the label for a screen reader, so that the badge is still read after it.
            val spoken = option.contentDescription?.let { name -> Modifier.clearAndSetSemantics { contentDescription = name } }
            Text(
                option.label,
                modifier = spoken ?: Modifier,
                color = color,
                style = MaterialTheme.typography.labelLarge,
                maxLines = 1,
                softWrap = false,
            )
            option.badge?.invoke()
        }
    }
}

private const val MIN_SEGMENTS = 2
private const val MAX_SEGMENTS = 7
private const val THUMB_THRESHOLD = 0.001f
private const val OVERSHOOT = 0.2f
private val TOUCH = 48.dp
private val TRACK_INSET = SimtSpacing.x4
private val THUMB_INSET = SimtSpacing.x4
