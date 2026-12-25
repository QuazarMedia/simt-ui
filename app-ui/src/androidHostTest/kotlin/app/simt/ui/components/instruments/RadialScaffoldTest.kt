package app.simt.ui.components.instruments

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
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
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class RadialScaffoldTest {
    @get:Rule
    val compose = createComposeRule()

    private val rotation = mutableFloatStateOf(0f)
    private val label = RadialLabel("L", 0f, TextStyle(color = Color.Red, fontSize = 32.sp))

    @Test
    fun aTurnComposesAndMeasuresNothing() {
        var compositions = 0
        var measures = 0

        fun Modifier.counted() =
            layout { measurable, constraints ->
                measures++
                val placeable = measurable.measure(constraints)
                layout(placeable.width, placeable.height) { placeable.place(0, 0) }
            }
        compose.setContent {
            SideEffect { compositions++ }
            RadialScaffold(
                rotationDegrees = { rotation.floatValue },
                modifier = Modifier.counted().size(200.dp),
                ticks = listOf(RadialTicks(30f, 1f, 2.dp, Color.Blue)),
                labels = listOf(label),
            ) {
                SideEffect { compositions++ }
                Box(Modifier.radialPosition({ 0f }, { 0.5f }).counted().size(20.dp))
            }
        }
        compose.waitForIdle()
        val composed = compositions
        val measured = measures

        rotation.floatValue = 135f
        compose.waitForIdle()

        assertTrue(composed > 0 && measured > 0)
        assertEquals(composed, compositions)
        assertEquals(measured, measures)
    }

    @Test
    fun labelsTurnWithTheRingAndStayUpright() {
        setLabelDial(LayoutDirection.Ltr)

        assertUprightL(0f, expectedX = 100f, expectedY = 20f)
        assertUprightL(90f, expectedX = 180f, expectedY = 100f)
        assertUprightL(180f, expectedX = 100f, expectedY = 180f)
        assertUprightL(270f, expectedX = 20f, expectedY = 100f)
    }

    @Test
    fun rightToLeftDoesNotMirror() {
        setLabelDial(LayoutDirection.Rtl)

        assertUprightL(90f, expectedX = 180f, expectedY = 100f)
    }

    @Test
    fun labelsThatAreNotUprightTurnWithTheRing() {
        setLabelDial(LayoutDirection.Ltr, upright = false)
        rotation.floatValue = 180f

        // Upside down, the foot of the L is on top.
        val ink = ink()
        assertTrue(ink.meanY < ink.middleY)
    }

    @Test
    fun ticksTurnWithTheRing() {
        compose.setContent {
            RadialScaffold(
                rotationDegrees = { rotation.floatValue },
                modifier = Modifier.size(200.dp).testTag("dial"),
                ticks = listOf(RadialTicks(360f, 0.9f, 4.dp, Color.Red)),
            )
        }

        assertEquals(10f, ink().meanY, 1f)
        rotation.floatValue = 90f
        assertEquals(190f, ink().meanX, 1f)
    }

    @Test
    fun aMarkSitsAtItsAngleAndFollowsTheRing() {
        val angle = mutableFloatStateOf(90f)
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides LayoutDirection.Rtl) {
                RadialScaffold({ rotation.floatValue }, Modifier.size(200.dp)) {
                    Box(Modifier.radialPosition({ angle.floatValue }, { 0.5f }).testTag("mark").size(20.dp))
                    Box(Modifier.testTag("middle").size(20.dp))
                }
            }
        }

        assertBounds("mark", left = 140f, top = 90f)
        assertBounds("middle", left = 90f, top = 90f)
        rotation.floatValue = 90f
        assertBounds("mark", left = 90f, top = 140f)
        angle.floatValue = 180f
        assertBounds("mark", left = 40f, top = 90f)
    }

    @Test
    fun aSlowTurnMovesAMarkByLessThanAPixelAndTapsFollowIt() {
        var taps = 0
        compose.setContent {
            RadialScaffold({ rotation.floatValue }, Modifier.size(200.dp)) {
                Box(Modifier.radialPosition({ 0f }, { 0.5f }).testTag("mark").size(20.dp).clickable { taps++ })
            }
        }
        val before = compose.onNodeWithTag("mark").fetchSemanticsNode().positionInRoot.x

        rotation.floatValue = 0.2f
        val moved = compose.onNodeWithTag("mark").fetchSemanticsNode().positionInRoot.x - before
        assertTrue("moved $moved", moved > 0f && moved < 1f)

        rotation.floatValue = 90f
        compose.onNodeWithTag("mark").performClick()
        assertEquals(1, taps)
    }

    @Test
    fun ticksAndLabelsSayNothingAndEmptyListsDrawNothing() {
        compose.setContent {
            Column {
                RadialScaffold({ 0f }, Modifier.size(200.dp).testTag("dial").background(Color.White))
                RadialScaffold({ 0f }, Modifier.size(200.dp), labels = listOf(label))
            }
        }

        compose.onNodeWithText("L").assertDoesNotExist()
        compose.onNodeWithTag("dial").captureToImage().toPixelMap().let { pixels ->
            for (x in 0 until pixels.width) for (y in 0 until pixels.height) assertEquals(Color.White, pixels[x, y])
        }
    }

    @Test
    fun aZeroSizeDoesNotCrash() {
        compose.setContent {
            RadialScaffold(
                rotationDegrees = { 45f },
                modifier = Modifier.size(0.dp).testTag("dial"),
                ticks = listOf(RadialTicks(6f, 1f, 2.dp, Color.Blue, haloRadius = 4.dp, length = 6.dp)),
                labels = listOf(label),
            ) {
                Box(Modifier.radialPosition({ 0f }, { 1f }).size(20.dp))
            }
        }

        compose.waitForIdle()
        compose.onNodeWithTag("dial").assertExists()
    }

    private fun setLabelDial(
        direction: LayoutDirection,
        upright: Boolean = true,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                RadialScaffold(
                    rotationDegrees = { rotation.floatValue },
                    modifier = Modifier.size(200.dp).testTag("dial").background(Color.White),
                    labels = listOf(label),
                    uprightLabels = upright,
                )
            }
        }
    }

    private fun assertUprightL(
        degrees: Float,
        expectedX: Float,
        expectedY: Float,
    ) {
        rotation.floatValue = degrees
        val ink = ink()
        assertEquals("x at $degrees", expectedX, ink.middleX, 10f)
        assertEquals("y at $degrees", expectedY, ink.middleY, 10f)
        // An upright L has most of its ink low and to the left.
        assertTrue("feet at $degrees", ink.meanY > ink.middleY && ink.meanX < ink.middleX)
    }

    private class Ink(
        val meanX: Float,
        val meanY: Float,
        val middleX: Float,
        val middleY: Float,
    )

    /** Where the red pixels of the dial are. */
    private fun ink(): Ink {
        compose.waitForIdle()
        val pixels = compose.onNodeWithTag("dial").captureToImage().toPixelMap()
        val xs = ArrayList<Int>()
        val ys = ArrayList<Int>()
        for (x in 0 until pixels.width) {
            for (y in 0 until pixels.height) {
                val pixel = pixels[x, y]
                if (pixel.alpha > 0.5f && pixel.red > 0.5f && pixel.green < 0.5f && pixel.blue < 0.5f) {
                    xs.add(x)
                    ys.add(y)
                }
            }
        }
        assertTrue("no ink", xs.isNotEmpty())
        return Ink(
            meanX = xs.average().toFloat() + 0.5f,
            meanY = ys.average().toFloat() + 0.5f,
            middleX = (xs.min() + xs.max() + 1) / 2f,
            middleY = (ys.min() + ys.max() + 1) / 2f,
        )
    }

    private fun assertBounds(
        tag: String,
        left: Float,
        top: Float,
    ) {
        compose.waitForIdle()
        val bounds = compose.onNodeWithTag(tag).getUnclippedBoundsInRoot()
        assertEquals("$tag left", left, bounds.left.value, 1f)
        assertEquals("$tag top", top, bounds.top.value, 1f)
        assertEquals("$tag width", 20f, (bounds.right - bounds.left).value, 1f)
    }
}
