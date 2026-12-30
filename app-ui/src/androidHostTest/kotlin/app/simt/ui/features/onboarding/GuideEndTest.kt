package app.simt.ui.features.onboarding

import android.os.Looper
import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.LocalSaveableStateRegistry
import androidx.compose.runtime.saveable.SaveableStateRegistry
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import app.simt.ui.FrameClockHost
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** A point of the page far from every part, so under the veil. */
private const val VEILED_X = 340
private const val VEILED_Y = 620

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class GuideEndTest {
    @get:Rule
    val compose = createComposeRule()

    private val anchors = GuideAnchors()
    private val steps = listOf(step("top"), step("middle"))
    private var ends = 0
    private var pageTaps = 0
    private var shown by mutableStateOf(true)
    private var host: FrameClockHost? = null
    private lateinit var back: OnBackPressedDispatcher

    @After
    fun close() {
        host?.close()
    }

    @Composable
    private fun Subject(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ) {
        CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
            MaterialTheme {
                back = checkNotNull(LocalOnBackPressedDispatcherOwner.current).onBackPressedDispatcher
                GuidePage(listOf(TOP, MIDDLE), anchors, steps.takeIf { shown }, onEnd = { ends++ }, onPage = { pageTaps++ })
            }
        }
    }

    private fun show(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ) {
        compose.setContent { Subject(tier, motion) }
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
    }

    private fun skip() {
        compose.onNodeWithText("Skip").performClick()
        compose.waitForIdle()
    }

    private fun advance(millis: Long) {
        compose.mainClock.advanceTimeBy(millis)
        compose.waitForIdle()
    }

    /** Saves the state, takes the screen away and builds it again, as a rotation does. */
    private fun showRebuildable(): () -> Unit {
        var registry by mutableStateOf(SaveableStateRegistry(null) { true })
        var isThere by mutableStateOf(true)
        compose.setContent {
            CompositionLocalProvider(LocalSaveableStateRegistry provides registry) {
                if (isThere) Subject()
            }
        }
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        return {
            val saved = registry.performSave()
            isThere = false
            // The recomposer has to hear of a change before the frame that applies it.
            compose.waitForIdle()
            advance(16)
            registry = SaveableStateRegistry(saved) { true }
            isThere = true
            compose.waitForIdle()
            advance(16)
        }
    }

    private fun showOnOwnClock(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ): FrameClockHost = FrameClockHost().also { host = it }.apply { show { Subject(tier, motion) } }

    /** Back on the first step ends the guide; no frame is sent. */
    private fun endByBack() {
        back.onBackPressed()
        Snapshot.sendApplyNotifications()
        shadowOf(Looper.getMainLooper()).idle()
    }

    @Test
    fun theCallerIsToldOnceAfterTheFade() {
        show()

        skip()
        advance(96)
        assertEquals(0, ends)

        advance(160)
        assertEquals(1, ends)

        advance(1_000)
        assertEquals(1, ends)
        compose.onNodeWithText("About top", useUnmergedTree = true).assertDoesNotExist()
    }

    @Test
    fun tapsAndBackDuringTheFadeAreCaughtAndDoNothing() {
        show()

        skip()
        advance(48)
        compose.onRoot().performTouchInput { click() }
        compose.runOnUiThread { back.onBackPressed() }
        advance(16)

        compose.onNodeWithText("About top", useUnmergedTree = true).assertExists()
        assertEquals(0, pageTaps)
        assertEquals(0, ends)

        advance(400)
        assertEquals(1, ends)
    }

    @Test
    fun aCallerThatRemovesTheGuideDuringTheFadeIsNotTold() {
        show()

        skip()
        advance(48)
        shown = false
        advance(400)

        assertEquals(0, ends)
    }

    @Test
    fun aGuideRebuiltDuringTheFadeDrawsNothingAndTellsOnce() {
        val rebuild = showRebuildable()
        skip()
        advance(48)
        assertEquals(0, ends)

        rebuild()
        // Far less than a fade takes.
        advance(32)

        assertEquals(1, ends)
        compose.onNodeWithText("About top", useUnmergedTree = true).assertDoesNotExist()
        compose.onRoot().performTouchInput { click() }
        advance(400)
        assertEquals(1, pageTaps)
        assertEquals(1, ends)
    }

    @Test
    fun aGuideRebuiltAfterTheEndDoesNotTellAgain() {
        val rebuild = showRebuildable()
        skip()
        advance(400)
        assertEquals(1, ends)

        rebuild()
        advance(400)

        assertEquals(1, ends)
    }

    @Test
    fun theGuideFadesAndAsksForNothingAfterwards() {
        val host = showOnOwnClock()
        host.frames(60)
        assertFalse(host.asksForFrames)
        val page = host.picture()[VEILED_X, VEILED_Y].red

        endByBack()
        val reds = mutableListOf(page)
        repeat(5) {
            host.frames(1, stepMillis = 32)
            if (ends == 0) reds += host.picture()[VEILED_X, VEILED_Y].red
        }
        host.frames(10)

        // The veil of the light scheme is lighter than the grey page: fading it darkens the page.
        assertTrue("$reds", reds.size >= 3 && reds.zipWithNext().all { (before, after) -> after <= before })
        assertTrue("$reds", reds.last() < page)
        assertEquals(1, ends)
        assertFalse(host.asksForFrames)
    }

    @Test
    fun anEndDuringAFlightStopsTheFlight() {
        val host = showOnOwnClock()
        host.frames(3)
        assertTrue(host.asksForFrames)

        endByBack()
        host.frames(14)

        assertEquals(1, ends)
        assertFalse(host.asksForFrames)
    }

    @Test
    fun aStaticGuideTellsAtOnce() = assertToldAtOnce(showOnOwnClock(tier = CosmosTier.STATIC))

    @Test
    fun aGuideWithoutMotionTellsAtOnce() = assertToldAtOnce(showOnOwnClock(motion = false))

    private fun assertToldAtOnce(host: FrameClockHost) {
        host.frames(3)

        endByBack()

        assertEquals(1, ends)
    }

    @Test
    fun aReducedGuideFadesToo() {
        show(tier = CosmosTier.REDUCED)

        skip()
        advance(96)
        assertEquals(0, ends)

        advance(160)
        assertEquals(1, ends)
    }
}
