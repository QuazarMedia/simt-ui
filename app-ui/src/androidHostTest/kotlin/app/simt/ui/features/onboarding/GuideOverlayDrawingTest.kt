package app.simt.ui.features.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.unit.dp
import app.simt.ui.FrameClockHost
import app.simt.ui.changedPixels
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.theme.SimtSpacing
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** In the gap under [TOP], off the arms of the star and within its glow. */
private const val BESIDE_STAR_X = 92
private const val BESIDE_STAR_Y = 156

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class GuideOverlayDrawingTest {
    private val anchors = GuideAnchors()
    private var parts by mutableStateOf(listOf(TOP))
    private var host: FrameClockHost? = null

    @After
    fun close() {
        host?.close()
    }

    private fun show(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        content: @Composable () -> Unit = { GuidePage(parts, anchors, listOf(step("top"))) },
    ): FrameClockHost =
        FrameClockHost().also { host ->
            this.host = host
            host.show {
                CompositionLocalProvider(
                    LocalCosmosTier provides tier,
                    LocalUiMotionEnabled provides motion,
                    content = content,
                )
            }
        }

    /** The frames it takes until none is asked for. */
    private fun FrameClockHost.settle(): Int {
        var count = 0
        while (asksForFrames && count < 200) {
            frames(1)
            count++
        }
        return count
    }

    @Test
    fun aFlightAsksForFramesAndNothingDoesAfterArriving() {
        val host = show()
        host.frames(3)
        assertTrue(host.asksForFrames)

        // The flight and the ring take 300 ms each.
        val flown = host.settle()
        assertTrue("$flown", flown in 30..60)
        assertFalse(host.asksForFrames)

        val before = host.picture()
        host.moveThePart()
        assertEquals(0, host.settle())
        assertTrue(changedPixels(before, host.picture()) > 1_000)
    }

    @Test
    fun theScreenBelowIsNotDrawnAgainDuringAFlight() {
        var draws = 0
        val host =
            show {
                Box(Modifier.fillMaxSize()) {
                    Box(Modifier.fillMaxSize().drawBehind { draws++ })
                    Box(Modifier.offset(TOP.x, TOP.y).size(80.dp, 48.dp).guideAnchor(anchors, "top"))
                    GuideOverlay(listOf(step("top")), anchors, onEnd = {})
                }
            }
        host.frames(3)
        host.record()
        val before = draws
        assertTrue(host.asksForFrames)

        repeat(10) {
            host.frames(1)
            host.record()
        }

        assertEquals(before, draws)
    }

    @Test
    fun theStaticTierNeverFlies() = assertStandsStill(CosmosTier.STATIC, motion = true)

    @Test
    fun motionOffNeverFlies() = assertStandsStill(CosmosTier.FULL, motion = false)

    private fun assertStandsStill(
        tier: CosmosTier,
        motion: Boolean,
    ) {
        val host = show(tier, motion)
        assertTrue(host.settle() <= 3)
        val first = host.picture()
        host.frames(40)
        assertEquals(0, changedPixels(first, host.picture()))

        host.moveThePart()
        assertTrue(host.settle() <= 3)
        assertTrue(changedPixels(first, host.picture()) > 1_000)
    }

    /** A test host lays out only when it draws, so the move is drawn here. */
    private fun FrameClockHost.moveThePart() {
        parts = listOf(MIDDLE.copy(key = "top"))
        frames(1)
        picture()
        frames(3)
    }

    @Test
    fun theReducedTierFadesWithoutTravelInItsShortTime() {
        val host = show(CosmosTier.REDUCED)
        host.frames(3)
        assertTrue(host.asksForFrames)

        assertTrue(host.settle() in 4..20)
    }

    @Test
    fun thePartStaysAsItIsAndTheRestIsDimmed() {
        val host = show()
        host.frames(2)
        host.settle()

        val picture = host.picture()

        assertEquals(PAGE, picture[TOP.x.value.toInt() + 40, TOP.y.value.toInt() + 24])
        assertNotEquals(PAGE, picture[300, 40])
        assertNotEquals(PAGE, picture[10, 620])
        // Outside the light but inside its box, at a rounded corner.
        assertEquals(picture[300, 40], picture[33, 73])
        assertNotEquals(picture[300, 40], picture[BESIDE_STAR_X, BESIDE_STAR_Y])
    }

    @Test
    fun theLightIsOnThePartForAnOverlayThatDoesNotCoverTheWindow() {
        val host =
            show {
                Box(Modifier.fillMaxSize().background(PAGE)) {
                    Box(Modifier.offset(TOP.x, TOP.y).size(80.dp, 48.dp).guideAnchor(anchors, "top"))
                    Box(Modifier.padding(top = SimtSpacing.x48, start = SimtSpacing.x24)) {
                        GuideOverlay(listOf(step("top")), anchors, onEnd = {})
                    }
                }
            }
        host.frames(2)
        host.settle()

        val picture = host.picture()

        assertEquals(PAGE, picture[TOP.x.value.toInt() + 40, TOP.y.value.toInt() + 6])
        assertEquals(PAGE, picture[TOP.x.value.toInt() + 40, TOP.y.value.toInt() + 42])
    }

    @Test
    fun aRedSchemeHasNoGreenOrBlueAnywhere() {
        val red = Color(0xFFFF0000)
        val dark = Color(0xFF200000)
        val black = Color.Black
        val scheme =
            darkColorScheme(
                primary = red,
                onPrimary = black,
                background = dark,
                onBackground = red,
                surface = dark,
                onSurface = red,
                surfaceVariant = dark,
                onSurfaceVariant = red,
                outline = red,
                outlineVariant = dark,
            )
        val host =
            show {
                MaterialTheme(scheme) {
                    GuidePage(listOf(TOP, MIDDLE), anchors, listOf(step("top"), step("middle")), page = dark)
                }
            }
        repeat(3) {
            host.frames(4)
            assertOnlyRed(host.picture())
        }
        host.settle()
        val picture = host.picture()
        assertOnlyRed(picture)
        // No glow: beside the star there is the veil and nothing else.
        assertEquals(picture[300, 40], picture[BESIDE_STAR_X, BESIDE_STAR_Y])
    }

    private fun assertOnlyRed(picture: PixelMap) {
        for (y in 0 until picture.height) {
            for (x in 0 until picture.width) {
                val color = picture[x, y]
                assertTrue("$x,$y $color", color.green == 0f && color.blue == 0f)
            }
        }
    }
}
