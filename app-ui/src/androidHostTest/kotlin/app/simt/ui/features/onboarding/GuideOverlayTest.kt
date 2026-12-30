package app.simt.ui.features.onboarding

import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class GuideOverlayTest {
    @get:Rule
    val compose = createComposeRule()

    private val anchors = GuideAnchors()
    private var ends = 0
    private var pageTaps = 0
    private var parts by mutableStateOf(listOf(TOP, MIDDLE, BOTTOM))
    private lateinit var back: OnBackPressedDispatcher

    private val steps = listOf(step("top"), step("missing"), step("middle"), step("bottom"))

    private fun show(steps: List<GuideStep> = this.steps) {
        compose.setContent {
            MaterialTheme {
                back = checkNotNull(LocalOnBackPressedDispatcherOwner.current).onBackPressedDispatcher
                GuidePage(parts, anchors, steps, onEnd = { ends++ }, onPage = { pageTaps++ })
            }
        }
    }

    private fun tap() {
        compose.onRoot().performTouchInput { click() }
        compose.waitForIdle()
    }

    private fun goBack() {
        compose.runOnUiThread { back.onBackPressed() }
        compose.waitForIdle()
    }

    private fun assertShows(part: String) = compose.onNodeWithText("About $part", useUnmergedTree = true).assertExists()

    private fun assertShowsNothing(part: String) = compose.onNodeWithText("About $part", useUnmergedTree = true).assertDoesNotExist()

    private fun overlayState(): String? =
        compose
            .onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion))
            .fetchSemanticsNode()
            .config
            .getOrNull(SemanticsProperties.StateDescription)

    @Test
    fun tapsPassTheMissingPartAndTheLastOneEndsOnce() {
        show()
        assertShows("top")
        assertEquals("Step 1 of 3", overlayState())

        tap()
        assertShows("middle")
        assertShowsNothing("top")
        assertEquals("Step 2 of 3", overlayState())

        tap()
        assertShows("bottom")
        compose.onNodeWithText("Done").assertExists()
        compose.onNodeWithText("Skip").assertDoesNotExist()
        assertEquals(0, ends)

        compose.onNodeWithText("Done").performClick()
        compose.waitForIdle()
        assertEquals(1, ends)
        assertEquals(0, pageTaps)
        assertShowsNothing("bottom")
    }

    @Test
    fun nextGoesOnAndSkipEnds() {
        show()

        compose.onNodeWithText("Next").performClick()
        compose.waitForIdle()
        assertShows("middle")

        compose.onNodeWithText("Skip").performClick()
        compose.waitForIdle()
        assertEquals(1, ends)
    }

    @Test
    fun skippingTwiceBeforeTheNextFrameEndsOnce() {
        show()
        val skip = compose.onNodeWithText("Skip").fetchSemanticsNode().config[SemanticsActions.OnClick].action

        compose.runOnUiThread {
            skip?.invoke()
            skip?.invoke()
        }
        compose.waitForIdle()

        assertEquals(1, ends)
    }

    @Test
    fun backGoesOneStepBackAndEndsOnTheFirst() {
        show()
        tap()

        goBack()
        assertShows("top")
        assertEquals(0, ends)

        goBack()
        assertEquals(1, ends)
    }

    @Test
    fun aGuideWithoutAnyPartShowsNothingCatchesNothingAndDoesNotEnd() {
        parts = emptyList()
        show()
        compose.mainClock.advanceTimeBy(3_000)

        tap()

        assertEquals(1, pageTaps)
        assertEquals(0, ends)
        assertShowsNothing("top")
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion)).assertDoesNotExist()
    }

    @Test
    fun aPartThatComesLaterStartsTheGuide() {
        parts = emptyList()
        show()
        compose.mainClock.advanceTimeBy(3_000)

        compose.runOnUiThread { parts = listOf(MIDDLE) }
        compose.waitForIdle()

        assertShows("middle")
        assertEquals(0, ends)
        compose.onNodeWithText("Done").assertExists()
    }

    @Test
    fun aPartThatLeavesTheScreenIsPassedAfterAWhile() {
        show()
        compose.mainClock.autoAdvance = false

        compose.runOnUiThread { parts = listOf(BOTTOM, MIDDLE) }
        compose.mainClock.advanceTimeBy(400)
        assertShows("top")

        compose.mainClock.advanceTimeBy(1_000)
        assertShows("middle")
    }

    @Test
    fun theLastPartLeavingTheScreenEndsAGuideThatHasBeenSeen() {
        parts = listOf(TOP)
        show(listOf(step("top")))

        compose.runOnUiThread { parts = emptyList() }
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(1_000)
        compose.waitForIdle()

        assertEquals(1, ends)
    }

    @Test
    fun aPartBelowTheFoldIsScrolledIntoView() {
        val scroll = ScrollState(0)
        compose.setContent {
            MaterialTheme {
                Box(Modifier.fillMaxSize()) {
                    Column(Modifier.fillMaxSize().verticalScroll(scroll)) {
                        Spacer(Modifier.height(900.dp))
                        Box(Modifier.size(80.dp, 48.dp).guideAnchor(anchors, "low"))
                        Spacer(Modifier.height(900.dp))
                    }
                    GuideOverlay(listOf(step("low")), anchors, onEnd = { ends++ })
                }
            }
        }
        compose.waitForIdle()

        assertTrue("${scroll.value}", scroll.value in 300..900)
        assertShows("low")
    }

    @Test
    fun aRotationKeepsTheStep() {
        val tester = StateRestorationTester(compose)
        tester.setContent { MaterialTheme { GuidePage(parts, anchors, steps, onEnd = { ends++ }) } }
        tap()

        tester.emulateSavedInstanceStateRestore()
        compose.waitForIdle()

        assertShows("middle")
        assertEquals(0, ends)
    }

    @Test
    fun theOverlayReadsTheStepAndSaysWhatATapDoes() {
        show()

        val config = compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion)).fetchSemanticsNode().config

        assertEquals(LiveRegionMode.Polite, config[SemanticsProperties.LiveRegion])
        assertEquals("Next", config[SemanticsActions.OnClick].label)
        assertEquals(listOf("About top", "What top does"), config[SemanticsProperties.Text].map { it.text })
        assertEquals("Step 1 of 3", config[SemanticsProperties.StateDescription])
    }

    @Test
    fun withLargeTextBothButtonsStayInTheWindowAtFullSize() {
        val long = List(30) { "A long explanation." }.joinToString(" ")
        compose.setContent {
            val density = LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density, fontScale = 2f)) {
                MaterialTheme {
                    GuidePage(listOf(MIDDLE, TOP), anchors, listOf(step("middle", text = long), step("top")))
                }
            }
        }

        for (label in listOf("Skip", "Next")) {
            val button = compose.onNodeWithText(label)
            val whole = button.getUnclippedBoundsInRoot()
            assertEquals(label, whole, button.getBoundsInRoot())
            assertTrue("$label $whole", whole.left >= 0.dp && whole.top >= 0.dp && whole.right <= 360.dp && whole.bottom <= 640.dp)
            assertTrue("$label $whole", whole.bottom - whole.top >= 48.dp)
        }
    }

    @Test
    fun rightToLeftKeepsTheCardInTheWindow() {
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                MaterialTheme { GuidePage(listOf(TOP, MIDDLE), anchors, listOf(step("top"), step("middle"))) }
            }
        }

        val skip = compose.onNodeWithText("Skip").getUnclippedBoundsInRoot()
        val next = compose.onNodeWithText("Next").getUnclippedBoundsInRoot()

        assertTrue("$skip $next", next.left >= 16.dp && skip.right <= 344.dp && next.right < skip.left)
    }
}
