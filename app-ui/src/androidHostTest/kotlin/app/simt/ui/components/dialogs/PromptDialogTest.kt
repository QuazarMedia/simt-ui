package app.simt.ui.components.dialogs

import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTextReplacement
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class PromptDialogTest {
    @get:Rule
    val compose = createComposeRule()

    private val initialValue = mutableStateOf("Old name")

    private fun showPrompt(): StateRestorationTester {
        val restoration = StateRestorationTester(compose)
        restoration.setContent {
            MaterialTheme {
                PromptDialog(
                    title = "Rename",
                    initialValue = initialValue.value,
                    label = "Name",
                    onSave = {},
                    onDismiss = {},
                    hint = HINT,
                    fieldTestTag = FIELD,
                )
            }
        }
        return restoration
    }

    @Test
    fun `typed text and a closed hint outlive a rebuilt activity`() {
        val restoration = showPrompt()
        compose.onNodeWithTag(FIELD).performTextReplacement("Half typ")
        compose.onNodeWithContentDescription("Close").performClick()

        restoration.emulateSavedInstanceStateRestore()

        compose.onNodeWithTag(FIELD).assertTextContains("Half typ")
        compose.onNodeWithText(HINT).assertDoesNotExist()
    }

    @Test
    fun `a new initial value replaces the typed text`() {
        showPrompt()
        compose.onNodeWithTag(FIELD).performTextReplacement("Half typ")

        compose.runOnIdle { initialValue.value = "New name" }

        compose.onNodeWithTag(FIELD).assertTextContains("New name")
    }

    private companion object {
        const val HINT = "Names can be changed later."
        const val FIELD = "prompt-field"
    }
}
