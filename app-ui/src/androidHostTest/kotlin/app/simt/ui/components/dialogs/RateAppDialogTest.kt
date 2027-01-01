package app.simt.ui.components.dialogs

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.AccessibilityManager
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.isDialog
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.test.espresso.Espresso
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private val STARS =
    listOf(
        "1 out of 5, Not for me",
        "2 out of 5, Could be better",
        "3 out of 5, It's okay",
        "4 out of 5, Great",
        "5 out of 5, Stellar!",
    )

/** More than the padding over the title, less than it takes with the emblem over it. */
private const val EMBLEM_ROOM = 100f

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class RateAppDialogTest {
    @get:Rule
    val compose = createComposeRule()

    private val rated = mutableListOf<Int>()
    private var dismissed = 0

    private fun show(
        direction: LayoutDirection? = null,
        timeouts: AccessibilityManager? = null,
    ) {
        compose.setContent {
            MaterialTheme {
                if (direction == null && timeouts == null) {
                    RateAppDialog(onDismiss = { dismissed++ }, onRate = { rated += it })
                } else {
                    // The dialog's window brings a direction and accessibility settings of its own,
                    // so a test sets them around the card alone.
                    CompositionLocalProvider(
                        LocalLayoutDirection provides (direction ?: LocalLayoutDirection.current),
                        LocalAccessibilityManager provides (timeouts ?: LocalAccessibilityManager.current),
                    ) {
                        RateAppContent(onDismiss = { dismissed++ }, onRate = { rated += it })
                    }
                }
            }
        }
        compose.waitForIdle()
    }

    private fun star(score: Int) = compose.onNodeWithContentDescription(STARS[score - 1])

    private fun send() = compose.onNodeWithText("Send rating")

    private fun sendAndHold(score: Int) {
        star(score).performClick()
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        send().performClick()
        compose.mainClock.advanceTimeByFrame()
    }

    private fun pass(millis: Long) = compose.mainClock.advanceTimeBy(millis)

    private fun assertOnlySelected(score: Int) {
        for (other in 1..5) {
            if (other == score) star(other).assertIsSelected() else star(other).assertIsNotSelected()
        }
    }

    @Test
    fun nothingIsPreselectedAndNothingCanBeSent() {
        show()

        assertOnlySelected(0)
        compose.onNodeWithText("Tap a star").assertIsDisplayed()
        send().assertIsNotEnabled()
    }

    @Test
    fun eachStarIsARadioButtonWithItsWordAndOnlyTheChosenOneIsSelected() {
        show()
        for (score in 1..5) {
            star(score)
                .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.RadioButton))
                .performClick()

            assertOnlySelected(score)
            send().assertIsEnabled()
        }
        compose.onNodeWithText("Stellar!").assertIsDisplayed()
        compose.onNodeWithText("Tap a star").assertDoesNotExist()
    }

    @Test
    fun scoreOneSendsOne() = sends(1)

    @Test
    fun scoreTwoSendsTwo() = sends(2)

    @Test
    fun scoreThreeSendsThree() = sends(3)

    @Test
    fun scoreFourSendsFour() = sends(4)

    @Test
    fun scoreFiveSendsFive() = sends(5)

    private fun sends(score: Int) {
        show()
        sendAndHold(score)
        pass(3_000)

        assertEquals(listOf(score), rated)
    }

    @Test
    fun aFingerSlidAlongTheRowChoosesTheStarUnderIt() {
        show()
        star(1).performTouchInput {
            down(center)
            moveBy(Offset(width * 2f, 0f))
        }
        assertOnlySelected(3)

        star(1).performTouchInput {
            moveBy(Offset(width * 5f, 0f))
            up()
        }
        assertOnlySelected(5)
    }

    @Test
    fun rightToLeftTheRowRunsTheOtherWay() {
        show(direction = LayoutDirection.Rtl)
        star(1).performTouchInput {
            down(center)
            moveBy(Offset(-width * 3f, 0f))
            up()
        }

        assertOnlySelected(4)
    }

    @Test
    fun theScoreUnderAPointIsCountedFromTheStart() {
        assertEquals(1, starScoreAt(0f, 500, LayoutDirection.Ltr))
        assertEquals(2, starScoreAt(100f, 500, LayoutDirection.Ltr))
        assertEquals(5, starScoreAt(499f, 500, LayoutDirection.Ltr))
        assertEquals(1, starScoreAt(-40f, 500, LayoutDirection.Ltr))
        assertEquals(5, starScoreAt(900f, 500, LayoutDirection.Ltr))
        assertEquals(5, starScoreAt(0f, 500, LayoutDirection.Rtl))
        assertEquals(1, starScoreAt(499f, 500, LayoutDirection.Rtl))
    }

    @Test
    @Config(qualifiers = "w320dp-h640dp-mdpi")
    fun everyStarIsAWholeTargetOnANarrowScreen() {
        show()

        for (score in 1..5) star(score).assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
    }

    @Test
    fun aLowScoreIsRatedAtOnceAndTheThanksStayToBeRead() {
        show()
        sendAndHold(2)

        assertEquals(listOf(2), rated)
        compose.onNodeWithText("Thank you for your rating!").assertIsDisplayed()
        pass(2_300)
        assertEquals(0, dismissed)
        pass(400)
        assertEquals(1, dismissed)
        assertEquals(listOf(2), rated)
    }

    @Test
    fun closingTheThanksKeepsTheLowScoreAndDoesNotRateAgain() {
        show()
        sendAndHold(2)
        compose.onNodeWithContentDescription("Close").performClick()
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()

        assertEquals(listOf(2), rated)
        assertTrue(dismissed > 0)
    }

    @Test
    fun aTopScoreIsRatedAfterAMomentAndTheDialogStays() {
        show()
        sendAndHold(5)

        assertTrue(rated.isEmpty())
        compose.onNodeWithText("You're amazing, thank you!").assertIsDisplayed()
        pass(1_300)
        assertTrue(rated.isEmpty())
        pass(400)
        assertEquals(listOf(5), rated)
        pass(10_000)
        assertEquals(listOf(5), rated)
        assertEquals(0, dismissed)
    }

    @Test
    fun theThanksAreAnnouncedPolitely() {
        show()
        sendAndHold(3)

        val thanks = compose.onNodeWithText("Thank you for your rating!").fetchSemanticsNode().config
        assertEquals(LiveRegionMode.Polite, thanks.getOrNull(SemanticsProperties.LiveRegion))
    }

    @Test
    fun theAccessibilitySettingsLengthenTheReadingTime() {
        show(timeouts = Tenfold)
        sendAndHold(2)
        pass(20_000)
        assertEquals(0, dismissed)
        pass(5_200)
        assertEquals(1, dismissed)
    }

    @Test
    fun theAccessibilitySettingsLengthenTheWaitForTheReview() {
        show(timeouts = Tenfold)
        sendAndHold(5)
        pass(14_000)
        assertTrue(rated.isEmpty())
        pass(1_200)
        assertEquals(listOf(5), rated)
    }

    @Test
    fun backClosesLikeNotNow() {
        show()
        Espresso.pressBack()
        compose.waitForIdle()

        assertEquals(1, dismissed)
        assertTrue(rated.isEmpty())
    }

    @Test
    fun notNowCloses() {
        show()
        compose.onNodeWithText("Not now").performClick()

        assertEquals(1, dismissed)
        assertTrue(rated.isEmpty())
    }

    @Test
    fun aTapOutsideDoesNothing() {
        show()
        compose.onNode(isDialog()).performTouchInput {
            down(Offset(2f, 2f))
            up()
        }
        compose.waitForIdle()

        assertEquals(0, dismissed)
        compose.onNodeWithText("Enjoying SIMT?").assertIsDisplayed()
    }

    @Test
    fun theCardKeepsItsHeightAndTheWordKeepsItsRoom() {
        show()

        fun bottom() = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot.top

        fun button() = send().fetchSemanticsNode().boundsInRoot
        val before = button()
        val top = bottom()
        star(2).performClick()
        compose.waitForIdle()
        assertEquals(before, button())

        send().performClick()
        compose.waitForIdle()
        // A centred card that changed its height would move its close button.
        assertEquals(top, bottom(), 0.5f)
    }

    /** The emblem says nothing, so its room above the title is what shows it. */
    private fun roomAboveTitle(): Float {
        val title = compose.onNodeWithText("Enjoying SIMT?").fetchSemanticsNode().boundsInRoot
        val close = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot
        return title.top - close.top
    }

    @Test
    @Config(qualifiers = "w800dp-h360dp-land-mdpi")
    fun inLandscapeTheStarsShowWithoutScrollingAndTheEmblemIsLeftOut() {
        show()

        assertTrue(roomAboveTitle() < EMBLEM_ROOM)
        val window = compose.onNode(isDialog()).fetchSemanticsNode().boundsInRoot
        for (score in 1..5) {
            star(score).assertIsDisplayed()
            val bounds = star(score).fetchSemanticsNode()
            // Clipped by the card's scroll, the bounds would be smaller than the star.
            assertEquals(bounds.size.height.toFloat(), bounds.boundsInRoot.height, 0.5f)
            assertTrue(bounds.boundsInRoot.bottom <= window.bottom)
        }
    }

    @Test
    fun aTallScreenShowsTheEmblem() {
        show()

        assertTrue(roomAboveTitle() > EMBLEM_ROOM)
    }

    @Test
    fun aTallScreenShowsTheEmblemWithSomewhatLargerText() {
        RuntimeEnvironment.setFontScale(1.3f)
        show()

        assertTrue(roomAboveTitle() > EMBLEM_ROOM)
    }

    @Test
    @Config(qualifiers = "fr-w320dp-h480dp-mdpi")
    fun withoutTheEmblemTheTitleStaysClearOfTheCloseButton() {
        show()

        val title = compose.onNodeWithText("Vous aimez SIMT ?").fetchSemanticsNode().boundsInRoot
        val close = compose.onNodeWithContentDescription("Fermer").fetchSemanticsNode().boundsInRoot
        assertTrue(title.top - close.top < EMBLEM_ROOM)
        assertFalse("$title $close", title.overlaps(close))
    }

    @Test
    @Config(qualifiers = "w320dp-h480dp-mdpi")
    fun withLargeTextOnASmallScreenTheButtonsCanBeScrolledTo() {
        RuntimeEnvironment.setFontScale(2f)
        show()

        assertTrue(roomAboveTitle() < EMBLEM_ROOM)
        send().performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("Not now").performScrollTo().assertIsDisplayed()
    }

    @Test
    fun theMessageDoesNotEndOnALoneWordAtAnyCardWidth() {
        var width by mutableStateOf(240)
        compose.setContent {
            MaterialTheme {
                Box(Modifier.width(width.dp)) { RateAppContent(onDismiss = {}, onRate = {}) }
            }
        }

        var wrapped = 0
        for (next in 240..340 step 2) {
            width = next
            compose.waitForIdle()
            val layouts = mutableListOf<TextLayoutResult>()
            compose
                .onNodeWithText("Your rating guides what we improve next.")
                .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(layouts) }
            val lines = layouts.single()
            if (lines.lineCount < 2) continue
            wrapped++
            val widths = List(lines.lineCount) { lines.getLineRight(it) - lines.getLineLeft(it) }
            assertTrue("$next: $widths", widths.last() >= widths.max() / 2)
        }
        assertTrue(wrapped > 0)
    }

    private object Tenfold : AccessibilityManager {
        override fun calculateRecommendedTimeoutMillis(
            originalTimeoutMillis: Long,
            containsIcons: Boolean,
            containsText: Boolean,
            containsControls: Boolean,
        ): Long = if (containsText) originalTimeoutMillis * 10 else originalTimeoutMillis
    }
}
