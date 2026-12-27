package app.simt.ui.components.instruments

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Composer
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.CompositionTracer
import androidx.compose.runtime.InternalComposeTracingApi
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.unit.dp
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.LifecycleOwner
import androidx.lifecycle.LifecycleRegistry
import androidx.lifecycle.compose.LocalLifecycleOwner
import app.simt.ui.FrameClockHost
import app.simt.ui.changedPixels
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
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

@OptIn(InternalComposeTracingApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class RadarScopeTest {
    private val hosts = ArrayList<FrameClockHost>()
    private var compositions = 0
    private var measures = 0
    private var placements = 0

    @After
    fun close() {
        Composer.setTracer(null)
        hosts.forEach { it.close() }
    }

    private fun show(
        motionScale: Float = 1f,
        content: @Composable () -> Unit,
    ): FrameClockHost =
        FrameClockHost(motionScale).also {
            hosts.add(it)
            it.show(content)
            it.frames(2)
        }

    @Composable
    private fun Scope(isSweeping: Boolean = true) {
        RadarScope(
            isSweeping = isSweeping,
            modifier = Modifier.counted().size(200.dp),
            ringRadiusFractions = listOf(0.3f, 0.6f),
            sweepColor = Color.Red,
        ) {
            Box(Modifier.counted().size(8.dp))
        }
    }

    private fun Modifier.counted() =
        layout { measurable, constraints ->
            measures++
            val placeable = measurable.measure(constraints)
            layout(placeable.width, placeable.height) {
                placements++
                placeable.place(0, 0)
            }
        }

    @Test
    fun aTurnComposesAndLaysOutNothing() {
        Composer.setTracer(
            object : CompositionTracer {
                override fun isTraceInProgress() = true

                override fun traceEventStart(
                    key: Int,
                    dirty1: Int,
                    dirty2: Int,
                    info: String,
                ) {
                    compositions++
                }

                override fun traceEventEnd() = Unit
            },
        )
        val host = show { Scope() }
        assertTrue(compositions > 0)
        val before = Triple(compositions, measures, placements)
        val picture = host.picture()

        host.frames(TWO_SECONDS_OF_FRAMES)

        assertTrue(host.asksForFrames)
        assertEquals(before, Triple(compositions, measures, placements))
        assertNotEquals(0, changedPixels(picture, host.picture()))
    }

    @Test
    fun itAsksForNoFrameWithoutASearch() {
        assertFalse(show { Scope(isSweeping = false) }.asksForFrames)
    }

    @Test
    fun itAsksForNoFrameInReducedAndStaticOrWithoutMotion() {
        for (tier in listOf(CosmosTier.REDUCED, CosmosTier.STATIC)) {
            val host = show { CompositionLocalProvider(LocalCosmosTier provides tier) { Scope() } }
            assertFalse("$tier", host.asksForFrames)
        }
        assertFalse(show { CompositionLocalProvider(LocalUiMotionEnabled provides false) { Scope() } }.asksForFrames)
        assertFalse(show(motionScale = 0f) { Scope() }.asksForFrames)
    }

    @Test
    fun itStopsWhileTheAppIsPaused() {
        val owner =
            object : LifecycleOwner {
                val registry = LifecycleRegistry(this)
                override val lifecycle: Lifecycle get() = registry
            }
        owner.registry.currentState = Lifecycle.State.RESUMED
        val host = show { CompositionLocalProvider(LocalLifecycleOwner provides owner) { Scope() } }
        assertTrue(host.asksForFrames)

        owner.registry.handleLifecycleEvent(Lifecycle.Event.ON_PAUSE)
        host.frames(3)
        assertFalse(host.asksForFrames)

        owner.registry.handleLifecycleEvent(Lifecycle.Event.ON_RESUME)
        host.frames(3)
        assertTrue(host.asksForFrames)
    }

    @Test
    fun aSearchThatStandsStillShowsABeam() {
        val still = show { CompositionLocalProvider(LocalUiMotionEnabled provides false) { Scope() } }.picture()
        val idle = show { CompositionLocalProvider(LocalUiMotionEnabled provides false) { Scope(isSweeping = false) } }.picture()

        assertNotEquals(0, changedPixels(still, idle))
    }

    private companion object {
        const val TWO_SECONDS_OF_FRAMES = 125
    }
}
