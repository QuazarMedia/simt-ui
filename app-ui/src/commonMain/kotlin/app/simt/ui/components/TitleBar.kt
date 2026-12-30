package app.simt.ui.components

import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.MultiContentMeasurePolicy
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.theme.SimtSpacing
import kotlin.math.max
import kotlin.math.min

/** What differs between the bars with a title and buttons at its end. */
@Immutable
internal data class TitleBarLimits(
    /** The most actions that show as buttons, that of the menu not among them. */
    val maxActions: Int,
    /**
     * The room a title keeps beside two buttons at the normal font size, unless it is shorter.
     * [Dp.Infinity] for a title that is never cut: buttons then show only beside all of it on one line.
     */
    val shortTitleRoom: Dp,
)

/**
 * The number of actions that show as buttons, all widths in pixels. Where it is below [actionCount],
 * the menu button follows them and lists the rest.
 *
 * [startWidth] is that of the button before the title, or null without one. [titleWidth] is the
 * width of the title on one line. [shownBefore] is the last answer for the same [actionCount], or
 * null: one button more than that needs some room to spare, so that a title that changes by a
 * little does not make a button come and go.
 */
internal fun Density.actionsOnBar(
    barWidth: Int,
    startWidth: Int?,
    buttonWidth: Int,
    titleWidth: Int,
    actionCount: Int,
    shownBefore: Int?,
    limits: TitleBarLimits,
): Int {
    if (actionCount <= 1) return actionCount
    for (buttons in min(actionCount, MAX_BUTTONS) downTo 2) {
        // Where not every action is shown, one of the buttons is the menu's.
        val actions = if (buttons == actionCount && actionCount <= limits.maxActions) actionCount else buttons - 1
        val title = if (buttons >= ROOMY_BUTTONS) titleWidth else min(titleWidth, (limits.shortTitleRoom * fontScale).roundToPx())
        val spare = if (shownBefore != null && actions > shownBefore) StabilityRoom.roundToPx() else 0
        if (titleRoom(barWidth, startWidth, buttons * buttonWidth) >= title + spare) return actions
    }
    return 0
}

/**
 * [navigation], [title] and as many of [actionCount] actions as [actionsOnBar] finds room for.
 * [buttons] draws those and, where some are left, the menu button. It is composed during layout, so
 * no frame shows another number of them.
 */
@Composable
internal fun TitleBar(
    navigation: (@Composable () -> Unit)?,
    title: @Composable () -> Unit,
    actionCount: Int,
    limits: TitleBarLimits,
    modifier: Modifier = Modifier,
    buttons: @Composable (onBar: Int) -> Unit,
) {
    val policy = remember(actionCount, limits) { TitleBarPolicy(actionCount, limits) }
    val buttonsHost = @Composable {
        // The bar offers the width of the actions that stay on it as the least width of their group.
        BoxWithConstraints {
            val buttonWidth = with(LocalDensity.current) { BarButtonSize.roundToPx() }
            buttons(constraints.minWidth / buttonWidth)
        }
    }
    Layout(
        contents = listOf({ if (navigation != null) navigation() }, title, buttonsHost),
        modifier = modifier.fillMaxWidth(),
        measurePolicy = policy,
    )
}

/**
 * The title starts after the first button and may be as wide as the buttons at the end leave it.
 *
 * The intrinsic sizes never ask the group of buttons, which is composed during layout and has none.
 */
private class TitleBarPolicy(
    private val actionCount: Int,
    private val limits: TitleBarLimits,
) : MultiContentMeasurePolicy {
    private var shownBefore: Int? = null

    override fun MeasureScope.measure(
        measurables: List<List<Measurable>>,
        constraints: Constraints,
    ): MeasureResult {
        val (navigationParts, titleParts, buttonParts) = measurables
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val width = constraints.maxWidth
        val start = navigationParts.firstOrNull()?.measure(loose)
        val onBar = onBar(width, start?.width, titleParts.first())
        if (width > 0) shownBefore = onBar

        val actionsWidth = onBar * BarButtonSize.roundToPx()
        val room = (width - (start?.width ?: 0)).coerceAtLeast(0)
        val end = buttonParts.first().measure(loose.copy(minWidth = actionsWidth, maxWidth = max(room, actionsWidth)))
        val titleRoom = titleRoom(width, start?.width, end.width)
        val title = titleParts.first().measure(loose.copy(maxWidth = titleRoom.coerceAtLeast(0)))
        val height = maxOf(start?.height ?: 0, title.height, end.height)
        return layout(width, height) {
            start?.placeRelative(0, (height - start.height) / 2)
            title.placeRelative(startRoom(start?.width), (height - title.height) / 2)
            end.placeRelative(width - end.width, (height - end.height) / 2)
        }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(
        measurables: List<List<IntrinsicMeasurable>>,
        height: Int,
    ): Int {
        val start = measurables[0].firstOrNull()?.minIntrinsicWidth(height)
        val buttons = min(actionCount, 1) * BarButtonSize.roundToPx()
        // A title that may be cut needs no room of its own.
        if (limits.shortTitleRoom != Dp.Infinity) return (start ?: 0) + buttons
        return startRoom(start) + measurables[1].first().minIntrinsicWidth(height) + buttonsRoom(buttons)
    }

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(
        measurables: List<List<IntrinsicMeasurable>>,
        height: Int,
    ): Int {
        val start = measurables[0].firstOrNull()?.maxIntrinsicWidth(height)
        val buttons = min(actionCount, MAX_BUTTONS)
        return startRoom(start) + measurables[1].first().maxIntrinsicWidth(height) + buttonsRoom(buttons * BarButtonSize.roundToPx())
    }

    override fun IntrinsicMeasureScope.minIntrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int = intrinsicHeight(measurables, width)

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int = intrinsicHeight(measurables, width)

    private fun IntrinsicMeasureScope.intrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int {
        val start = measurables[0].firstOrNull()
        val title = measurables[1].first()
        val startWidth = start?.maxIntrinsicWidth(Constraints.Infinity)
        val titleRoom =
            if (width == Constraints.Infinity) {
                width
            } else {
                val onBar = onBar(width, startWidth, title)
                val buttons = if (onBar < actionCount) onBar + 1 else onBar
                titleRoom(width, startWidth, buttons * BarButtonSize.roundToPx()).coerceAtLeast(0)
            }
        return maxOf(
            start?.maxIntrinsicHeight(startWidth ?: 0) ?: 0,
            title.maxIntrinsicHeight(titleRoom),
            if (actionCount > 0) BarButtonSize.roundToPx() else 0,
        )
    }

    private fun Density.onBar(
        width: Int,
        startWidth: Int?,
        title: IntrinsicMeasurable,
    ): Int =
        actionsOnBar(
            barWidth = width,
            startWidth = startWidth,
            buttonWidth = BarButtonSize.roundToPx(),
            // Asked only where it decides something.
            titleWidth = if (actionCount > 1) title.maxIntrinsicWidth(Constraints.Infinity) else 0,
            actionCount = actionCount,
            shownBefore = shownBefore,
            limits = limits,
        )
}

/**
 * The widest the title may be, between the first button and buttons that are [buttonsWidth] wide.
 * It may be below zero.
 */
private fun Density.titleRoom(
    barWidth: Int,
    startWidth: Int?,
    buttonsWidth: Int,
): Int = barWidth - startRoom(startWidth) - buttonsRoom(buttonsWidth)

/** What a button before the title takes from it: its width and the gap after it. */
private fun Density.startRoom(startWidth: Int?): Int = if (startWidth == null) 0 else startWidth + LeadingGap.roundToPx()

/** What the buttons at the end take from the title: their own width and the gap before them. */
private fun Density.buttonsRoom(buttonsWidth: Int): Int = if (buttonsWidth == 0) 0 else buttonsWidth + TitleGap.roundToPx()

/** The touch target of every button of a bar. */
internal val BarButtonSize = 48.dp

/** The most buttons at the end of a bar, that of the menu among them. */
private const val MAX_BUTTONS = 4

/** From this many buttons on, they give way to the whole title. */
private const val ROOMY_BUTTONS = 3

/** Between the first button and the title. Its glyph is smaller than its target, so this reads as 20 dp. */
private val LeadingGap = SimtSpacing.x4

/** Between the title and the buttons at the end. */
private val TitleGap = SimtSpacing.x4

/** Room to spare that one button more needs, see [actionsOnBar]. */
private val StabilityRoom = SimtSpacing.x8
