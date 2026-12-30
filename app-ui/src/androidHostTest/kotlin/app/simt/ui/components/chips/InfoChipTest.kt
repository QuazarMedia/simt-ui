package app.simt.ui.components.chips

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertHasNoClickAction
import androidx.compose.ui.test.assertTextEquals
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class InfoChipTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun itInformsInOneNodeAndTakesNoClickOrRole() {
        compose.setContent {
            MaterialTheme {
                InfoChip(
                    text = "Camera",
                    modifier = Modifier.testTag("chip").semantics { stateDescription = "Off" },
                    icon = SimtIcons.Info,
                    isMuted = true,
                )
            }
        }
        val chip = compose.onNodeWithTag("chip").assertTextEquals("Camera").assertHasNoClickAction()
        val spoken = chip.fetchSemanticsNode().config
        assertEquals("Off", spoken[SemanticsProperties.StateDescription])
        assertTrue(SemanticsProperties.Role !in spoken)
        assertTrue(chip.getBoundsInRoot().height < 48.dp)
    }

    @Test
    fun aMutedChipIsNotFilled() {
        var isMuted by mutableStateOf(false)
        val scheme = lightColorScheme(surface = Color.White, surfaceContainerHighest = Color.LightGray)
        compose.setContent {
            MaterialTheme(colorScheme = scheme) {
                Box(Modifier.background(scheme.surface)) {
                    InfoChip("Height", Modifier.testTag("chip"), isMuted = isMuted)
                }
            }
        }
        val filled = besideTheText()
        isMuted = true
        compose.waitForIdle()
        assertNotEquals(filled, besideTheText())
        assertEquals(scheme.surface, besideTheText())
    }

    @Test
    fun itsTextReadsInEveryTheme() {
        var scheme by mutableStateOf(lightColorScheme())
        var isMuted by mutableStateOf(false)
        compose.setContent {
            MaterialTheme(colorScheme = scheme) { InfoChip("Gps", isMuted = isMuted) }
        }
        for ((name, theme) in themes()) {
            for (muted in listOf(false, true)) {
                scheme = theme
                isMuted = muted
                compose.waitForIdle()
                val text = if (muted) theme.onSurfaceVariant else theme.onSurface
                val behind = if (muted) theme.surface else theme.surfaceContainerHighest.compositeOver(theme.surface)
                val ratio = contrast(text.compositeOver(behind), behind)
                assertTrue("$name muted=$muted: $ratio", ratio >= 4.5f)
            }
        }
    }

    /** A pixel inside the chip, between its border and its words. */
    private fun besideTheText(): Color {
        val pixels = compose.onNodeWithTag("chip").captureToImage().toPixelMap()
        return pixels[(4 * compose.density.density).toInt(), pixels.height / 2]
    }

    private fun themes(): Map<String, ColorScheme> =
        mapOf(
            "light" to lightColorScheme(),
            "dark" to darkColorScheme(),
            "red on black" to redScheme(darkColorScheme(), surface = Color(0xFF1A0000), filled = Color(0xFF330000), ink = Color(0xFFFFCCCC)),
            "black on red" to redScheme(lightColorScheme(), surface = Color(0xFFFF0000), filled = Color(0xFFEE0000), ink = Color.Black),
        )

    private fun redScheme(
        base: ColorScheme,
        surface: Color,
        filled: Color,
        ink: Color,
    ) = base.copy(surface = surface, surfaceContainerHighest = filled, onSurface = ink, onSurfaceVariant = ink)

    private fun contrast(
        first: Color,
        second: Color,
    ): Float {
        val (darker, lighter) = listOf(first.luminance(), second.luminance()).sorted()
        return (lighter + 0.05f) / (darker + 0.05f)
    }
}
