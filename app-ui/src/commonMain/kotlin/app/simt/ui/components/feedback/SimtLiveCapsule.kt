package app.simt.ui.components.feedback

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.derivedStateOf
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.focus.FocusRequester
import androidx.compose.ui.focus.focusRequester
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.lerp
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.collapse
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.expand
import androidx.compose.ui.semantics.isTraversalGroup
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.traversalIndex
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Popup
import androidx.compose.ui.window.PopupPositionProvider
import androidx.compose.ui.window.PopupProperties
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.canopyGlass
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import app.simt.ui.theme.SimtSpacing

/** One action inside an open [SimtLiveCapsule]. A tap runs it and closes the capsule. */
@Immutable
public class LiveCapsuleAction(
    public val label: String,
    public val icon: ImageVector? = null,
    public val onClick: () -> Unit,
)

/**
 * A live capsule (`liveCapsule`, motif `capsuleMorph`): an ongoing task shown as a small glass pill
 * with a title and a value, which opens in place into its detail at the person's request (C15, C37,
 * M17, C16). Another tap on its head, a tap outside or Back closes it. It never opens by itself and
 * has no loop.
 *
 * Closed it is at least 48 dp high and as wide as its content up to [maxWidth]; the title ends with
 * an ellipsis after one line, from text size 1.5 after two. The value is never cut. The detail lies in a popup above the screen, so nothing moves
 * when it opens. A screen reader gets one button when closed and no announcement when [value]
 * changes. With reduced motion the detail fades in; with static or no motion it is there at once.
 *
 * @param expanded null to let the capsule remember it itself.
 * @param expandLabel what a tap does while closed, such as "Show details".
 * @param collapseLabel what a tap on the head does while open.
 * @param valueDescription [value] as it is spoken, with its unit in full.
 * @param actions at most three.
 * @param onSizeChange the size of the closed capsule, and zero when it leaves, so that a screen can
 * keep its commands free of it.
 * @param anchor the part of the capsule that stays where it is when it opens. With
 * [Alignment.BottomCenter], for a capsule low on a screen, it opens upwards to both sides, and its
 * head stays below the detail. Where that does not fit the screen, it opens as far as it can.
 * @param leading a small mark before the title, shown closed and open. It is not read out.
 * @param detail more of the status, between the head and the actions.
 */
@Composable
public fun SimtLiveCapsule(
    title: String,
    value: String,
    expandLabel: String,
    collapseLabel: String,
    modifier: Modifier = Modifier,
    expanded: Boolean? = null,
    onExpandedChange: (Boolean) -> Unit = {},
    valueDescription: String = value,
    actions: List<LiveCapsuleAction> = emptyList(),
    maxWidth: Dp = 280.dp,
    onSizeChange: (DpSize) -> Unit = {},
    anchor: Alignment = Alignment.TopStart,
    leading: (@Composable () -> Unit)? = null,
    detail: (@Composable () -> Unit)? = null,
) {
    var remembered by rememberSaveable { mutableStateOf(false) }
    val open = expanded ?: remembered

    fun setOpen(next: Boolean) {
        remembered = next
        onExpandedChange(next)
    }

    val motion = LocalUiMotionEnabled.current
    val tier = LocalCosmosTier.current
    val grows = motion && tier == CosmosTier.FULL
    val fades = motion && tier == CosmosTier.REDUCED
    val progress = remember { Animatable(if (open) 1f else 0f) }
    LaunchedEffect(open, grows, fades) {
        val target = if (open) 1f else 0f
        when {
            grows -> progress.animateTo(target, SimtSprings.bouncy(MORPH_THRESHOLD))
            fades -> progress.animateTo(target, tween(SimtMotion.FAST))
            else -> progress.snapTo(target)
        }
    }
    val shown by remember { derivedStateOf { progress.value > 0f } }

    val density = LocalDensity.current
    val report by rememberUpdatedState(onSizeChange)
    var closed by remember { mutableStateOf(IntSize.Zero) }
    DisposableEffect(Unit) { onDispose { report(DpSize.Zero) } }

    val focus = remember { FocusRequester() }
    var wasOpen by remember { mutableStateOf(false) }
    LaunchedEffect(open) {
        if (!open && wasOpen) {
            // The popup gives the window focus back a frame after it leaves.
            withFrameNanos {}
            focus.requestFocus()
        }
        wasOpen = open
    }

    Box(modifier) {
        Box(
            modifier =
                Modifier
                    .graphicsLayer { alpha = 1f - progress.value.coerceIn(0f, 1f) }
                    .onSizeChanged {
                        closed = it
                        report(with(density) { DpSize(it.width.toDp(), it.height.toDp()) })
                    }
                    .widthIn(min = TOUCH, max = maxWidth)
                    .heightIn(min = TOUCH)
                    .canopyGlass(shape = RoundedCornerShape(percent = 50))
                    .focusRequester(focus)
                    .clickable(onClickLabel = expandLabel, role = Role.Button) { setOpen(true) }
                    .semantics {
                        expand(expandLabel) {
                            setOpen(true)
                            true
                        }
                    },
            contentAlignment = Alignment.CenterStart,
        ) {
            Head(
                title = title,
                value = value,
                leading = leading,
                titleLines = if (density.fontScale >= LARGE_TEXT) 2 else 1,
                modifier = Modifier.clearAndSetSemantics { contentDescription = "$title, $valueDescription" },
            )
        }

        if (open || shown) {
            val places = remember(anchor) { CapsulePlaces(anchor) }
            Popup(
                popupPositionProvider = places,
                onDismissRequest = { setOpen(false) },
                properties = PopupProperties(focusable = true),
            ) {
                val path = remember { Path() }
                val corner = with(density) { DETAIL_CORNER.toPx() }
                Column(
                    modifier =
                        Modifier
                            .graphicsLayer { if (!grows) alpha = progress.value.coerceIn(0f, 1f) }
                            .drawWithContent {
                                val share = if (grows) progress.value.coerceIn(0f, 1f) else 1f
                                val whole = Rect(0f, 0f, size.width, size.height)
                                val left = places.capsuleLeft.toFloat()
                                val top = places.capsuleTop.toFloat()
                                val from = Rect(left, top, left + closed.width, top + closed.height)
                                val radius = closed.height / 2f + (corner - closed.height / 2f) * share
                                path.rewind()
                                path.addRoundRect(RoundRect(lerp(from, whole, share), CornerRadius(radius)))
                                clipPath(path) { this@drawWithContent.drawContent() }
                            }
                            .canopyGlass(shape = RoundedCornerShape(DETAIL_CORNER), surfaceAlpha = 0.96f)
                            .widthIn(min = with(density) { closed.width.toDp() }, max = maxOf(maxWidth, DETAIL_WIDTH))
                            .width(IntrinsicSize.Max)
                            .graphicsLayer { if (grows) alpha = progress.value.coerceIn(0f, 1f) },
                ) {
                    val head = @Composable {
                        Box(
                            modifier =
                                Modifier
                                    .fillMaxWidth()
                                    .heightIn(min = TOUCH)
                                    // Read before the detail, also from below it.
                                    .semantics {
                                        isTraversalGroup = true
                                        traversalIndex = -1f
                                    }
                                    .clickable(onClickLabel = collapseLabel, role = Role.Button) { setOpen(false) }
                                    .semantics {
                                        collapse(collapseLabel) {
                                            setOpen(false)
                                            true
                                        }
                                    },
                            contentAlignment = places.headAlignment,
                        ) {
                            Head(
                                title = title,
                                value = value,
                                leading = leading,
                                titleLines = 3,
                                modifier = Modifier.clearAndSetSemantics { contentDescription = "$title, $valueDescription" },
                            )
                        }
                    }
                    if (!places.opensUp) head()
                    detail?.let { Box(Modifier.padding(horizontal = SIDE)) { it() } }
                    if (actions.isNotEmpty()) Actions(actions.take(MAX_ACTIONS)) { setOpen(false) }
                    if (places.opensUp) head()
                }
            }
        }
    }
}

@Composable
private fun Head(
    title: String,
    value: String,
    leading: (@Composable () -> Unit)?,
    titleLines: Int,
    modifier: Modifier,
) {
    Row(
        modifier = modifier.padding(horizontal = SIDE, vertical = SimtSpacing.x8),
        horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x8),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        leading?.invoke()
        Text(
            text = title,
            modifier = Modifier.weight(1f, fill = false),
            color = MaterialTheme.colorScheme.onSurface,
            style = MaterialTheme.typography.titleSmall,
            maxLines = titleLines,
            overflow = TextOverflow.Ellipsis,
        )
        Text(
            text = value,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
            style = MaterialTheme.typography.labelLarge,
        )
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun Actions(
    actions: List<LiveCapsuleAction>,
    close: () -> Unit,
) {
    FlowRow(modifier = Modifier.padding(horizontal = SimtSpacing.x4), horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x4)) {
        actions.forEach { action ->
            TextButton(
                onClick = {
                    close()
                    action.onClick()
                },
                modifier = Modifier.heightIn(min = TOUCH),
            ) {
                action.icon?.let {
                    SimtIcon(
                        icon = it,
                        contentDescription = null,
                        modifier = Modifier.padding(end = SimtSpacing.x8),
                        size = 18.dp,
                    )
                }
                Text(action.label)
            }
        }
    }
}

/** Puts the detail over the capsule, growing away from [anchor], or the other way when it must. */
internal class CapsulePlaces(
    private val anchor: Alignment,
) : PopupPositionProvider {
    var capsuleLeft = 0
        private set
    var capsuleTop = 0
        private set

    val opensUp: Boolean = shift(IntSize(1, 1), IntSize(1, 3), LayoutDirection.Ltr).y < 0

    /** Where the head stands in the width of the detail, so that it does not move. */
    val headAlignment: Alignment =
        Alignment { size, space, direction ->
            IntOffset(anchor.align(size, space, direction).x, (space.height - size.height) / 2)
        }

    private fun shift(
        capsule: IntSize,
        detail: IntSize,
        direction: LayoutDirection,
    ): IntOffset = anchor.align(detail, capsule, direction)

    override fun calculatePosition(
        anchorBounds: IntRect,
        windowSize: IntSize,
        layoutDirection: LayoutDirection,
        popupContentSize: IntSize,
    ): IntOffset {
        val shift = shift(anchorBounds.size, popupContentSize, layoutDirection)
        val x = (anchorBounds.left + shift.x).coerceIn(0, (windowSize.width - popupContentSize.width).coerceAtLeast(0))
        val wanted = anchorBounds.top + shift.y
        val y =
            when {
                wanted < 0 -> anchorBounds.top.coerceAtMost(windowSize.height - popupContentSize.height)
                wanted + popupContentSize.height > windowSize.height -> anchorBounds.bottom - popupContentSize.height
                else -> wanted
            }.coerceAtLeast(0)
        capsuleLeft = anchorBounds.left - x
        capsuleTop = anchorBounds.top - y
        return IntOffset(x, y)
    }
}

private const val MAX_ACTIONS = 3
private const val MORPH_THRESHOLD = 0.001f
private const val LARGE_TEXT = 1.5f
private val TOUCH = 48.dp
private val SIDE = 16.dp
private val DETAIL_CORNER = 24.dp
private val DETAIL_WIDTH = 320.dp
