package app.simt.ui.components.layout

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import app.simt.ui.components.toasts.ToastSurface
import app.simt.ui.icons.SimtIcons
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
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class EmptyStateAndUndoTest {
    @get:Rule
    val compose = createComposeRule()

    private var calls = 0

    @Test
    fun emptyStateShowsWordsAndRunsItsLabelledAction() {
        compose.setContent {
            MaterialTheme {
                EmptyState(
                    icon = SimtIcons.Plus,
                    title = "Nothing yet",
                    hint = "Add one",
                    action = EmptyStateAction({ calls++ }, SimtIcons.Plus, "Add a record", "Add"),
                )
            }
        }
        compose.onNodeWithText("Nothing yet").assertIsDisplayed()
        compose.onNodeWithText("Add one").assertIsDisplayed()
        compose.onNodeWithText("Add").assertHasClickAction().performClick()
        compose.runOnIdle { assertEquals(1, calls) }
    }

    @Test
    fun anActionWithoutLabelIsAnIconButtonAndCanBeOff() {
        compose.setContent {
            MaterialTheme {
                EmptyState(
                    icon = SimtIcons.Plus,
                    title = "Nothing yet",
                    action = EmptyStateAction({ calls++ }, SimtIcons.Plus, "Add a record", enabled = false),
                )
            }
        }
        compose.onNodeWithContentDescription("Add a record").assertHeightIsAtLeast(48.dp).assertIsNotEnabled()
    }

    @Test
    fun undoIsAnnouncedPolitelyAndStaysUntilTheCallerRemovesIt() {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme { UndoSnackbar("Removed", "Undo", { calls++ }) }
        }
        compose.mainClock.advanceTimeBy(UNDO_MINIMUM_MILLIS * 10)
        compose
            .onNode(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
            .assertExists()
        compose.onNodeWithText("Removed").assertExists()
        compose.onNodeWithText("Undo").assertHasClickAction().assertHeightIsAtLeast(48.dp).performClick()
        compose.mainClock.advanceTimeByFrame()
        assertEquals(1, calls)
    }

    @Test
    @Config(qualifiers = "w320dp-h640dp")
    fun aLongUndoMessageLeavesTheButtonInReachAtLargeText() {
        val message = "Deleted The Great Andromeda Galaxy and its companions"
        compose.setContent {
            val density = LocalDensity.current.density
            CompositionLocalProvider(LocalDensity provides Density(density, fontScale = 2f)) {
                MaterialTheme { UndoSnackbar(message, "Undo", { calls++ }, Modifier.width(320.dp)) }
            }
        }
        val words = compose.onNodeWithText(message).assertIsDisplayed().getUnclippedBoundsInRoot()
        val button = compose.onNodeWithText("Undo").assertIsDisplayed().assertHeightIsAtLeast(48.dp)
        val bounds = button.getUnclippedBoundsInRoot()
        assertTrue("the button follows the message", words.right <= bounds.left)
        assertTrue("the button stays inside the glass", bounds.right <= 320.dp - 16.dp)
        button.performClick()
        compose.runOnIdle { assertEquals(1, calls) }
    }

    @Test
    fun undoLiesOnTheSameGlassAsAToast() {
        val scheme = mutableStateOf(lightColorScheme())
        compose.setContent {
            MaterialTheme(colorScheme = scheme.value) {
                Column(Modifier.background(Color.Magenta).testTag("ground")) {
                    ToastSurface("Saved", SimtIcons.Trash, MaterialTheme.colorScheme.primary)
                    UndoSnackbar("Removed", "Undo", {})
                }
            }
        }
        listOf(lightColorScheme(), darkColorScheme()).forEach {
            compose.runOnIdle { scheme.value = it }
            assertEquals(glassBeside("Saved"), glassBeside("Removed"))
        }
    }

    /** The colour of the glass in the start padding, before the icon of [message]. */
    private fun glassBeside(message: String): Color {
        val bounds = compose.onNodeWithText(message).getUnclippedBoundsInRoot()
        val pixels = compose.onNodeWithTag("ground").captureToImage().toPixelMap()
        return with(compose.density) {
            pixels[(bounds.left - 40.dp).roundToPx(), ((bounds.top + bounds.bottom) / 2).roundToPx()]
        }
    }
}
