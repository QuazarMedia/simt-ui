package app.simt.ui.components.permissions

import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performTouchInput
import org.junit.Assert.assertEquals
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
class FeatureRequirementCardTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun featureRequirementCardSurfacesFixDialog() {
        var fixes = 0
        compose.setContent {
            MaterialTheme {
                FeatureRequirementCard(
                    requirement =
                        FeatureRequirement(
                            label = "ARCore",
                            status = RequirementStatus.PARTIAL,
                            description = "Install ARCore from the Play Store.",
                            onFix = { fixes++ },
                        ),
                )
            }
        }
        compose.onNodeWithText("ARCore").assertExists()
        compose.onNodeWithText("LIMITED").assertExists()

        // The card is clickable when it has a description; tapping opens the info dialog.
        compose.onNodeWithText("Install ARCore from the Play Store.").assertDoesNotExist()
        compose.onNodeWithText("ARCore").performTouchInput { click() }
        compose.onNodeWithText("Install ARCore from the Play Store.").assertExists()

        compose.onNodeWithText("Fix it").performTouchInput { click() }
        assertEquals(1, fixes)
    }
}
