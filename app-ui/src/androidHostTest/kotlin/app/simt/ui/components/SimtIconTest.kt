package app.simt.ui.components

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.path
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

// Large enough for the two line widths to differ by whole pixels.
private const val DENSITY = 4f

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w320dp-h640dp-mdpi")
class SimtIconTest {
    @get:Rule
    val compose = createComposeRule()

    private fun show(content: @Composable () -> Unit) {
        compose.setContent {
            CompositionLocalProvider(LocalDensity provides Density(DENSITY)) {
                MaterialTheme { Column { content() } }
            }
        }
    }

    /** How much of its box the icon under [tag] paints, against the colour of the box's corner. */
    private fun ink(tag: String): Int {
        val pixels = compose.onNodeWithTag(tag).captureToImage().toPixelMap()
        val background = pixels[0, 0]
        return (0 until pixels.height).sumOf { y -> (0 until pixels.width).count { x -> pixels[x, y] != background } }
    }

    @Test
    fun theIconMeasuresAtTheSizeAskedInsideTheModifierPadding() {
        val plain = ImageVector.Builder("Square", 24.dp, 24.dp, 24f, 24f).apply { path { horizontalLineTo(24f) } }.build()
        show {
            SimtIcon(SimtIcons.Trash, "Default", Modifier.testTag("default"))
            SimtIcon(SimtIcons.Trash, "Small", Modifier.testTag("small"), size = 16.dp)
            SimtIcon(plain, "Other", Modifier.testTag("other"), size = 40.dp)
            SimtIcon(SimtIcons.Trash, "Padded", Modifier.testTag("padded").padding(4.dp), size = 18.dp)
        }

        fun measures(
            tag: String,
            side: Dp,
        ) {
            compose.onNodeWithTag(tag).assertWidthIsEqualTo(side).assertHeightIsEqualTo(side)
        }
        measures("default", 24.dp)
        measures("small", 16.dp)
        measures("other", 40.dp)
        measures("padded", 26.dp)
        compose.onNodeWithContentDescription("Small").assertExists()
    }

    @Test
    fun onlyBelowTwentyDpIsTheLineHeavier() {
        val sizes = listOf(16.dp, 20.dp, 24.dp)
        show {
            sizes.forEach { size ->
                SimtIcon(SimtIcons.Minus, null, Modifier.testTag("sized $size"), size = size, tint = Color.Black)
                Icon(SimtIcons.Minus, null, Modifier.testTag("regular $size").size(size), tint = Color.Black)
            }
        }

        val (small, normal) = sizes.partition { it < 20.dp }
        small.forEach { assertTrue("$it", ink("sized $it") > ink("regular $it")) }
        normal.forEach { assertEquals("$it", ink("regular $it"), ink("sized $it")) }
    }
}
