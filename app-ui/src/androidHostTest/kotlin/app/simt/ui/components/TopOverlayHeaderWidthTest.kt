package app.simt.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsNodeInteractionCollection
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.isDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The header at several widths: how many tools stay on the bar, and where. */
@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w900dp-h800dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class TopOverlayHeaderWidthTest {
    @get:Rule
    val compose = createComposeRule()

    private var width by mutableStateOf(360.dp)
    private var title by mutableStateOf("Map")
    private var subtitle by mutableStateOf<String?>("Online Maps")
    private var toolCount by mutableStateOf(TOOLS)
    private var direction by mutableStateOf(LayoutDirection.Ltr)
    private var fontScale by mutableStateOf(1f)

    @Test
    fun buttonsAndTitleNeverOverlapAtAnyWidthDirectionOrFontSize() {
        show()
        for (words in listOf("Map", "A rather long title for a narrow bar")) {
            for (scale in listOf(1f, 2f)) {
                for (layout in LayoutDirection.entries) {
                    var fewest = 0
                    for (barWidth in WIDTHS) {
                        title = words
                        fontScale = scale
                        direction = layout
                        // Every width decides afresh: another number of tools forgets the one shown before.
                        toolCount = 0
                        width = barWidth
                        compose.waitForIdle()
                        toolCount = TOOLS
                        val case = "$words scale=$scale $layout $barWidth"
                        val tools = assertBarIsSound(case)
                        assertTrue("$case shows $tools after $fewest", tools >= fewest)
                        fewest = tools
                    }
                }
            }
        }
    }

    @Test
    fun theIconStaysWhereItFitsBesideTheWholeTitleInLessThanItsRoom() {
        width = PHONE_WIDTHS.first()
        show()
        for (scale in listOf(1f, 2f)) {
            for (layout in LayoutDirection.entries) {
                fontScale = scale
                direction = layout
                for (barWidth in PHONE_WIDTHS) {
                    width = barWidth
                    val case = "scale=$scale $layout $barWidth"
                    val tools = assertBarIsSound(case)
                    if (scale == 1f) {
                        assertEquals(case, 3, tools)
                        compose.onNodeWithTag("icon", useUnmergedTree = true).assertIsDisplayed()
                        assertTrue("$case: not the narrow case", titleWidth() < 144.dp)
                    }
                }
            }
        }
    }

    @Test
    fun aLongTitleLosesTheIconInTheRoomWhereAShortOneKeepsIt() {
        width = 300.dp
        show()
        val tools = assertBarIsSound("short")
        compose.onNodeWithTag("icon", useUnmergedTree = true).assertIsDisplayed()
        assertTrue("not the narrow case", titleWidth() < 144.dp)
        title = "A rather long title for a narrow bar"
        assertEquals(tools, assertBarIsSound("long"))
        compose.onNodeWithTag("icon", useUnmergedTree = true).assertIsNotDisplayed()
    }

    @Test
    fun theMenuAloneAtASmallWidthAndThreeToolsInAWideSheet() {
        show(maxWidth = Dp.Infinity)
        width = 200.dp
        assertEquals(0, assertBarIsSound("200"))
        width = 700.dp
        assertEquals(3, assertBarIsSound("700"))
        title = "A rather long title for a narrow bar"
        fontScale = 2f
        assertTrue(assertBarIsSound("700, large and long") < 3)
        fontScale = 1f
        assertEquals(3, assertBarIsSound("700, long"))
    }

    @Test
    fun theHiddenToolsAreInTheMenuInTheirOrder() {
        show()
        for (barWidth in listOf(200.dp, 360.dp, 480.dp)) {
            width = barWidth
            compose.waitForIdle()
            val onBar = toolsOnTheBar()
            compose.onNodeWithContentDescription(MENU).performClick()
            val tops = (onBar until TOOLS).map { compose.onNodeWithText("Tool $it").fetchSemanticsNode().boundsInRoot.top }
            assertEquals("$barWidth", tops.sorted(), tops)
            repeat(onBar) { compose.onAllNodesWithText("Tool $it").assertCountIsZero() }
            compose.onNodeWithText("Tool ${TOOLS - 1}").performClick()
        }
    }

    @Test
    fun aSubtitleThatChangesByALittleKeepsTheCount() {
        subtitle = "1234 m away"
        show()
        val tools = assertBarIsSound("start")
        for (text in listOf("1235 m away", "987 m away", "10234 m away", "1234 m away")) {
            subtitle = text
            assertEquals(text, tools, assertBarIsSound(text))
        }
    }

    @Test
    fun aSubtitleThatGrowsALotTakesAButtonsRoom() {
        width = 480.dp
        show()
        assertEquals(3, assertBarIsSound("short"))
        subtitle = "A subtitle much longer than the one before it"
        assertTrue(assertBarIsSound("long") < 3)
    }

    @Test
    fun aToolComesBackOnlyWithRoomToSpare() {
        show()
        width = 480.dp
        assertEquals(3, assertBarIsSound("480"))
        var narrow = 480
        while (assertBarIsSound("$narrow") == 3) width = (--narrow).dp
        width = (narrow + 8).dp
        assertEquals("less than 8 dp to spare is not enough", 2, assertBarIsSound("$narrow + 8"))
        width = (narrow + 24).dp
        assertEquals(3, assertBarIsSound("$narrow + 24"))
    }

    @Test
    fun anOpenMenuGoesWhenEveryToolFitsOnTheBar() {
        toolCount = 3
        width = 240.dp
        show()
        compose.onNodeWithContentDescription(MENU).performClick()
        compose.onNodeWithText("Tool 2").assertExists()
        width = 480.dp
        compose.waitForIdle()
        compose.onNodeWithText("Tool 2").assertDoesNotExist()
        compose.onNodeWithContentDescription(MENU).assertDoesNotExist()
        compose.onNodeWithContentDescription("Tool 2").assertExists()
    }

    @Test
    fun aBarWithoutAnyWidthDoesNotCrash() {
        width = 0.dp
        show()
        assertEquals(0, toolsOnTheBar())
        width = 360.dp
        assertBarIsSound("360")
    }

    @Test
    fun theTitleAndItsTextsStartAfterTheFirstButtonWithAnyNumberOfTools() {
        width = 480.dp
        show()
        for (layout in LayoutDirection.entries) {
            for (scale in listOf(1f, 2f)) {
                for (words in listOf("Map", "A rather long title for a narrow bar")) {
                    for (count in listOf(0, 1, 4, 5)) {
                        direction = layout
                        fontScale = scale
                        title = words
                        toolCount = count
                        val case = "$words scale=$scale $layout tools=$count"
                        assertBarIsSound(case)
                        assertTextsStartTogether(case)
                    }
                }
            }
        }
    }

    @Test
    fun fourToolsAreAllOnAWideBarAndGiveWayToTheMenuOnANarrowOne() {
        toolCount = 4
        width = 411.dp
        show()
        for (layout in LayoutDirection.entries) {
            direction = layout
            width = 411.dp
            assertEquals("$layout wide", 4, assertBarIsSound("$layout wide"))
            compose.onNodeWithContentDescription(MENU).assertDoesNotExist()
            width = 300.dp
            assertEquals("$layout narrow", 1, assertBarIsSound("$layout narrow"))
        }
    }

    @Test
    fun fourToolsFitOnAPhoneAlsoAfterALongerSubtitle() {
        toolCount = 4
        width = PHONE_411
        show()
        assertEquals(4, assertBarIsSound("start"))
        subtitle = "A subtitle much longer than the one before it"
        assertTrue(assertBarIsSound("longer") < 4)
        subtitle = "Online Maps"
        assertEquals(4, assertBarIsSound("back"))
        compose.onNodeWithContentDescription(MENU).assertDoesNotExist()
    }

    @Test
    fun parentsMayAskForItsIntrinsicSizes() {
        compose.setContent {
            MaterialTheme {
                Box(Modifier.width(IntrinsicSize.Max).height(IntrinsicSize.Min).testTag("parent")) { Header(maxWidth = 480.dp) }
            }
        }
        assertEquals(3, assertBarIsSound("intrinsic"))
        val header = compose.onNodeWithTag("bar").fetchSemanticsNode().boundsInRoot
        assertEquals(header.height, compose.onNodeWithTag("parent").fetchSemanticsNode().boundsInRoot.height, 1f)
    }

    private fun show(maxWidth: Dp = TopOverlayHeaderDefaults.MaxWidth) {
        compose.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(
                LocalLayoutDirection provides direction,
                LocalDensity provides Density(density.density, fontScale),
            ) {
                MaterialTheme { Box(Modifier.requiredWidth(width)) { Header(maxWidth) } }
            }
        }
    }

    @Composable
    private fun Header(maxWidth: Dp) {
        TopOverlayHeader(
            title = title,
            onClose = {},
            modifier = Modifier.testTag("bar"),
            applyTopInsets = false,
            subtitle = subtitle,
            icon = { Icon(SimtIcons.Info, null, Modifier.testTag("icon")) },
            tools = List(toolCount) { TopOverlayToolToggle(false, SimtIcons.Star, onClick = {}, contentDescription = "Tool $it") },
            titleModifier = Modifier.testTag("title"),
            outerPadding = PaddingValues(0.dp),
            maxWidth = maxWidth,
        )
    }

    /** Title and subtitle begin at the same edge, the one nearer to the first button. */
    private fun assertTextsStartTogether(case: String) {
        val (first, second) = listOfNotNull(title, subtitle).map { compose.onNodeWithText(it, useUnmergedTree = true).fetchSemanticsNode().boundsInRoot }
        if (direction == LayoutDirection.Ltr) {
            assertEquals(case, first.left, second.left, ROUNDING)
        } else {
            assertEquals(case, first.right, second.right, ROUNDING)
        }
    }

    private fun titleWidth(): Dp =
        with(compose.density) {
            compose
                .onNodeWithTag("title")
                .fetchSemanticsNode()
                .boundsInRoot.width
                .toDp()
        }

    private fun toolsOnTheBar(): Int {
        compose.waitForIdle()
        return (0 until toolCount).count { compose.onAllNodesWithContentDescription("Tool $it").fetchSemanticsNodes().isNotEmpty() }
    }

    /** Checks the buttons and the title against each other, and returns the number of tools on the bar. */
    private fun assertBarIsSound(case: String): Int {
        val onBar = toolsOnTheBar()
        val names = List(onBar) { "Tool $it" } + if (onBar < toolCount) listOf(MENU) else emptyList()
        assertTrue("$case: ${names.size} buttons", names.size <= 4)
        compose.onAllNodesWithContentDescription(MENU).fetchSemanticsNodes().let { assertEquals("$case: menu", if (onBar < toolCount) 1 else 0, it.size) }
        val close = bounds("Close")
        val title = compose.onNodeWithTag("title").fetchSemanticsNode().boundsInRoot
        val buttons = names.map(::bounds)
        val leading = with(compose.density) { 4.dp.toPx() }
        assertEquals("$case: title does not start after close", leading, gapBetween(close, title), ROUNDING)
        val all = listOf(close, title) + buttons
        val inOrder = if (direction == LayoutDirection.Ltr) all else all.reversed()
        inOrder.zipWithNext().forEach { (before, after) -> assertTrue("$case: $before overlaps $after", before.right <= after.left + ROUNDING) }
        if (buttons.size >= 3) {
            assertTrue("$case: title too close to tools", gapBetween(title, buttons.first()) >= leading - ROUNDING)
            compose.onNodeWithTag("icon", useUnmergedTree = true).assertIsDisplayed()
        }
        assertIconIsClear(case, title, listOf(close) + buttons)
        return onBar
    }

    /** A drawn icon is inside the title, clear of the buttons and of every text of the title. */
    private fun assertIconIsClear(
        case: String,
        title: Rect,
        buttons: List<Rect>,
    ) {
        val node = compose.onNodeWithTag("icon", useUnmergedTree = true)
        if (!node.isDisplayed()) return
        val icon = node.fetchSemanticsNode().boundsInRoot
        assertTrue("$case: $icon leaves $title", icon.left >= title.left - ROUNDING && icon.right <= title.right + ROUNDING)
        val texts = listOfNotNull(this.title, subtitle).map { compose.onNodeWithText(it, useUnmergedTree = true).fetchSemanticsNode().boundsInRoot }
        (buttons + texts).forEach { assertTrue("$case: $icon overlaps $it", !icon.overlaps(it.deflate(ROUNDING))) }
    }

    private fun gapBetween(
        first: Rect,
        second: Rect,
    ) = if (direction == LayoutDirection.Ltr) second.left - first.right else first.left - second.right

    private fun bounds(description: String) = compose.onNodeWithContentDescription(description).fetchSemanticsNode().boundsInRoot

    private fun SemanticsNodeInteractionCollection.assertCountIsZero() = assertEquals(0, fetchSemanticsNodes().size)

    private companion object {
        const val TOOLS = 5
        const val MENU = "More tools"
        const val ROUNDING = 0.5f

        /** The bar on a screen 411 dp wide, between the paddings of its screen. */
        val PHONE_411 = 379.dp

        /** A bar on a phone of about 411 dp, between the paddings of its screen. */
        val PHONE_WIDTHS = listOf(371.dp, 375.dp, 379.dp)
        val WIDTHS = listOf(200.dp, 280.dp, 360.dp, 411.dp, 480.dp, 700.dp)
    }
}
