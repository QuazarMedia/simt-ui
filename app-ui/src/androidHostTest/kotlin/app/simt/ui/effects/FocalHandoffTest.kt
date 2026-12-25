package app.simt.ui.effects

import androidx.activity.ComponentActivity
import androidx.activity.compose.BackHandler
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.platform.WindowInfo
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.v2.createAndroidComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.dp
import app.simt.ui.components.instruments.ink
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
class FocalHandoffTest {
    @get:Rule
    val compose = createAndroidComposeRule<ComponentActivity>()

    private lateinit var state: FocalHandoffState
    private var target by mutableStateOf<Rect?>(null)
    private var window by mutableStateOf(IntSize(360, 640))
    private var taps = 0
    private var backs = 0
    private val from = Rect(10f, 10f, 50f, 50f)
    private val end = Rect(200f, 300f, 240f, 340f)

    private fun show(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ) {
        compose.setContent {
            val info =
                object : WindowInfo {
                    override val isWindowFocused = true
                    override val containerSize get() = window
                }
            CompositionLocalProvider(
                LocalDensity provides Density(1f),
                LocalCosmosTier provides tier,
                LocalUiMotionEnabled provides motion,
                LocalWindowInfo provides info,
            ) {
                state = rememberFocalHandoffState()
                FocalHandoffHost(Modifier.fillMaxSize().testTag("host"), state) {
                    BackHandler { backs++ }
                    Box(Modifier.fillMaxSize().background(Color.White).clickable { taps++ }.testTag("screen"))
                    FocalHandoffTarget("badge") { target }
                }
            }
        }
    }

    private fun fly(
        key: String = "badge",
        color: Color = Color.Red,
        start: Rect = from,
    ) {
        compose.mainClock.autoAdvance = false
        compose.runOnUiThread {
            // The host's place on screen, so that the rectangles below are places inside it.
            state.begin(key, start.translate(origin())) {
                Box(Modifier.size(40.dp).background(color)) { Text("copy") }
            }
        }
        frames(2)
    }

    private fun origin() =
        compose.activity.window.decorView.findViewById<android.view.View>(android.R.id.content).let {
            val place = IntArray(2)
            it.getLocationOnScreen(place)
            androidx.compose.ui.geometry.Offset(place[0].toFloat(), place[1].toFloat())
        }

    private fun arriveAt(rect: Rect) {
        compose.runOnUiThread { target = rect.translate(origin()) }
    }

    private fun frames(count: Int) {
        compose.waitForIdle()
        repeat(count) { compose.mainClock.advanceTimeByFrame() }
        // Lets the view lay out and draw what the frames composed.
        compose.waitForIdle()
    }

    private fun red() = compose.ink("host")

    @Test
    fun theCopyTravelsToTheEndPlaceThenFadesAndLeaves() {
        show()
        arriveAt(end)
        fly()
        assertTrue(state.isCarrying("badge"))
        frames(3)
        val midway = red()
        assertTrue(midway.meanX > 40 && midway.meanX < 215)

        compose.mainClock.advanceTimeBy(160)
        assertEquals(220.0, red().meanX, 2.0)
        assertEquals(320.0, red().meanY, 2.0)

        compose.mainClock.advanceTimeBy(150)
        assertFalse(state.isActive)
        assertTrue(red().isEmpty)
    }

    @Test
    fun itIsOverAfterAboutThreeHundredMilliseconds() {
        show()
        arriveAt(end)
        fly()
        compose.mainClock.advanceTimeBy(250)
        assertTrue(state.isActive)
        compose.mainClock.advanceTimeBy(120)
        assertFalse(state.isActive)
    }

    @Test
    fun itFollowsAnEndPlaceThatMoves() {
        show()
        arriveAt(end)
        fly()
        frames(4)
        arriveAt(Rect(100f, 500f, 140f, 540f))
        compose.mainClock.advanceTimeBy(150)
        assertEquals(120.0, red().meanX, 2.0)
        assertEquals(520.0, red().meanY, 2.0)
    }

    @Test
    fun itScalesToTheEndPlace() {
        show()
        arriveAt(Rect(200f, 300f, 280f, 380f))
        fly()
        compose.mainClock.advanceTimeBy(230)
        val ink = red()
        assertEquals(240.0, ink.meanX, 3.0)
        assertTrue(ink.right - ink.left > 70)
    }

    @Test
    fun withoutAnEndPlaceItWaitsThenFadesWhereItIs() {
        show()
        fly()
        compose.mainClock.advanceTimeBy(100)
        assertTrue(state.isCarrying("badge"))
        assertEquals(30.0, red().meanX, 2.0)
        compose.mainClock.advanceTimeBy(100)
        assertFalse(state.isCarrying("badge"))
        compose.mainClock.advanceTimeBy(150)
        assertFalse(state.isActive)
        assertTrue(red().isEmpty)
    }

    @Test
    fun aNewOneReplacesTheOldOne() {
        show()
        fly()
        fly(color = Color.Blue, start = Rect(100f, 100f, 140f, 140f))
        assertTrue(red().isEmpty)
        assertFalse(compose.ink("host") { it.blue > 0.5f && it.red < 0.5f }.isEmpty)
    }

    @Test
    fun tapsGoThroughFromTheFirstFrameAndTheCopyIsNotRead() {
        show()
        fly(start = Rect(0f, 0f, 360f, 640f))
        compose.onNodeWithText("copy").assertDoesNotExist()
        compose.onNodeWithTag("screen").performClick()
        compose.mainClock.advanceTimeByFrame()
        assertEquals(1, taps)
    }

    @Test
    fun backEndsItAndStillReachesTheScreen() {
        show()
        fly()
        compose.runOnUiThread { compose.activity.onBackPressedDispatcher.onBackPressed() }
        frames(2)
        assertEquals(1, backs)
        assertFalse(state.isCarrying("badge"))
        compose.mainClock.advanceTimeBy(150)
        assertFalse(state.isActive)
    }

    @Test
    fun aChangeOfTheWindowEndsIt() {
        show()
        arriveAt(end)
        fly()
        compose.runOnUiThread { window = IntSize(640, 360) }
        frames(3)
        assertFalse(state.isCarrying("badge"))
        compose.mainClock.advanceTimeBy(150)
        assertFalse(state.isActive)
    }

    @Test
    fun nothingFliesWithReducedStaticOrNoMotion() {
        show(tier = CosmosTier.REDUCED)
        arriveAt(end)
        fly()
        assertFalse(state.isActive)
        assertTrue(red().isEmpty)
    }

    @Test
    fun nothingFliesWithStaticTier() {
        show(tier = CosmosTier.STATIC)
        fly()
        assertFalse(state.isActive)
    }

    @Test
    fun nothingFliesWithMotionOff() {
        show(motion = false)
        fly()
        assertFalse(state.isActive)
    }

    @Test
    fun aSourceCarriesAPictureToATargetElementThatStaysHiddenMeanwhile() {
        var next by mutableStateOf(false)
        compose.setContent {
            CompositionLocalProvider(LocalDensity provides Density(1f)) {
                state = rememberFocalHandoffState()
                FocalHandoffHost(Modifier.fillMaxSize().testTag("host"), state) {
                    Box(Modifier.fillMaxSize().background(Color.White))
                    if (!next) {
                        val source = rememberFocalHandoffSource()
                        Box(
                            Modifier
                                .offset(10.dp, 10.dp)
                                .focalHandoffSource(source)
                                .size(40.dp)
                                .background(Color.Red)
                                .testTag("source")
                                .clickable {
                                    source.begin("badge")
                                    next = true
                                },
                        )
                    } else {
                        Box(Modifier.offset(200.dp, 300.dp).focalHandoffTarget("badge").size(40.dp).background(Color.Red))
                    }
                }
            }
        }
        // Draws the element once, as a phone has before anyone can tap it.
        red()
        compose.mainClock.autoAdvance = false
        compose.onNodeWithTag("source").performClick()
        frames(4)

        assertTrue(state.isCarrying("badge"))
        // Only the copy is red: the element at the end is hidden until it arrives.
        val midway = red()
        assertTrue(midway.right - midway.left <= 41)
        assertTrue(midway.meanX < 215)

        compose.mainClock.advanceTimeBy(1000)
        assertFalse(state.isActive)
        assertEquals(220.0, red().meanX, 1.0)
    }

    @Test
    fun aSlowFrameTakesOnlyAPartOfTheWay() {
        val ms = 1_000_000L
        val time = SeenTime(1_000 * ms)
        assertEquals(16 * ms, time.advanceTo(1_016 * ms))
        // The next screen is drawn for the first time: a third of a second without a frame.
        assertEquals(66 * ms, time.advanceTo(1_346 * ms))
        assertEquals(82 * ms, time.advanceTo(1_362 * ms))
    }
}
