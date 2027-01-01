package app.simt.ui.components.dialogs

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PixelMap
import app.simt.ui.FrameClockHost
import app.simt.ui.changedPixels
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.hypot

private val Gold = Color(0xFFFFC766)

/** The emblem is the first thing on the card: 24 dp from the top, 132 dp high, centred in 360 dp. */
private const val MIDDLE_X = 180
private const val MIDDLE_Y = 90
private const val EMBLEM_BOTTOM = 156
private const val WARM_UP_FRAMES = 5
private const val EMBLEM_CENTRE = 66.0

/** The inner edge of the ring, and of the sparks as they leave it, is about 57 dp from the centre. */
private const val RING_INSIDE = 55.0

/** The tip stays 4 dp clear of the ring. */
private const val NEEDLE_LIMIT = 53.0

private val Red =
    darkColorScheme(
        primary = Color(0xFFC80000),
        secondary = Color(0xFF6B0000),
        tertiary = Color(0xFF4B0000),
        background = Color(0xFF0A0000),
        surface = Color(0xFF1A0000),
        onPrimary = Color.White,
        onSurface = Color(0xFFFFCCCC),
        onSurfaceVariant = Color(0xFFFFCCCC),
        outlineVariant = Color(0xFF440000),
    )

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class RateAppDrawingTest {
    private var host: FrameClockHost? = null
    private var score by mutableStateOf(0)

    @After
    fun close() {
        host?.close()
    }

    private fun show(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        scheme: ColorScheme = darkColorScheme(),
        content: @Composable () -> Unit = { RateEmblem(rememberRatingAnimation(score)) },
    ): FrameClockHost =
        FrameClockHost().also { host ->
            this.host = host
            host.show {
                CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
                    MaterialTheme(scheme) {
                        Box(Modifier.fillMaxSize().background(scheme.background)) { content() }
                    }
                }
            }
            host.settle()
        }

    private fun FrameClockHost.settle() {
        var count = 0
        // A new score takes a few frames to reach the animation that then asks for its own.
        frames(WARM_UP_FRAMES)
        while (asksForFrames && count < 300) {
            frames(1)
            count++
        }
    }

    /** The picture [count] frames after the score became [value]. */
    private fun FrameClockHost.after(
        value: Int,
        count: Int,
    ): PixelMap {
        score = value
        frames(count)
        return picture()
    }

    private fun FrameClockHost.settledAt(value: Int): PixelMap {
        score = value
        settle()
        return picture()
    }

    /** Pixels of the sparks' colour farther from the middle of the emblem than its ring. */
    private fun PixelMap.sparks(): Int {
        var count = 0
        for (y in 0 until 132) {
            for (x in 0 until 132) {
                val distance = hypot(x - EMBLEM_CENTRE, y - EMBLEM_CENTRE)
                val color = this[x, y]
                if (distance in 65.5..92.0 && color.red > 0.6f && color.green > 0.4f) count++
            }
        }
        return count
    }

    private fun largestSparks(
        host: FrameClockHost,
        value: Int,
    ): Int {
        score = value
        var most = 0
        repeat(90) {
            host.frames(1)
            most = maxOf(most, host.picture().sparks())
        }
        return most
    }

    @Test
    fun noFrameIsAskedForAtRestBeforeAndAfterAChoice() {
        val host = show(content = { RateAppContent(onDismiss = {}, onRate = {}) })
        assertFalse(host.asksForFrames)

        val standalone = FrameClockHost()
        this.host?.close()
        this.host = standalone
        standalone.show { MaterialTheme { RateEmblem(rememberRatingAnimation(score)) } }
        for (value in listOf(0, 3, 5)) {
            standalone.settledAt(value)
            assertFalse("$value", standalone.asksForFrames)
        }
    }

    @Test
    fun theLevelTravelsInFullMotion() {
        val host = show()
        val early = host.after(3, 4)
        val settled = host.settledAt(3)

        assertTrue(changedPixels(early, settled) > 100)
    }

    @Test
    fun theStaticTierIsThereAtOnce() = isThereAtOnce(show(tier = CosmosTier.STATIC))

    @Test
    fun theReducedTierIsThereAtOnce() = isThereAtOnce(show(tier = CosmosTier.REDUCED))

    @Test
    fun withMotionOffItIsThereAtOnce() = isThereAtOnce(show(motion = false))

    private fun isThereAtOnce(host: FrameClockHost) {
        val first = host.after(5, 2)

        assertFalse(host.asksForFrames)
        assertEquals(0, changedPixels(first, host.settledAt(5)))
        assertTrue(first.sparks() == 0)
    }

    @Test
    fun sparksLeaveOnlyOnReachingTheTop() {
        val host = show(scheme = darkColorScheme(primary = Gold, secondary = Gold))

        assertEquals(0, largestSparks(host, 4))
        assertTrue(largestSparks(host, 5) > 0)
        assertEquals(0, host.picture().sparks())
        assertFalse(host.asksForFrames)
    }

    @Test
    fun theRingIsLitAsFarAsTheScore() {
        val host = show()
        val three = host.settledAt(3)
        // The middle of the third and of the fourth of the five parts, clockwise from the top.
        assertEquals(Gold, three[66, 126])
        assertFalse(three[9, 85] == Gold)

        val five = host.settledAt(5)
        assertEquals(Gold, five[9, 85])
    }

    @Test
    fun theCoreOfTheNeedleIsOnTheCentreOfTheRing() {
        val host = show(scheme = darkColorScheme(onPrimary = Color.Green))
        for (value in listOf(0, 3, 5)) {
            val core = host.settledAt(value).pointsOf { it == Color.Green }

            assertEquals("$value", EMBLEM_CENTRE, core.map { it.first }.average() + 0.5, 0.75)
            assertEquals("$value", EMBLEM_CENTRE, core.map { it.second }.average() + 0.5, 0.75)
        }
    }

    @Test
    fun theTipOfTheNeedleStaysInsideTheRingAllTheWayToTheTop() {
        // A light theme has no glow, so all that is not the white card is needle, ring or spark.
        val scheme = lightColorScheme(background = Color.White)
        val host = show(scheme = scheme)
        score = 5
        var farthest = 0.0
        repeat(90) {
            host.frames(1)
            // The ring and the sparks on it begin a little farther out.
            val drawn = host.picture().pointsOf { it != Color.White }.map { (x, y) -> hypot(x + 0.5 - EMBLEM_CENTRE, y + 0.5 - EMBLEM_CENTRE) }
            farthest = maxOf(farthest, drawn.filter { it < RING_INSIDE }.max())
        }

        assertTrue("$farthest", farthest in 40.0..NEEDLE_LIMIT)
    }

    /** The pixels of the emblem at the top left that match. */
    private fun PixelMap.pointsOf(matches: (Color) -> Boolean): List<Pair<Int, Int>> = (0 until 132).flatMap { x -> (0 until 132).map { y -> x to y } }.filter { (x, y) -> matches(this[x, y]) }

    @Test
    fun aRedThemeShowsNoOtherLightThanRed() {
        val host = show(scheme = Red, content = { RateAppContent(onDismiss = {}, onRate = {}) })
        val animation = host.picture()
        assertRed(animation, MIDDLE_X - 66, MIDDLE_Y - 66, MIDDLE_X + 66, EMBLEM_BOTTOM)

        val emblem = FrameClockHost()
        this.host?.close()
        this.host = emblem
        emblem.show {
            MaterialTheme(Red) {
                Box(Modifier.fillMaxSize().background(Red.background)) {
                    val rating = rememberRatingAnimation(score)
                    Column {
                        RateEmblem(rating)
                        RatingStars(score, { rating.level.value }, List(5) { "" }, {})
                    }
                }
            }
        }
        for (value in listOf(0, 3, 5)) {
            score = value
            repeat(90) {
                emblem.frames(1)
                if (it % 10 == 0) assertRed(emblem.picture(), 0, 0, 360, 200)
            }
        }
    }

    private fun assertRed(
        picture: PixelMap,
        left: Int,
        top: Int,
        right: Int,
        bottom: Int,
    ) {
        for (y in top until bottom) {
            for (x in left until right) {
                val color = picture[x, y]
                assertTrue("$x,$y $color", color.green == 0f && color.blue == 0f)
            }
        }
    }
}
