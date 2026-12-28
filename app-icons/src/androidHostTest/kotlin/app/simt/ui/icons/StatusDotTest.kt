package app.simt.ui.icons

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.paint
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.LayoutDirection
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.hypot

// Pixels for one unit of the grid.
private const val SCALE = 10
private const val SIDE = 24 * SCALE
private const val WIDTH = SIDE + 80

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class StatusDotTest {
    @get:Rule
    val compose = createComposeRule()

    /** The icon and its dot, in a box wider than the icon, black and red on white. */
    private fun draw(
        icon: ImageVector,
        direction: LayoutDirection,
    ): PixelMap {
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                val painter = rememberVectorPainter(icon)
                Layout(
                    modifier =
                        Modifier
                            .testTag("icon")
                            .simtStatusDot(Color.Red, mirrored = icon.autoMirror)
                            .paint(painter, contentScale = ContentScale.Fit),
                ) { _, _ -> layout(WIDTH, SIDE) {} }
            }
        }
        return compose.onNodeWithTag("icon").captureToImage().toPixelMap()
    }

    /** The dot is centred at [x] units, and nothing of the icon is in the room kept around it. */
    private fun PixelMap.assertDotInItsRoomAt(x: Float) {
        val centreX = (WIDTH - SIDE) / 2 + x * SCALE
        val centreY = 5.64f * SCALE
        var reds = 0
        var sumX = 0f
        var sumY = 0f
        var intruders = 0
        for (column in 0 until width) {
            for (row in 0 until height) {
                val pixel = this[column, row]
                if (pixel.green > 0.5f) continue
                if (pixel.red > 0.5f) {
                    reds++
                    sumX += column + 0.5f
                    sumY += row + 0.5f
                } else if (hypot(column + 0.5f - centreX, row + 0.5f - centreY) < 2.5f * SCALE) {
                    intruders++
                }
            }
        }
        assertEquals("dot x", centreX, sumX / reds, 1f)
        assertEquals("dot y", centreY, sumY / reds, 1f)
        assertEquals("dot area", Math.PI.toFloat() * 22.5f * 22.5f, reds.toFloat(), 120f)
        assertEquals("pixels of the icon around the dot", 0, intruders)
    }

    @Test
    fun theDotSitsInItsRoomFromLeftToRight() {
        draw(SimtIcons.Status.Send, LayoutDirection.Ltr).assertDotInItsRoomAt(18.36f)
    }

    @Test
    fun theDotCrossesOverWithAnIconThatMirrors() {
        draw(SimtIcons.Status.Send, LayoutDirection.Rtl).assertDotInItsRoomAt(24 - 18.36f)
    }

    @Test
    fun theDotStaysPutOverAnIconThatDoesNotMirror() {
        draw(SimtIcons.Status.Bell, LayoutDirection.Rtl).assertDotInItsRoomAt(18.36f)
    }
}
