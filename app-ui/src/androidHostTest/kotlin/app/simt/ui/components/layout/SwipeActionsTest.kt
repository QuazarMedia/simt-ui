package app.simt.ui.components.layout

import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.Share
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.assertTouchWidthIsEqualTo
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipe
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Longer than the time in which the library plays the same haptic only once. */
private const val HAPTIC_PAUSE_MS = 50L

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
class SwipeActionsTest {
    @get:Rule
    val compose = createComposeRule()

    private val ran = mutableListOf<String>()
    private var opened = 0
    private lateinit var view: View
    private lateinit var state: SwipeActionsState
    private val list = LazyListState()

    private fun actions(row: Int) =
        listOf(
            RowAction("Share", Icons.Default.Share) { ran.add("share $row") },
            RowAction("Delete", Icons.Default.Delete, isDestructive = true) { ran.add("delete $row") },
        )

    private fun show(
        direction: LayoutDirection = LayoutDirection.Ltr,
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        fontScale: Float = 1f,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalLayoutDirection provides direction,
                LocalDensity provides Density(1f, fontScale),
                LocalCosmosTier provides tier,
                LocalUiMotionEnabled provides motion,
            ) {
                MaterialTheme {
                    view = LocalView.current
                    state = rememberSwipeActionsState()
                    LazyColumn(Modifier.height(300.dp).closesSwipeActions(state), list) {
                        items(20) { row ->
                            SwipeActions(actions(row), state, Modifier.testTag("swipe$row")) {
                                RecordRow(title = "Row $row", onClick = { opened++ })
                            }
                        }
                    }
                }
            }
        }
    }

    private fun swipe(
        row: Int,
        dx: Float,
        dy: Float = 0f,
    ) {
        compose.onNodeWithTag("swipe$row").performTouchInput {
            down(center)
            repeat(10) { moveBy(androidx.compose.ui.geometry.Offset(dx / 10, dy / 10), delayMillis = 40) }
            up()
        }
        compose.waitForIdle()
    }

    private fun left(row: Int): Dp = compose.onNodeWithText("Row $row", useUnmergedTree = true).getUnclippedBoundsInRoot().left

    /** The same haptic plays once in this time in the whole process, so an earlier test can take it. */
    @Before
    fun waitForHaptics() = Thread.sleep(HAPTIC_PAUSE_MS)

    @Test
    fun aSwipeFromTheEndOpensAndRunsNothing() {
        show()
        val rest = left(0)
        compose.onNodeWithText("Delete").assertDoesNotExist()
        swipe(0, -150f)
        assertEquals(rest - 144.dp, left(0))
        compose.onNodeWithText("Delete").assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        assertEquals(emptyList<String>(), ran)
        assertEquals(HapticFeedbackConstants.SEGMENT_TICK, shadowOf(view).lastHapticFeedbackPerformed())
    }

    @Test
    fun aFullSwipeStillRunsNothing() {
        show()
        swipe(0, -340f)
        assertEquals(emptyList<String>(), ran)
        assertEquals(0, opened)
    }

    @Test
    fun aShortSwipeSettlesClosed() {
        show()
        val rest = left(0)
        swipe(0, -50f)
        assertEquals(rest, left(0))
        compose.onNodeWithText("Delete").assertDoesNotExist()
        assertEquals(false, state.isOpen)
        assertEquals(-1, shadowOf(view).lastHapticFeedbackPerformed())
    }

    @Test
    fun aSwipeBackCloses() {
        show()
        val rest = left(0)
        swipe(0, -150f)
        swipe(0, 150f)
        assertEquals(rest, left(0))
    }

    @Test
    fun aSwipeFromTheStartIsNotTaken() {
        show()
        val rest = left(0)
        swipe(0, 200f)
        assertEquals(rest, left(0))
        assertEquals(false, state.isOpen)
    }

    @Test
    fun rightToLeftOpensTheOtherWay() {
        show(direction = LayoutDirection.Rtl)
        val rest = left(0)
        swipe(0, -150f)
        assertEquals(rest, left(0))
        swipe(0, 150f)
        assertEquals(rest + 144.dp, left(0))
        compose.onNodeWithText("Delete").performClick()
        compose.runOnIdle { assertEquals(listOf("delete 0"), ran) }
    }

    @Test
    fun aMostlyVerticalMoveScrollsTheList() {
        show()
        swipe(2, -90f, -120f)
        assertTrue(list.firstVisibleItemIndex > 0 || list.firstVisibleItemScrollOffset > 0)
        assertEquals(false, state.isOpen)
    }

    @Test
    fun aTappedActionRunsAndClosesTheRow() {
        show()
        swipe(0, -150f)
        compose.onNodeWithText("Share").performClick()
        compose.waitForIdle()
        assertEquals(listOf("share 0"), ran)
        compose.onNodeWithText("Delete").assertDoesNotExist()
    }

    @Test
    fun openingAnotherRowClosesTheFirst() {
        show()
        val rest = left(0)
        swipe(0, -150f)
        swipe(1, -150f)
        assertEquals(rest, left(0))
        assertEquals(rest - 144.dp, left(1))
    }

    @Test
    fun aTapOnTheOpenRowClosesItAndDoesNotPressIt() {
        show()
        val rest = left(0)
        swipe(0, -150f)
        compose.onNodeWithTag("swipe0").performTouchInput { click(androidx.compose.ui.geometry.Offset(40f, centerY)) }
        compose.waitForIdle()
        assertEquals(rest, left(0))
        assertEquals(0, opened)
    }

    @Test
    fun aTapOutsideClosesItAndDoesNothingElse() {
        show()
        val rest = left(0)
        swipe(0, -150f)
        compose.onNodeWithTag("swipe2").performTouchInput { click() }
        compose.waitForIdle()
        assertEquals(rest, left(0))
        assertEquals(0, opened)
        compose.onNodeWithTag("swipe2").performTouchInput { click() }
        compose.runOnIdle { assertEquals(1, opened) }
    }

    @Test
    fun aScrollOfTheListClosesIt() {
        show()
        swipe(0, -150f)
        swipe(3, 0f, -40f)
        assertEquals(false, state.isOpen)
        compose.onNodeWithText("Delete").assertDoesNotExist()
    }

    @Test
    fun theRowOffersTheSameActionsToScreenReaders() {
        show()
        val custom = compose.onNodeWithText("Row 0").fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf("Share", "Delete"), custom.map { it.label })
        compose.runOnIdle { custom.last().action() }
        assertEquals(listOf("delete 0"), ran)
    }

    private fun framesToOpen(
        tier: CosmosTier,
        motion: Boolean,
    ): List<Dp> {
        show(tier = tier, motion = motion)
        compose.mainClock.autoAdvance = false
        compose.onNodeWithTag("swipe0").performTouchInput {
            down(center)
            repeat(10) { moveBy(androidx.compose.ui.geometry.Offset(-10f, 0f), delayMillis = 40) }
        }
        compose.mainClock.advanceTimeByFrame()
        compose.onNodeWithTag("swipe0").performTouchInput { up() }
        return List(3) {
            compose.mainClock.advanceTimeByFrame()
            left(0)
        }
    }

    @Test
    fun fullMotionSettlesOverSeveralFrames() {
        val values = framesToOpen(CosmosTier.FULL, motion = true)
        assertTrue("$values", values.first() != values.last())
    }

    @Test
    fun reducedTierOpensAtOnce() {
        val values = framesToOpen(CosmosTier.REDUCED, motion = true)
        assertEquals("$values", 1, values.distinct().size)
    }

    @Test
    fun staticTierOpensAtOnce() {
        val values = framesToOpen(CosmosTier.STATIC, motion = true)
        assertEquals("$values", 1, values.distinct().size)
    }

    @Test
    fun motionOffOpensAtOnce() {
        val values = framesToOpen(CosmosTier.FULL, motion = false)
        assertEquals("$values", 1, values.distinct().size)
    }

    @Test
    fun nothingRunsAtRest() {
        show()
        swipe(0, -150f)
        val before = compose.mainClock.currentTime
        compose.waitForIdle()
        assertEquals(before, compose.mainClock.currentTime)
    }

    @Test
    fun atTextSizeTwoTheActionsStayWholeAndOnTheRow() {
        show(fontScale = 2f)
        swipe(0, -300f)
        val row = compose.onNodeWithTag("swipe0").getUnclippedBoundsInRoot()
        listOf("Share", "Delete").forEach { label ->
            val button = compose.onNodeWithText(label).getUnclippedBoundsInRoot()
            val text = compose.onNodeWithText(label, useUnmergedTree = true).getUnclippedBoundsInRoot()
            assertTrue("$button", button.right - button.left >= 48.dp && button.bottom - button.top >= 48.dp)
            assertTrue("$row $button $text", text.top >= row.top && text.bottom <= row.bottom && text.right <= row.right)
        }
    }

    @Test
    fun theMoreMenuListsTheSameActions() {
        compose.setContent {
            MaterialTheme { MoreActionsMenu(actions(0), "More actions") }
        }
        compose
            .onNode(androidx.compose.ui.test.hasContentDescription("More actions") and androidx.compose.ui.test.hasClickAction())
            .assertTouchWidthIsEqualTo(48.dp)
            .assertTouchHeightIsEqualTo(48.dp)
            .performClick()
        compose.onNodeWithText("Share").assertExists()
        compose.onNodeWithText("Delete").performClick()
        compose.waitForIdle()
        assertEquals(listOf("delete 0"), ran)
        compose.onNodeWithText("Share").assertDoesNotExist()
    }

    @Test
    fun anEmptyListHasNoMoreButtonAndNoSwipe() {
        compose.setContent {
            MaterialTheme {
                MoreActionsMenu(emptyList(), "More actions")
                SwipeActions(emptyList(), rememberSwipeActionsState(), Modifier.testTag("bare")) { Text("Bare") }
            }
        }
        compose.onNode(androidx.compose.ui.test.hasContentDescription("More actions")).assertDoesNotExist()
        val rest = compose.onNodeWithText("Bare").getUnclippedBoundsInRoot().left
        compose.onNodeWithTag("bare").performTouchInput { swipe(centerRight, centerLeft) }
        compose.waitForIdle()
        assertEquals(rest, compose.onNodeWithText("Bare").getUnclippedBoundsInRoot().left)
    }
}
