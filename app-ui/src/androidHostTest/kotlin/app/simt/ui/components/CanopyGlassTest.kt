package app.simt.ui.components

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.size
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val ALPHA = 0.5f

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class CanopyGlassTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun aLightPanelIsSolidSurface() {
        val colorScheme = lightColorScheme()

        assertEquals(colorScheme.surface, panelOverBlack(colorScheme))
    }

    @Test
    fun aDarkPanelLetsTheGroundThrough() {
        val colorScheme = darkColorScheme(surface = Color.White)

        val expected = colorScheme.surface.copy(alpha = ALPHA).compositeOver(Color.Black)
        assertEquals(expected.red, panelOverBlack(colorScheme).red, 1f / 255f)
    }

    /** The colour in the middle of a panel that lies over a black ground. */
    private fun panelOverBlack(colorScheme: ColorScheme): Color {
        compose.setContent {
            MaterialTheme(colorScheme = colorScheme) {
                Box(Modifier.size(100.dp).background(Color.Black).testTag("ground")) {
                    Box(Modifier.fillMaxSize().canopyGlass(surfaceAlpha = ALPHA, borderAlpha = 0f))
                }
            }
        }
        val pixels = compose.onNodeWithTag("ground").captureToImage().toPixelMap()
        return pixels[pixels.width / 2, pixels.height / 2]
    }
}
