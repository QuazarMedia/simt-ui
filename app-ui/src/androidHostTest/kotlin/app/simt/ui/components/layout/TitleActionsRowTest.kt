package app.simt.ui.components.layout

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasAnyAncestor
import androidx.compose.ui.test.hasTestTag
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.buttons.favoriteAction
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** The title row at several widths: how many actions show as buttons, and where. */
@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w900dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class TitleActionsRowTest {
    @get:Rule
    val compose = createComposeRule()

    private var width by mutableStateOf(360.dp)
    private var title by mutableStateOf(SHORT)
    private var count by mutableStateOf(4)
    private var direction by mutableStateOf(LayoutDirection.Ltr)
    private var fontScale by mutableStateOf(1f)
    private val ran = mutableListOf<Int>()

    @Test
    fun upToThreeActionsShowAndTheRestAreInTheMenu() {
        show()
        // Buttons shown for each number of actions on a wide row.
        for ((actions, shown) in mapOf(1 to 1, 2 to 2, 3 to 3, 4 to 3, 7 to 3)) {
            count = actions
            val case = "$actions actions"
            assertEquals(case, shown, buttonsShown())
            assertEquals(case, actions > shown, exists(MORE))
        }
    }

    @Test
    fun noActionsLeaveTheTitleAlone() {
        count = 0
        show()
        assertEquals(0, buttonsShown())
        assertFalse(exists(MORE))
        compose.onNodeWithText(SHORT).assertExists()
    }

    @Test
    fun aNarrowerRowShowsFewerButtons() {
        show()
        var fewest = 0
        for (rowWidth in listOf(80, 200, 260, 320, 900)) {
            width = rowWidth.dp
            val shown = buttonsShown()
            assertTrue("$rowWidth shows $shown after $fewest", shown >= fewest)
            fewest = shown
            assertRowIsSound("$rowWidth")
        }
        assertEquals(3, fewest)
    }

    @Test
    fun aLongerTitleLeavesLessRoomForButtons() {
        show()
        assertEquals(3, buttonsShown())
        title = MIDDLE
        val middle = buttonsShown()
        assertTrue("middle title shows $middle", middle in 0..2)
        assertEquals(1, titleLayout().lineCount)
        title = LONG
        assertEquals(0, buttonsShown())
        assertTrue(exists(MORE))
    }

    @Test
    fun aLongTitleWrapsUncutBesideTheMenuAlone() {
        title = LONG
        show()
        for (scale in listOf(1f, 2f)) {
            for (layout in LayoutDirection.entries) {
                fontScale = scale
                direction = layout
                val case = "scale=$scale $layout"
                assertEquals(case, 0, buttonsShown())
                assertTrue(case, titleLayout().lineCount > 1)
                assertFalse(case, titleLayout().hasVisualOverflow)
                assertRowIsSound(case)
            }
        }
    }

    @Test
    fun aSingleActionIsAlwaysAButton() {
        count = 1
        title = LONG
        width = 200.dp
        show()
        assertEquals(1, buttonsShown())
        assertFalse(exists(MORE))
        assertRowIsSound("single")
    }

    @Test
    fun theButtonsAndTheMenuKeepTheOrderAndRepeatNothing() {
        count = 7
        show()
        val lefts = (0 until 3).map { bounds("Action $it").left } + bounds(MORE).left
        assertEquals(lefts.sorted(), lefts)
        compose.onNodeWithContentDescription("Action 0").performClick()
        compose.onNodeWithContentDescription(MORE).performClick()
        repeat(3) { compose.onNodeWithText("Action $it").assertDoesNotExist() }
        val tops = (3 until 7).map { compose.onNodeWithText("Action $it").fetchSemanticsNode().boundsInRoot.top }
        assertEquals(tops.sorted(), tops)
        compose.onNodeWithText("Action 6").performClick()
        assertEquals(listOf(0, 6), ran)
    }

    @Test
    fun aRightToLeftRowIsMirrored() {
        direction = LayoutDirection.Rtl
        show()
        val lefts = listOf(bounds(MORE).left, bounds("Action 2").left, bounds("Action 0").left, titleBounds().left)
        assertEquals(lefts.sorted(), lefts)
    }

    @Test
    fun parentsMayAskForItsIntrinsicSizes() {
        compose.setContent {
            MaterialTheme {
                Box(Modifier.width(IntrinsicSize.Max).height(IntrinsicSize.Min).testTag("parent")) { TitleRow(Modifier.testTag("row")) }
            }
        }
        assertEquals(3, buttonsShown())
        val row = compose.onNodeWithTag("row").fetchSemanticsNode().boundsInRoot
        assertEquals(row, compose.onNodeWithTag("parent").fetchSemanticsNode().boundsInRoot)
        assertEquals(48f, row.height, ROUNDING)
    }

    @Test
    fun theLeastIntrinsicWidthLeavesTheTitleItsLongestWord() {
        title = LONG
        compose.setContent {
            MaterialTheme { Box(Modifier.width(IntrinsicSize.Min)) { TitleRow() } }
        }
        assertEquals(0, buttonsShown())
        assertFalse(titleLayout().hasVisualOverflow)
        assertTrue(titleBounds().width > 48f)
    }

    @Test
    fun aWeightedRowAsTitleIsMeasuredByItsWords() {
        compose.setContent {
            MaterialTheme {
                Box(Modifier.requiredWidth(width)) {
                    TitleActionsRow(
                        title = {
                            Row {
                                Box(Modifier.size(40.dp))
                                Text(title, Modifier.weight(1f, fill = false))
                            }
                        },
                        actions = actions(),
                        moreContentDescription = MORE,
                    )
                }
            }
        }
        assertEquals(3, buttonsShown())
        width = 240.dp
        assertTrue(buttonsShown() < 3)
    }

    @Test
    fun aDisabledActionIsOffAsButtonAndInTheMenu() {
        compose.setContent {
            MaterialTheme {
                TitleActionsRow(
                    title = { Text(SHORT) },
                    actions = List(5) { RowAction("Action $it", SimtIcons.Star, enabled = false) {} },
                    moreContentDescription = MORE,
                )
            }
        }
        compose.onNodeWithContentDescription("Action 0").assertIsNotEnabled()
        compose.onNodeWithContentDescription(MORE).performClick()
        compose.onNodeWithText("Action 4").assertIsNotEnabled()
    }

    @Test
    fun theTintAndModifierOfAnActionApplyAsButtonAndInTheMenu() {
        compose.setContent {
            MaterialTheme {
                TitleActionsRow(
                    title = { Text(SHORT) },
                    actions = List(5) { RowAction("Action $it", SimtIcons.Selected.Star, iconTint = TINT, modifier = Modifier.testTag("tag$it")) {} },
                    moreContentDescription = MORE,
                    actionsModifier = Modifier.testTag("group"),
                    moreModifier = Modifier.testTag("more"),
                )
            }
        }
        compose.onNodeWithTag("tag0").assert(hasAnyAncestor(hasTestTag("group"))).assertHasColor(TINT)
        compose.onNodeWithTag("more").assert(hasAnyAncestor(hasTestTag("group")))
        compose.onNodeWithContentDescription(MORE).performClick()
        compose.onNodeWithTag("tag4").assertHasColor(TINT)
    }

    @Test
    fun aSelectedActionDrawsALargerIconInTheSameButton() {
        var isSelected by mutableStateOf(false)
        compose.setContent {
            MaterialTheme {
                TitleActionsRow(
                    title = { Text(SHORT) },
                    actions = listOf(RowAction(STAR, SimtIcons.Star, isSelected = isSelected) {}),
                    moreContentDescription = MORE,
                )
            }
        }
        val button = bounds(STAR)
        assertEquals(24f, iconWidth(STAR), ROUNDING)
        isSelected = true
        assertEquals(26.4f, iconWidth(STAR), ROUNDING)
        assertEquals(button, bounds(STAR))
    }

    @Test
    fun theFavoriteActionSaysAndTogglesItsState() {
        var isFavorite by mutableStateOf(false)
        compose.setContent {
            MaterialTheme {
                TitleActionsRow(
                    title = { Text(SHORT) },
                    actions = listOf(favoriteAction(isFavorite) { isFavorite = it }),
                    moreContentDescription = MORE,
                )
            }
        }
        assertEquals(24f, iconWidth("Add to favorites"), ROUNDING)
        compose.onNodeWithContentDescription("Add to favorites").performClick()
        assertEquals(26.4f, iconWidth("Remove from favorites"), ROUNDING)
        compose.onNodeWithContentDescription("Remove from favorites").assertHasColor(Color(0xFFFFD700))
    }

    private fun show() {
        compose.setContent {
            val density = LocalDensity.current
            CompositionLocalProvider(
                LocalLayoutDirection provides direction,
                LocalDensity provides Density(density.density, fontScale),
            ) {
                MaterialTheme { Box(Modifier.requiredWidth(width)) { TitleRow() } }
            }
        }
    }

    private fun actions() = List(count) { RowAction("Action $it", SimtIcons.Star) { ran.add(it) } }

    @Composable
    private fun TitleRow(modifier: Modifier = Modifier) {
        TitleActionsRow(title = { Text(title) }, actions = actions(), moreContentDescription = MORE, modifier = modifier)
    }

    private fun exists(description: String): Boolean = compose.onAllNodesWithContentDescription(description).fetchSemanticsNodes().isNotEmpty()

    private fun buttonsShown(): Int {
        compose.waitForIdle()
        return (0 until count).count { exists("Action $it") }
    }

    private fun bounds(description: String): Rect = compose.onNodeWithContentDescription(description).fetchSemanticsNode().boundsInRoot

    private fun iconWidth(description: String): Float =
        compose
            .onNodeWithContentDescription(description, useUnmergedTree = true)
            .fetchSemanticsNode()
            .boundsInRoot.width

    private fun titleBounds(): Rect = compose.onNodeWithText(title).fetchSemanticsNode().boundsInRoot

    private fun titleLayout(): TextLayoutResult {
        val results = mutableListOf<TextLayoutResult>()
        compose.onNodeWithText(title).performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(results) }
        return results.single()
    }

    /** Title and buttons are in their order, apart, and centred on one another. */
    private fun assertRowIsSound(case: String) {
        val names = (0 until count).map { "Action $it" }.filter(::exists) + if (exists(MORE)) listOf(MORE) else emptyList()
        assertTrue("$case: ${names.size} buttons", names.size <= 4)
        val all = listOf(titleBounds()) + names.map(::bounds)
        val inOrder = if (direction == LayoutDirection.Ltr) all else all.reversed()
        inOrder.zipWithNext().forEach { (before, after) -> assertTrue("$case: $before overlaps $after", before.right <= after.left + ROUNDING) }
        // A row narrower than its button and words has nothing to centre.
        all.forEach { assertEquals("$case: $it off centre", all.first().center.y, it.center.y, 1f) }
    }

    private fun SemanticsNodeInteraction.assertHasColor(color: Color) {
        val pixels = captureToImage().toPixelMap()
        val found = (0 until pixels.width).any { x -> (0 until pixels.height).any { y -> pixels[x, y] == color } }
        assertTrue("no pixel of $color", found)
    }

    private companion object {
        const val MORE = "More actions"
        const val STAR = "Star"
        const val ROUNDING = 0.5f
        const val SHORT = "Sirius"
        const val MIDDLE = "Alpha Canis Majoris A"
        const val LONG = "International Space Station and its many visiting cargo vehicles of the year"
        val TINT = Color(0xFF00FF00)
    }
}
