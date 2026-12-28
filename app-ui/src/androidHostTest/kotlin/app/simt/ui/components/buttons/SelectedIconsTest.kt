package app.simt.ui.components.buttons

import androidx.compose.foundation.layout.Column
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.Density
import app.simt.ui.components.forms.AppMultiChoice
import app.simt.ui.components.forms.AppMultiChoiceIconDisplay
import app.simt.ui.components.forms.AppMultiChoiceOption
import app.simt.ui.components.forms.rememberAppMultiChoiceState
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.abs

private const val DENSITY = 4f

// More than the gradient behind a lock changes over a few dp, and less than a tint.
private const val SHADE = 0.03f

/** A control that is on draws the selected drawing: closed, with its tint. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w320dp-h640dp-mdpi")
class SelectedIconsTest {
    @get:Rule
    val compose = createComposeRule()

    private fun show(content: @Composable () -> Unit) {
        compose.setContent {
            CompositionLocalProvider(LocalDensity provides Density(DENSITY)) {
                MaterialTheme { content() }
            }
        }
    }

    /**
     * Whether the icon of [iconDp] in the middle of the button paints at [point] of its 24 unit
     * grid, a place that only its tint reaches. [bare] is a place nearby that nothing paints: one
     * close to [point], so that a gradient behind the icon does not count.
     */
    private fun isTinted(
        point: Offset,
        bare: Offset = Offset(12f, -5f),
        iconDp: Float = 24f,
    ): Boolean {
        val image = compose.onNode(hasClickAction()).captureToImage()
        val pixels = image.toPixelMap()

        fun at(grid: Offset) =
            pixels[
                (image.width / 2f + (grid.x - 12f) / 24f * iconDp * DENSITY).toInt(),
                (image.height / 2f + (grid.y - 12f) / 24f * iconDp * DENSITY).toInt(),
            ]
        val inside = at(point)
        val outside = at(bare)
        return maxOf(abs(inside.red - outside.red), abs(inside.green - outside.green), abs(inside.blue - outside.blue)) > SHADE
    }

    @Test
    fun theFavouriteStarIsTheSelectedDrawing() {
        show { FavoriteToggleButton(isFavorite = true, onToggle = {}) }
        assertEquals(true, isTinted(Offset(12f, 13f), iconDp = 26.4f))
    }

    @Test
    fun theStarThatIsNoFavouriteIsOpen() {
        show { FavoriteToggleButton(isFavorite = false, onToggle = {}) }
        assertEquals(false, isTinted(Offset(12f, 13f)))
    }

    @Test
    fun theEyeOfAVisibleThingIsTheSelectedDrawing() {
        show { VisibilityToggleButton(isVisible = true, onToggle = {}) }
        assertEquals(true, isTinted(Offset(6f, 12f)))
    }

    @Test
    fun theLockedLockIsTheSelectedDrawing() {
        show { LockButton(isLocked = true, onClick = {}) }
        assertEquals(true, isTinted(Offset(8f, 15f), bare = Offset(12f, 6f), iconDp = 26.4f))
    }

    @Test
    fun theOpenLockHasNoTint() {
        show { LockButton(isLocked = false, onClick = {}) }
        assertEquals(false, isTinted(Offset(9f, 15f), bare = Offset(6.75f, 6f)))
    }

    @Test
    fun aSelectedChipWithoutItsOwnIconShowsTheSelectedCheck() {
        show {
            Column {
                listOf("fallback" to null, "selected" to SimtIcons.Selected.CheckCircle, "rest" to SimtIcons.CheckCircle).forEach { (tag, icon) ->
                    AppMultiChoice(
                        options = listOf(AppMultiChoiceOption(value = 1, label = "Day", icon = icon)),
                        state = rememberAppMultiChoiceState(setOf(1)),
                        modifier = Modifier.testTag(tag),
                        iconDisplay = AppMultiChoiceIconDisplay.WhenSelected,
                    )
                }
            }
        }

        fun picture(tag: String): List<Any> {
            val pixels = compose.onNodeWithTag(tag).captureToImage().toPixelMap()
            return (0 until pixels.height).flatMap { y -> (0 until pixels.width).map { x -> pixels[x, y] } }
        }
        assertEquals(picture("selected"), picture("fallback"))
        assertNotEquals(picture("rest"), picture("fallback"))
    }
}
