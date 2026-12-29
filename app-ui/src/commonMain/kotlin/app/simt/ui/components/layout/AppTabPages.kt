package app.simt.ui.components.layout

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.pager.HorizontalPager
import androidx.compose.foundation.pager.PagerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import app.simt.ui.theme.SimtSpacing
import kotlinx.coroutines.flow.distinctUntilChanged
import kotlinx.coroutines.launch
import kotlin.math.abs

/**
 * [AppTabs] over the page of each tab. A tap on a tab and a swipe over the page do the same.
 *
 * Everything follows the page the pager is heading for ([PagerState.targetPage]): the current one
 * flips through the pages in between and would pull the indicator back on its way.
 *
 * It fills the height it is given, so its parent must not scroll; a page that can be longer scrolls
 * by itself. In a `SettingsBottomSheet` or a `SimtSheetSurface`, pass `isScrollable = false`.
 *
 * @param onTabSelected told of the first tab and of every one chosen after it.
 * @param beyondViewportPageCount how many neighbours are kept drawn, for pages slow to build.
 * @param header what stays between the tabs and the pages.
 */
@Composable
public fun AppTabPages(
    state: PagerState,
    tabs: List<AppTabItem>,
    modifier: Modifier = Modifier,
    onTabSelected: (Int) -> Unit = {},
    beyondViewportPageCount: Int = 0,
    header: @Composable ColumnScope.() -> Unit = {},
    page: @Composable (index: Int) -> Unit,
) {
    val scope = rememberCoroutineScope()
    val currentOnTabSelected by rememberUpdatedState(onTabSelected)
    LaunchedEffect(state) {
        snapshotFlow { state.targetPage }.distinctUntilChanged().collect { currentOnTabSelected(it) }
    }
    Column(modifier = modifier.fillMaxSize()) {
        AppTabs(
            selectedTabIndex = state.targetPage,
            onTabSelected = { index ->
                scope.launch {
                    // A far page is shown at once: sliding there would draw every page in between.
                    if (abs(index - state.currentPage) > 1) state.scrollToPage(index) else state.animateScrollToPage(index)
                }
            },
            tabs = tabs,
        )
        header()
        HorizontalPager(
            state = state,
            modifier = Modifier.weight(1f).fillMaxWidth(),
            pageSpacing = SimtSpacing.x16,
            beyondViewportPageCount = beyondViewportPageCount,
            verticalAlignment = Alignment.Top,
            key = { it },
        ) { index -> page(index) }
    }
}
