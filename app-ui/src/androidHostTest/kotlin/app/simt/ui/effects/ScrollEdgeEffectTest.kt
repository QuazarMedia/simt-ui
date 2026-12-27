package app.simt.ui.effects

import android.graphics.Bitmap
import android.graphics.Canvas
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyListState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.BroadcastFrameClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.Recomposer
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.ComposeView
import androidx.compose.ui.unit.dp
import app.simt.ui.components.WindowedList
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.Robolectric
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

/** Composes on its own frame clock, so that "asks for a frame" can be read off it. */
internal class FrameClockHost(
    private val motionScale: Float = 1f,
) {
    private val clock = BroadcastFrameClock()
    private val scope =
        CoroutineScope(
            Dispatchers.Main + clock +
                object : MotionDurationScale {
                    override val scaleFactor = motionScale
                },
        )
    private var frameNanos = 0L
    private lateinit var view: ComposeView

    val asksForFrames: Boolean get() = clock.hasAwaiters

    fun show(content: @Composable () -> Unit) {
        val activity = Robolectric.buildActivity(ComponentActivity::class.java).setup().get()
        val recomposer = Recomposer(scope.coroutineContext)
        scope.launch(start = CoroutineStart.UNDISPATCHED) { recomposer.runRecomposeAndApplyChanges() }
        view = ComposeView(activity)
        view.setParentCompositionContext(recomposer)
        view.setContent { MaterialTheme { content() } }
        activity.setContentView(view)
        idle()
    }

    /** Sends [count] frames, each [stepMillis] after the one before. */
    fun frames(
        count: Int,
        stepMillis: Long = 16,
    ) {
        repeat(count) {
            Snapshot.sendApplyNotifications()
            idle()
            frameNanos += stepMillis * 1_000_000
            clock.sendFrame(frameNanos)
            idle()
        }
    }

    fun picture(): PixelMap {
        val bitmap = Bitmap.createBitmap(view.width, view.height, Bitmap.Config.ARGB_8888)
        view.draw(Canvas(bitmap))
        return bitmap.asImageBitmap().toPixelMap()
    }

    fun close() = scope.cancel()

    private fun idle() = shadowOf(Looper.getMainLooper()).idle()
}

internal fun changedPixels(
    first: PixelMap,
    second: PixelMap,
): Int {
    assertEquals(first.width, second.width)
    assertEquals(first.height, second.height)
    var changed = 0
    for (y in 0 until first.height) {
        for (x in 0 until first.width) {
            if (first[x, y] != second[x, y]) changed++
        }
    }
    return changed
}

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ScrollEdgeEffectTest {
    private val host = FrameClockHost()
    private val scroll = ScrollState(0)
    private var motion by mutableStateOf(true)

    @After
    fun tearDown() = host.close()

    @Test
    fun theArrowMovesOnceWhenItAppearsAndThenRests() {
        showList()
        host.frames(PEAK_FRAMES)
        val moving = host.picture()

        host.frames(REST_FRAMES)

        assertFalse("no frame after the one move", host.asksForFrames)
        assertTrue("the list goes on", scroll.canScrollForward)
        assertTrue("moved", changedPixels(moving, host.picture()) > 0)
    }

    @Test
    fun theArrowMovesAgainWhenItAppearsAgain() {
        showList()
        host.frames(PEAK_FRAMES + REST_FRAMES)
        val rest = host.picture()

        scroll.dispatchRawDelta(FAR)
        host.frames(PEAK_FRAMES + REST_FRAMES)
        scroll.dispatchRawDelta(-FAR)
        host.frames(PEAK_FRAMES)
        val moving = host.picture()

        assertTrue("asks for frames again", host.asksForFrames)
        assertTrue("moved", changedPixels(moving, rest) > 0)
        host.frames(REST_FRAMES)
        assertFalse(host.asksForFrames)
        assertEquals(0, changedPixels(rest, host.picture()))
    }

    @Test
    fun withoutUiMotionTheArrowStandsStillAtItsPlaceOfRest() {
        motion = false
        showList()
        host.frames(5)
        val first = host.picture()
        assertFalse(host.asksForFrames)

        host.frames(PEAK_FRAMES)
        assertEquals(0, changedPixels(first, host.picture()))

        motion = true
        host.frames(PEAK_FRAMES + REST_FRAMES)
        assertEquals("the same place of rest as after a move", 0, changedPixels(first, host.picture()))
    }

    @Test
    fun switchingUiMotionOffMidwaySendsTheArrowToItsPlaceOfRest() {
        showList()
        host.frames(PEAK_FRAMES)
        val moving = host.picture()

        motion = false
        host.frames(5)

        assertFalse(host.asksForFrames)
        val stopped = host.picture()
        assertTrue("left the far place", changedPixels(moving, stopped) > 0)
        motion = true
        host.frames(PEAK_FRAMES + REST_FRAMES)
        assertEquals(0, changedPixels(stopped, host.picture()))
    }

    @Test
    fun aWindowedListWithMoreRowsThanFitComesToRest() {
        val list = LazyListState()
        host.show {
            WindowedList(modifier = Modifier.size(240.dp), state = list) {
                items(30) { Text("row $it", Modifier.height(40.dp)) }
            }
        }

        host.frames(PEAK_FRAMES + REST_FRAMES)

        assertTrue(list.canScrollForward)
        assertFalse(host.asksForFrames)
    }

    private fun showList() =
        host.show {
            CompositionLocalProvider(LocalUiMotionEnabled provides motion) {
                ScrollEdgeEffect(state = scroll, orientation = Orientation.Vertical, modifier = Modifier.size(240.dp), fade = false) {
                    Column(Modifier.verticalScroll(scroll)) {
                        repeat(30) { Text("row $it", Modifier.height(40.dp)) }
                    }
                }
            }
        }

    private companion object {
        /** Near the far end of the one move, when the arrow has faded in. */
        const val PEAK_FRAMES = 75

        /** More than the way back takes. */
        const val REST_FRAMES = 150
        const val FAR = 10_000f
    }
}
