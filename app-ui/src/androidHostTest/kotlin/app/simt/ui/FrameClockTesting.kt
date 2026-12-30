package app.simt.ui

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.RenderNode
import android.os.Looper
import androidx.activity.ComponentActivity
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.BroadcastFrameClock
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Recomposer
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.MotionDurationScale
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.ComposeView
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.cancel
import kotlinx.coroutines.launch
import org.junit.Assert.assertEquals
import org.robolectric.Robolectric
import org.robolectric.Shadows.shadowOf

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

    /**
     * Draws as a window does, on a hardware canvas: only what was invalidated is recorded again.
     * [picture] draws everything every time.
     */
    fun record() {
        val node = RenderNode("host")
        node.setPosition(0, 0, view.width, view.height)
        view.draw(node.beginRecording())
        node.endRecording()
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
