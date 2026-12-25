package app.simt.ui.components.layout

import androidx.compose.foundation.pager.PagerState
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.material3.Text
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeLeft
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "en-w411dp-h800dp-port")
class AppTabPagesTest {
    @get:Rule
    val compose = createComposeRule()

    private val chosen = mutableListOf<Int>()
    private lateinit var state: PagerState

    private fun show() {
        compose.setContent {
            state = rememberPagerState { 3 }
            AppTabPages(
                state = state,
                tabs = listOf(AppTabItem("One"), AppTabItem("Two"), AppTabItem("Three")),
                onTabSelected = chosen::add,
                header = { Text("between") },
            ) { page -> Text("page $page") }
        }
        compose.waitForIdle()
    }

    private fun tab(index: Int) = compose.onAllNodes(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab))[index]

    @Test
    fun `a swipe over the page and a tap on a tab do the same`() {
        show()

        compose.onNodeWithText("page 0").performTouchInput { swipeLeft(startX = 400f, endX = 10f) }
        compose.waitForIdle()
        compose.onNodeWithText("page 1").assertIsDisplayed()
        tab(1).assertIsSelected()

        tab(0).performClick()
        compose.waitForIdle()
        compose.onNodeWithText("page 0").assertIsDisplayed()
        tab(0).assertIsSelected()
        assertEquals(listOf(0, 1, 0), chosen)
    }

    @Test
    fun `a far tab is reached without stopping on the one in between`() {
        show()

        tab(2).performClick()
        compose.waitForIdle()

        compose.onNodeWithText("page 2").assertIsDisplayed()
        assertEquals(listOf(0, 2), chosen)
    }

    @Test
    fun `what stands between the tabs and the pages does not move with them`() {
        show()
        val before = compose.onNodeWithText("between").fetchSemanticsNode().boundsInRoot

        tab(1).performClick()
        compose.waitForIdle()

        assertEquals(before, compose.onNodeWithText("between").fetchSemanticsNode().boundsInRoot)
    }
}
