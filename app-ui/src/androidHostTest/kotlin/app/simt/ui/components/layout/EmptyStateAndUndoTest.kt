package app.simt.ui.components.layout

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class EmptyStateAndUndoTest {
    @get:Rule
    val compose = createComposeRule()

    private var calls = 0

    @Test
    fun emptyStateShowsWordsAndRunsItsLabelledAction() {
        compose.setContent {
            MaterialTheme {
                EmptyState(
                    icon = Icons.Default.Add,
                    title = "Nothing yet",
                    hint = "Add one",
                    action = EmptyStateAction({ calls++ }, Icons.Default.Add, "Add a record", "Add"),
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
                    icon = Icons.Default.Add,
                    title = "Nothing yet",
                    action = EmptyStateAction({ calls++ }, Icons.Default.Add, "Add a record", enabled = false),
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
        compose.onNodeWithText("Undo").assertHasClickAction().assertHeightIsAtLeast(40.dp).performClick()
        compose.mainClock.advanceTimeByFrame()
        assertEquals(1, calls)
    }
}
