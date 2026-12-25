package app.simt.ui.components.layout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Badge
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.PrimaryTabRow
import androidx.compose.material3.Tab
import androidx.compose.material3.TabRowDefaults.tabIndicatorOffset
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.rememberTooltipState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.dp
import app.simt.ui.theme.SimtSpacing

/** The largest count a badge shows as it is. */
private const val MAX_TAB_BADGE_COUNT = 99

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
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun AppTabs(
    selectedTabIndex: Int,
    onTabSelected: (Int) -> Unit,
    tabs: List<AppTabItem>,
    modifier: Modifier = Modifier,
) {
    val containerShape =
        RoundedCornerShape(
            topStart = 12.dp,
            topEnd = 12.dp,
            bottomStart = 0.dp,
            bottomEnd = 0.dp,
        )
    PrimaryTabRow(
        selectedTabIndex = selectedTabIndex,
        modifier =
            modifier
                .fillMaxWidth()
                .clip(containerShape),
        containerColor = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.3f),
        contentColor = MaterialTheme.colorScheme.onSurface,
        indicator = {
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
        },
        divider = {},
    ) {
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
                    modifier =
                        Modifier.background(
                            if (isSelected) {
                                MaterialTheme.colorScheme.primaryContainer.copy(alpha = 0.5f)
                            } else {
                                Color.Transparent
                            },
                        ),
                    selectedContentColor = MaterialTheme.colorScheme.onPrimaryContainer,
                    unselectedContentColor = MaterialTheme.colorScheme.onSurface.copy(alpha = 0.6f),
                ) {
                    AppTabLabel(tab)
                }
            }
        }
    }
}

@Composable
private fun AppTabLabel(tab: AppTabItem) {
    Row(
        modifier = Modifier.padding(vertical = SimtSpacing.x16),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        Text(
            text = tab.label,
            style = MaterialTheme.typography.titleMedium,
        )
        val count = tab.badgeCount ?: 0
        if (count > 0) {
            Spacer(modifier = Modifier.width(SimtSpacing.x8))
            AppTabBadge(count = count, contentDescription = tab.badgeContentDescription)
        }
    }
}

@Composable
private fun AppTabBadge(
    count: Int,
    contentDescription: String?,
) {
    val label = if (count > MAX_TAB_BADGE_COUNT) "$MAX_TAB_BADGE_COUNT+" else count.toString()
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
