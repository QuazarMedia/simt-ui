package app.simt.ui.components.layout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Badge
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.PrimaryScrollableTabRow
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.TabIndicatorScope
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.rememberTooltipState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.simt.ui.theme.SimtSpacing

/** The largest count a badge shows as it is. */
private const val MAX_TAB_BADGE_COUNT = 99

/** The least width of a Material badge that holds a text. */
private val BADGE_SIZE = 16.dp

/**
 * One tab of [AppTabs] and [AppTabPages].
 *
 * @param badgeCount a count in a small badge after the label. Null, 0 and less show no badge; more
 *   than 99 shows as "99+".
 * @param badgeContentDescription what a screen reader says for the badge, such as "3 targets".
 *   Without it the count itself is read.
 * @param tooltipDetail added to the label in the tooltip of a long press, such as "Linked · 3
 *   targets". It does not depend on [badgeCount], so it can tell the exact count of a capped badge,
 *   or of a tab without one.
 */
@Immutable
public data class AppTabItem(
    val label: String,
    val badgeCount: Int? = null,
    val badgeContentDescription: String? = null,
    val tooltipDetail: String? = null,
)

/**
 * A row of tabs over the full width, with a line under the selected one that glides to the next.
 * For tabs with pages use [AppTabPages], which adds the swipe. A long press shows the label in full.
 *
 * With large text a label never breaks inside a word. It wraps between words; where its longest word
 * is wider than the tab, the labels of all tabs get smaller, but never smaller than at text size 1;
 * and where that is not enough either, the row scrolls.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun AppTabs(
    selectedTabIndex: Int,
    onTabSelected: (Int) -> Unit,
    tabs: List<AppTabItem>,
    modifier: Modifier = Modifier,
) {
    val fontScale = LocalDensity.current.fontScale
    if (fontScale <= 1f) {
        TabRow(selectedTabIndex, onTabSelected, tabs, modifier)
        return
    }
    BoxWithConstraints(modifier.fillMaxWidth()) {
        val fitted = rememberFittedLabel(tabs, constraints.maxWidth / tabs.size.coerceAtLeast(1))
        TabRow(
            selectedTabIndex = selectedTabIndex,
            onTabSelected = onTabSelected,
            tabs = tabs,
            labelStyle = fitted.style,
            scrolls = fitted.scrolls,
            isLarge = true,
        )
    }
}

/** How the labels of a row are set, and whether the row has to scroll for them. */
private class FittedLabel(
    val style: TextStyle,
    val scrolls: Boolean,
)

/**
 * The largest size, down to the one of text size 1, at which the longest word of every label fits its
 * tab of [tabWidth] pixels beside its badge. Each size is measured, since neither the letter spacing
 * nor the scaling of large text follows the size in a straight line.
 */
@Composable
private fun rememberFittedLabel(
    tabs: List<AppTabItem>,
    tabWidth: Int,
): FittedLabel {
    val measurer = rememberTextMeasurer()
    val density = LocalDensity.current
    val label = MaterialTheme.typography.titleMedium
    val badge = MaterialTheme.typography.labelSmall
    return remember(tabs, tabWidth, density, label, badge) {
        fun width(
            text: String,
            style: TextStyle,
        ) = measurer.measure(text, style, softWrap = false, maxLines = 1).size.width

        with(density) {
            // For every tab, the room for its label.
            val rooms =
                tabs.map { tab ->
                    val room = tabWidth - 2 * SimtSpacing.x4.roundToPx()
                    val count = tab.badgeCount ?: 0
                    if (count > 0) {
                        room - SimtSpacing.x8.roundToPx() - maxOf(BADGE_SIZE.roundToPx(), width(badgeText(count), badge) + SimtSpacing.x8.roundToPx())
                    } else {
                        room
                    }
                }

            fun fits(style: TextStyle) =
                tabs.indices.all { index ->
                    // A pixel to spare: a word that fills its room to the edge may still be broken.
                    tabs[index].label.split(' ').all { width(it, style) < rooms[index] }
                }

            val full = label.fontSize.toPx()
            // The pixels the label has at text size 1.
            val smallest = label.fontSize.value.dp.toPx()

            fun sized(pixels: Float): TextStyle {
                val share = pixels / full
                return label.copy(
                    fontSize = pixels.toSp(),
                    lineHeight = (label.lineHeight.toPx() * share).toSp(),
                    letterSpacing = (label.letterSpacing.toPx() * share).toSp(),
                )
            }

            val step = 0.5.dp.toPx()
            val fitting =
                generateSequence(full) { it - step }
                    .takeWhile { it > smallest }
                    .map { if (it == full) label else sized(it) }
                    .firstOrNull(::fits)
            val least = sized(smallest)
            when {
                fitting != null -> FittedLabel(fitting, scrolls = false)
                else -> FittedLabel(least, scrolls = !fits(least))
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TabRow(
    selectedTabIndex: Int,
    onTabSelected: (Int) -> Unit,
    tabs: List<AppTabItem>,
    modifier: Modifier = Modifier,
    labelStyle: TextStyle = MaterialTheme.typography.titleMedium,
    scrolls: Boolean = false,
    isLarge: Boolean = false,
) {
    val containerShape =
        RoundedCornerShape(
            topStart = 12.dp,
            topEnd = 12.dp,
            bottomStart = 0.dp,
            bottomEnd = 0.dp,
        )
    val rowModifier = modifier.fillMaxWidth().clip(containerShape)
    val containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f)
    val contentColor = MaterialTheme.colorScheme.onSurface
    val indicator: @Composable TabIndicatorScope.() -> Unit = {
        // As wide as the tab, where the indicator of Material is a short pill.
        Box(
            modifier =
                Modifier
                    .tabIndicatorOffset(selectedTabIndex)
                    .height(3.dp)
                    .background(
                        color = MaterialTheme.colorScheme.primary,
                        shape =
                            RoundedCornerShape(
                                topStart = 0.dp,
                                topEnd = 0.dp,
                                bottomStart = 4.dp,
                                bottomEnd = 4.dp,
                            ),
                    ),
        )
    }
    val row: @Composable () -> Unit = {
        tabs.forEachIndexed { index, tab ->
            val isSelected = selectedTabIndex == index
            // It sees the press first and lets it through, so a tap still selects the tab.
            TooltipBox(
                positionProvider =
                    TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Below, 2.dp),
                tooltip = { PlainTooltip { Text(listOfNotNull(tab.label, tab.tooltipDetail).joinToString(" · ")) } },
                state = rememberTooltipState(),
            ) {
                Tab(
                    selected = isSelected,
                    onClick = { onTabSelected(index) },
                    // Labels of one and of two lines: every tab is shaded over the height of the row.
                    modifier =
                        (if (isLarge) Modifier.fillMaxHeight() else Modifier).background(
                            if (isSelected) {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f)
                            } else {
                                Color.Transparent
                            },
                        ),
                    selectedContentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    unselectedContentColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
                ) {
                    AppTabLabel(tab, labelStyle, isLarge, scrolls)
                }
            }
        }
    }
    if (scrolls) {
        PrimaryScrollableTabRow(
            selectedTabIndex = selectedTabIndex,
            modifier = rowModifier,
            containerColor = containerColor,
            contentColor = contentColor,
            edgePadding = 0.dp,
            indicator = indicator,
            divider = {},
            tabs = row,
        )
    } else {
        PrimaryTabRow(
            selectedTabIndex = selectedTabIndex,
            modifier = rowModifier,
            containerColor = containerColor,
            contentColor = contentColor,
            indicator = indicator,
            divider = {},
            tabs = row,
        )
    }
}

@Composable
private fun AppTabLabel(
    tab: AppTabItem,
    style: TextStyle,
    isLarge: Boolean,
    scrolls: Boolean,
) {
    val beside =
        when {
            !isLarge -> 0.dp
            scrolls -> SimtSpacing.x12
            else -> SimtSpacing.x4
        }
    Row(
        modifier = Modifier.padding(horizontal = beside, vertical = SimtSpacing.x16),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = tab.label,
            style = style,
            textAlign = if (isLarge) TextAlign.Center else null,
            // With large text the badge gets its room first, and the label wraps in the rest.
            modifier = if (isLarge && !scrolls) Modifier.weight(1f, fill = false) else Modifier,
        )
        val count = tab.badgeCount ?: 0
        if (count > 0) {
            Spacer(modifier = Modifier.width(SimtSpacing.x8))
            AppTabBadge(count = count, contentDescription = tab.badgeContentDescription)
        }
    }
}

private fun badgeText(count: Int): String = if (count > MAX_TAB_BADGE_COUNT) "$MAX_TAB_BADGE_COUNT+" else count.toString()

@Composable
private fun AppTabBadge(
    count: Int,
    contentDescription: String?,
) {
    val label = badgeText(count)
    Badge(
        containerColor = MaterialTheme.colorScheme.primary,
        contentColor = MaterialTheme.colorScheme.onPrimary,
        modifier =
            if (contentDescription != null) {
                Modifier.clearAndSetSemantics { this.contentDescription = contentDescription }
            } else {
                Modifier
            },
    ) {
        Text(text = label)
    }
}
