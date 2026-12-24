package app.simt.ui.components.instruments

import org.junit.Assert.assertEquals
import org.junit.Test

class RadialGeometryTest {
    @Test
    fun anglesRunClockwiseFromTheTop() {
        assertOffset(0f, 0f, -10f)
        assertOffset(90f, 10f, 0f)
        assertOffset(180f, 0f, 10f)
        assertOffset(270f, -10f, 0f)
        assertOffset(-90f, -10f, 0f)
        assertOffset(450f, 10f, 0f)
    }

    @Test
    fun aStrongerSetIsLeftFree() {
        val angles = radialTickAngles(stepDegrees = 6f, skipEveryDegrees = 30f)

        assertEquals(48, angles.size)
        assertEquals(listOf(6f, 12f, 18f, 24f, 36f), angles.take(5))
        assertEquals(12, radialTickAngles(stepDegrees = 30f, skipEveryDegrees = null).size)
    }

    private fun assertOffset(
        angle: Float,
        x: Float,
        y: Float,
    ) {
        val offset = radialOffset(angle, 10f)
        assertEquals("x at $angle", x, offset.x, 0.001f)
        assertEquals("y at $angle", y, offset.y, 0.001f)
    }
}
