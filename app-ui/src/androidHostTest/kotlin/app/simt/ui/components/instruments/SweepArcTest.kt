package app.simt.ui.components.instruments

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.unit.LayoutDirection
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
class SweepArcTest {
    @get:Rule
    val compose = createComposeRule()

    private val start = mutableFloatStateOf(0f)
    private val sweep = mutableFloatStateOf(90f)

    private fun show(
        fraction: Float = 0.9f,
        track: Color = Color.Transparent,
        direction: LayoutDirection = LayoutDirection.Ltr,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                SweepArc(
                    startDegrees = { start.floatValue },
                    sweepDegrees = { sweep.floatValue },
                    modifier = Modifier.size(200.dp).testTag("arc").background(Color.White),
                    radiusFraction = fraction,
                    strokeWidth = 8.dp,
                    color = Color.Red,
                    trackColor = track,
                )
            }
        }
    }

    // The arc's middle line has a radius of 90, so these are the points at 0, 90, 180 and 270 degrees.
    private fun painted(): List<Boolean> {
        compose.waitForIdle()
        val ink = compose.ink("arc")
        val diagonal = 64
        return listOf(
            ink.has(100 + diagonal, 100 - diagonal),
            ink.has(100 + diagonal, 100 + diagonal),
            ink.has(100 - diagonal, 100 + diagonal),
            ink.has(100 - diagonal, 100 - diagonal),
        )
    }

    @Test
    fun itRunsClockwiseFromTheTop() {
        show()
        assertEquals(listOf(true, false, false, false), painted())
        sweep.floatValue = 180f
        assertEquals(listOf(true, true, false, false), painted())
        start.floatValue = 90f
        assertEquals(listOf(false, true, true, false), painted())
    }

    @Test
    fun aNegativeSweepRunsCounterClockwiseAndRightToLeftDoesNotMirror() {
        sweep.floatValue = -90f
        show(direction = LayoutDirection.Rtl)

        assertEquals(listOf(false, false, false, true), painted())
    }

    @Test
    fun noValueAndNoSweepDrawNothing() {
        show()
        for (value in listOf(Float.NaN, Float.POSITIVE_INFINITY, 0f)) {
            sweep.floatValue = value
            compose.waitForIdle()
            assertTrue("$value", compose.ink("arc").isEmpty)
        }
        sweep.floatValue = 90f
        start.floatValue = Float.NaN
        compose.waitForIdle()
        assertTrue(compose.ink("arc").isEmpty)
    }

    @Test
    fun aSweepPastAFullTurnIsOneCircle() {
        sweep.floatValue = 900f
        show()

        assertEquals(listOf(true, true, true, true), painted())
    }

    @Test
    fun theTrackIsTheWholeCircleAndStaysWithoutAValue() {
        sweep.floatValue = Float.NaN
        show(track = Color.Red)

        assertEquals(listOf(true, true, true, true), painted())
    }

    @Test
    fun theCapsAreRoundAndTheRadiusIsAFractionOfTheInstrument() {
        show(fraction = 0.5f)
        compose.waitForIdle()
        val ink = compose.ink("arc")

        // The top of the arc is at y 50 and its cap reaches past its start by half the stroke.
        assertTrue("${ink.top}", ink.top in 45..47)
        assertTrue("${ink.left}", ink.left in 95..97)
        assertFalse(ink.has(95, 45))
    }

    @Test
    fun aNewValueComposesAndMeasuresNothing() {
        var compositions = 0
        var measures = 0
        compose.setContent {
            SideEffect { compositions++ }
            SweepArc(
                startDegrees = { start.floatValue },
                sweepDegrees = { sweep.floatValue },
                modifier =
                    Modifier
                        .layout { measurable, constraints ->
                            measures++
                            val placeable = measurable.measure(constraints)
                            layout(placeable.width, placeable.height) { placeable.place(0, 0) }
                        }.size(200.dp),
                color = Color.Red,
            )
        }
        compose.waitForIdle()
        val composed = compositions
        val measured = measures

        start.floatValue = 30f
        sweep.floatValue = -120f
        compose.waitForIdle()

        assertEquals(composed, compositions)
        assertEquals(measured, measures)
    }

    @Test
    fun itFillsAnInstrument() {
        compose.setContent {
            RadialScaffold({ 0f }, Modifier.size(200.dp).testTag("arc").background(Color.White)) {
                SweepArc({ start.floatValue }, { sweep.floatValue }, Modifier.fillMaxSize(), 0.9f, 8.dp, Color.Red)
                Box(Modifier.size(1.dp))
            }
        }

        assertEquals(listOf(true, false, false, false), painted())
    }
}
