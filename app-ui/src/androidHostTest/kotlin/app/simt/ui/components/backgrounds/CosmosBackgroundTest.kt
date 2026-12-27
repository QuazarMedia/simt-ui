package app.simt.ui.components.backgrounds

import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.FrameClockHost
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.changedPixels
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CosmosBackgroundTest {
    @get:Rule
    val compose = createComposeRule()

    private val hosts = mutableListOf<FrameClockHost>()
    private var frozen by mutableStateOf(false)

    @After
    fun closeHosts() = hosts.forEach(FrameClockHost::close)

    @Test
    fun onlyTheHomeAndGateSkiesAskForFrames() {
        for (variant in CosmosVariant.entries) {
            val sky = sky(variant)

            sky.frames(5)

            val moves = variant == CosmosVariant.Home || variant == CosmosVariant.Gate
            assertEquals("$variant", moves, sky.asksForFrames)
        }
    }

    @Test
    fun panelAndDialogKeepTheStillPicture() {
        for (variant in listOf(CosmosVariant.Panel, CosmosVariant.Dialog)) {
            val sky = sky(variant)
            sky.frames(5, stepMillis = 1_000)

            assertEquals("$variant", 0, changedPixels(stillPicture(variant), sky.picture()))
        }
    }

    @Test
    fun aFrozenSkyHoldsAndThenGoesOnFromThere() {
        val sky = sky()
        sky.frames(2)
        sky.frames(1, stepMillis = 30_000)
        val before = sky.picture()

        frozen = true
        sky.frames(2, stepMillis = 0)
        assertFalse(sky.asksForFrames)
        sky.frames(2, stepMillis = 10_000)
        assertEquals("held as it was", 0, changedPixels(before, sky.picture()))

        frozen = false
        sky.frames(2, stepMillis = 0)
        assertTrue(sky.asksForFrames)
        assertEquals("starts again from its place", 0, changedPixels(before, sky.picture()))
        sky.frames(1, stepMillis = 1_000)
        val unbroken = sky()
        unbroken.frames(2)
        unbroken.frames(1, stepMillis = 31_000)
        assertEquals("as far as a sky that never stopped", 0, changedPixels(unbroken.picture(), sky.picture()))
    }

    @Test
    fun aSkyFrozenFromTheStartIsTheStillPicture() {
        frozen = true
        val sky = sky()
        sky.frames(5, stepMillis = 1_000)

        assertFalse(sky.asksForFrames)
        assertEquals(0, changedPixels(stillPicture(CosmosVariant.Home), sky.picture()))
    }

    @Test
    fun nothingJumpsWhenTheTurnComesRound() {
        val sky = sky()
        sky.frames(2)
        sky.frames(1, stepMillis = 30_000)
        val usual = changesOverOneFrame(sky)

        // To one frame before the end of the first turn.
        sky.frames(1, stepMillis = 384_000L - 30_032 - 16)
        val acrossTheEnd = changesOverOneFrame(sky) + changesOverOneFrame(sky)

        assertTrue("usual=$usual across=$acrossTheEnd", acrossTheEnd <= 3 * usual)
    }

    @Test
    fun withSystemAnimationsOffTheSkyComesToRest() {
        val sky = sky(motionScale = 0f)

        sky.frames(5)
        val first = sky.picture()
        sky.frames(5, stepMillis = 1_000)

        assertFalse(sky.asksForFrames)
        assertEquals(0, changedPixels(first, sky.picture()))
    }

    private fun sky(
        variant: CosmosVariant = CosmosVariant.Home,
        motionScale: Float = 1f,
        motion: Boolean = true,
    ): FrameClockHost =
        FrameClockHost(motionScale).also { host ->
            hosts += host
            host.show {
                CompositionLocalProvider(LocalUiMotionEnabled provides motion) {
                    CosmosBackground(modifier = Modifier.size(240.dp), variant = variant, frozen = frozen)
                }
            }
        }

    /** The sky as it looks without UI motion. */
    private fun stillPicture(variant: CosmosVariant): PixelMap = sky(variant, motion = false).apply { frames(2) }.picture()

    private fun changesOverOneFrame(sky: FrameClockHost): Int {
        val before = sky.picture()
        sky.frames(1)
        return changedPixels(before, sky.picture())
    }

    @Test
    fun fullTierAnimatesTheSky() {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme {
                CosmosBackground(modifier = Modifier.size(240.dp).testTag("cosmos"), variant = CosmosVariant.Home)
            }
        }

        compose.mainClock.advanceTimeByFrame()
        val first = capture("cosmos")
        compose.mainClock.advanceTimeBy(1_000)
        val second = capture("cosmos")

        val changed = changedPixels(first, second)
        assertTrue("changed=$changed", changed > 100)
    }

    @Test
    fun disabledMotionRendersStaticAmbientSkyWithHeadingParallax() {
        val rotation = mutableStateOf(0f)
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalUiMotionEnabled provides false) {
                MaterialTheme {
                    CosmosBackground(
                        modifier = Modifier.size(240.dp).testTag("cosmos"),
                        variant = CosmosVariant.Home,
                        parallaxRotationDegrees = { rotation.value },
                    )
                }
            }
        }

        compose.mainClock.advanceTimeByFrame()
        val first = capture("cosmos")
        compose.mainClock.advanceTimeBy(512)
        val second = capture("cosmos")

        assertStatic(first, second)

        compose.runOnIdle { rotation.value = 35f }
        compose.mainClock.advanceTimeByFrame()
        val parallaxed = capture("cosmos")
        val changed = changedPixels(second, parallaxed)
        assertTrue("changed=$changed", changed > 100)
    }

    @Test
    fun staticTierIgnoresAmbientMotionAndHeadingParallax() {
        val rotation = mutableStateOf(0f)
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides CosmosTier.STATIC) {
                MaterialTheme {
                    CosmosBackground(
                        modifier = Modifier.size(240.dp).testTag("cosmos"),
                        variant = CosmosVariant.Home,
                        parallaxRotationDegrees = { rotation.value },
                    )
                }
            }
        }

        compose.mainClock.advanceTimeByFrame()
        val first = capture("cosmos")
        compose.runOnIdle { rotation.value = 35f }
        compose.mainClock.advanceTimeByFrame()
        val second = capture("cosmos")

        assertStatic(first, second)
    }

    @Test
    fun frozenFullTierRendersAStaticSky() {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme {
                CosmosBackground(modifier = Modifier.size(240.dp).testTag("cosmos"), variant = CosmosVariant.Home, frozen = true)
            }
        }

        compose.mainClock.advanceTimeByFrame()
        val first = capture("cosmos")
        compose.mainClock.advanceTimeBy(512)
        val second = capture("cosmos")

        assertStatic(first, second)
    }

    private fun capture(tag: String) = compose.onNodeWithTag(tag).captureToImage().toPixelMap()

    private fun assertStatic(
        first: PixelMap,
        second: PixelMap,
    ) {
        assertEquals(first.width, second.width)
        assertEquals(first.height, second.height)
        for (y in 0 until first.height) {
            for (x in 0 until first.width) {
                assertEquals("Static cosmos changed at ($x, $y)", first[x, y], second[x, y])
            }
        }
    }
}
