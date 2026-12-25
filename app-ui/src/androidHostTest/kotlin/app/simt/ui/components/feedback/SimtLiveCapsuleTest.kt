package app.simt.ui.components.feedback

import android.os.SystemClock
import android.view.KeyEvent
import android.view.MotionEvent
import android.view.View
import android.view.inspector.WindowInspector
import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
class SimtLiveCapsuleTest {
    @get:Rule
    val compose = createComposeRule()

    private var present by mutableStateOf(true)
    private var value by mutableStateOf("3.7 km")
    private val ran = mutableListOf<String>()
    private val changes = mutableListOf<Boolean>()
    private var size = DpSize.Zero

    private fun show(
        title: String = "Nimbus Tower",
        expanded: Boolean? = null,
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
                MaterialTheme {
                    Column {
                        if (present) {
                            SimtLiveCapsule(
                                title = title,
                                value = value,
                                valueDescription = "3.7 kilometres",
                                expandLabel = "Expand",
                                collapseLabel = "Collapse",
                                modifier = Modifier.testTag("capsule"),
                                expanded = expanded,
                                onExpandedChange = { changes.add(it) },
                                actions = listOf(LiveCapsuleAction("Open") { ran.add("open") }, LiveCapsuleAction("Stop") { ran.add("stop") }),
                                onSizeChange = { size = it },
                                detail = { Text("Bearing north") },
                            )
                        }
                        Text("Below", Modifier.testTag("below"))
                    }
                }
            }
        }
    }

    private val closed get() = compose.onNodeWithContentDescription("Nimbus Tower, 3.7 kilometres")

    private fun detailIsShown() = compose.onAllNodesWithText("Bearing north").fetchSemanticsNodes().isNotEmpty()

    private fun frames(count: Int) {
        compose.waitForIdle()
        repeat(count) { compose.mainClock.advanceTimeByFrame() }
        compose.waitForIdle()
    }

    private fun popup(): View = WindowInspector.getGlobalWindowViews().last()

    @Test
    fun closedItIsOneExpandableButtonAndNeverOpensByItself() {
        show()
        closed
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button))
            .assert(SemanticsMatcher.keyIsDefined(SemanticsActions.Expand))
            .assert(SemanticsMatcher.keyNotDefined(SemanticsProperties.LiveRegion))
            .assertHeightIsAtLeast(48.dp)
        compose.onNodeWithText("3.7 km").assertDoesNotExist()
        value = "3.6 km"
        compose.mainClock.advanceTimeBy(10_000)
        assertFalse(detailIsShown())
    }

    @Test
    fun aTapOpensItAndNothingBehindMoves() {
        show()
        val below = compose.onNodeWithTag("below").getUnclippedBoundsInRoot()
        val capsule = compose.onNodeWithTag("capsule").getUnclippedBoundsInRoot()

        closed.performClick()
        compose.waitForIdle()

        assertTrue(detailIsShown())
        assertEquals(below, compose.onNodeWithTag("below").getUnclippedBoundsInRoot())
        assertEquals(capsule, compose.onNodeWithTag("capsule").getUnclippedBoundsInRoot())
        assertEquals(listOf(true), changes)
    }

    @Test
    fun aTapOnTheHeadClosesIt() {
        show()
        closed.performClick()
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse)).performClick()
        compose.waitForIdle()

        assertFalse(detailIsShown())
        assertEquals(listOf(true, false), changes)
    }

    @Test
    fun backClosesIt() {
        show()
        closed.performClick()
        compose.waitForIdle()

        compose.runOnIdle {
            popup().dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_DOWN, KeyEvent.KEYCODE_BACK))
            popup().dispatchKeyEvent(KeyEvent(KeyEvent.ACTION_UP, KeyEvent.KEYCODE_BACK))
        }
        compose.waitForIdle()

        assertFalse(detailIsShown())
        assertEquals(listOf(true, false), changes)
    }

    @Test
    fun aTapOutsideClosesIt() {
        show()
        closed.performClick()
        compose.waitForIdle()

        compose.runOnIdle {
            val now = SystemClock.uptimeMillis()
            popup().dispatchTouchEvent(MotionEvent.obtain(now, now, MotionEvent.ACTION_OUTSIDE, -100f, -100f, 0))
        }
        compose.waitForIdle()

        assertFalse(detailIsShown())
    }

    @Test
    fun anActionRunsAndClosesIt() {
        show()
        closed.performClick()
        compose.onNodeWithText("Stop").assertHeightIsAtLeast(48.dp).performClick()
        compose.waitForIdle()

        assertEquals(listOf("stop"), ran)
        assertFalse(detailIsShown())
    }

    @Test
    fun theCallerCanHoldTheState() {
        show(expanded = false)
        closed.performClick()
        compose.waitForIdle()

        assertEquals(listOf(true), changes)
        assertFalse(detailIsShown())
    }

    @Test
    fun aHeldOpenStateShowsTheDetail() {
        show(expanded = true, tier = CosmosTier.STATIC)
        assertTrue(detailIsShown())
    }

    @Test
    fun aLongTitleIsCutAndTheValueNever() {
        value = "1 204.6 km"
        show(title = "The very long name of a far away tower that cannot fit here at all")

        fun layout(text: String): TextLayoutResult {
            val results = mutableListOf<TextLayoutResult>()
            val node = compose.onNodeWithTag("capsule", useUnmergedTree = true).fetchSemanticsNode()

            fun walk(current: SemanticsNode) {
                val config = current.config
                if (config.getOrElse(SemanticsProperties.Text) { emptyList() }.any { it.text == text }) {
                    config[SemanticsActions.GetTextLayoutResult].action?.invoke(results)
                }
                current.children.forEach(::walk)
            }
            walk(node)
            return results.single()
        }
        compose.runOnIdle {
            assertTrue(layout("The very long name of a far away tower that cannot fit here at all").isLineEllipsized(0))
            assertEquals(1, layout("1 204.6 km").lineCount)
            assertFalse(layout("1 204.6 km").isLineEllipsized(0))
            assertEquals("1 204.6 km".length, layout("1 204.6 km").getLineEnd(0, visibleEnd = true))
        }
        assertTrue(size.width <= 280.dp)
    }

    @Test
    fun itGivesItsSizeAndZeroWhenItLeaves() {
        show()
        compose.waitForIdle()
        assertTrue(size.height >= 48.dp && size.width >= 48.dp)
        present = false
        compose.waitForIdle()
        assertEquals(DpSize.Zero, size)
    }

    @Test
    fun withFullMotionTheDetailIsStillOnItsWayOutWhileItCloses() {
        show()
        closed.performClick()
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse)).performSemanticsAction(SemanticsActions.OnClick)
        frames(3)
        assertTrue(detailIsShown())
        compose.mainClock.advanceTimeBy(2000)
        assertFalse(detailIsShown())
    }

    @Test
    fun withMotionOffTheDetailLeavesAtOnce() {
        show(motion = false)
        closed.performClick()
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse)).performSemanticsAction(SemanticsActions.OnClick)
        frames(3)
        assertFalse(detailIsShown())
    }

    @Test
    fun withReducedMotionItFadesWithinAHundredAndFiftyMilliseconds() {
        show(tier = CosmosTier.REDUCED)
        closed.performClick()
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsActions.Collapse)).performSemanticsAction(SemanticsActions.OnClick)
        frames(3)
        assertTrue(detailIsShown())
        compose.mainClock.advanceTimeBy(200)
        assertFalse(detailIsShown())
    }
}
