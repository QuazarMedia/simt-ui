package app.simt.ui.components.instruments

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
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
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class LightBeamTest {
    @get:Rule
    val compose = createComposeRule()

    private var start by mutableStateOf(Offset(100f, 100f))
    private var end by mutableStateOf(Offset(100f, 20f))
    private val flow = mutableFloatStateOf(Float.NaN)

    private fun show(
        startWidth: Dp = 20.dp,
        endWidth: Dp = startWidth,
        endAlpha: Float = 1f,
        isSoft: Boolean = true,
        pulses: Int = 1,
        color: Color = Color.Red,
        pulseColor: Color = color,
    ) {
        compose.setContent {
            val beam = rememberLightBeam(color, startWidth, endWidth, endAlpha = endAlpha, isSoft = isSoft, pulses = pulses, pulseColor = pulseColor)
            Canvas(Modifier.size(200.dp).testTag("beam").background(Color.White)) {
                drawLightBeam(beam, start, end, flow = flow.floatValue)
            }
        }
    }

    private fun core() = compose.ink("beam")

    /** Every pixel the light reaches, however weak. */
    private fun light() = compose.ink("beam") { it.green < 0.98f }

    @Test
    fun itJoinsItsTwoPointsInEveryDirection() {
        show()
        core().let { up ->
            assertTrue(up.has(100, 60))
            assertEquals(listOf(20, 99), listOf(up.top, up.bottom))
        }
        end = Offset(180f, 100f)
        core().let { right ->
            assertTrue(right.has(140, 100))
            assertEquals(listOf(100, 179), listOf(right.left, right.right))
        }
        start = Offset(40f, 40f)
        end = Offset(160f, 160f)
        assertTrue(core().has(100, 100))
        assertFalse(light().has(100, 60))
    }

    @Test
    fun itGetsWiderAndWeakerOnItsWay() {
        show(startWidth = 8.dp, endWidth = 60.dp, endAlpha = 0f)
        val lit = light()
        val widthAt = { y: Int -> lit.points.count { it.second == y } }
        assertTrue("near ${widthAt(95)}, far ${widthAt(50)}", widthAt(50) > widthAt(95) + 15)
        assertTrue(core().has(100, 95))
        assertFalse(core().has(100, 25))
    }

    @Test
    fun aSolidBeamHasNoGlow() {
        show(isSoft = false)
        val solid = light()
        assertEquals(6, solid.right - solid.left + 1)
        assertTrue(solid.points.all { it in core().points })
    }

    @Test
    fun nothingIsDrawnWithoutAWay() {
        show()
        end = start
        assertTrue(light().isEmpty)
        end = Offset(Float.NaN, 20f)
        assertTrue(light().isEmpty)
    }

    @Test
    fun itsLightsTravelToTheEndAndAreAbsentWithoutAFlow() {
        show(startWidth = 4.dp, pulseColor = Color.Blue)
        val pulse = { compose.ink("beam") { it.blue > it.red + 0.1f } }
        assertTrue(pulse().isEmpty)
        flow.floatValue = 0.4f
        val first = pulse().meanY
        assertEquals(68.0, first, 1.5)
        flow.floatValue = 0.6f
        assertEquals(52.0, pulse().meanY, 1.5)
        // It starts again where it ended, without a jump of light.
        flow.floatValue = 1f
        assertTrue(pulse().isEmpty)
    }
}
