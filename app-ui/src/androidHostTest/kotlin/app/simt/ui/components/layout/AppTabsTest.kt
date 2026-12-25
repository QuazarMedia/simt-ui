package app.simt.ui.components.layout

import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "en-w411dp-h800dp-port")
class AppTabsTest {
    @get:Rule
    val compose = createComposeRule()

    private val chosen = mutableListOf<Int>()

    private fun show(vararg tabs: AppTabItem) {
        compose.setContent { AppTabs(selectedTabIndex = 0, onTabSelected = chosen::add, tabs = tabs.toList()) }
        compose.waitForIdle()
    }

    @Test
    fun `a badge shows a count up to 99, and none for nothing`() {
        show(AppTabItem("Full", badgeCount = 128), AppTabItem("Some", badgeCount = 99), AppTabItem("Empty", badgeCount = 0))

        compose.onNodeWithText("99+", useUnmergedTree = true).assertIsDisplayed()
        compose.onNodeWithText("99", useUnmergedTree = true).assertIsDisplayed()
        compose.onNodeWithText("0", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test
    fun `a screen reader hears what the badge counts`() {
        show(AppTabItem("Linked", badgeCount = 3, badgeContentDescription = "3 targets"), AppTabItem("Other"))

        compose.onNodeWithContentDescription("3 targets").assertTextEquals("Linked")
    }

    @Test
    fun `a long press tells more and a tap selects`() {
        show(AppTabItem("Mine"), AppTabItem("Linked", tooltipDetail = "3 targets"))

        compose.onNodeWithText("Linked").performTouchInput { longClick() }
        compose.waitForIdle()
        compose.onNodeWithText("Linked · 3 targets").assertIsDisplayed()
        assertEquals(emptyList<Int>(), chosen)

        compose.onNodeWithText("Mine").performClick()
        assertEquals(listOf(0), chosen)
    }
}
