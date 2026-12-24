package app.simt.ui.effects

import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.rememberScrollState
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.mutableStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.unit.dp
import app.simt.ui.components.forms.ClearableTextField
import app.simt.ui.components.forms.NumberStepperField
import app.simt.ui.components.sheets.SettingsBottomSheet
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "en-w360dp-h640dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SteadyScrollTest {
    @get:Rule
    val compose = createComposeRule()

    private val value = mutableStateOf(0)

    /** Makes [change], and stops the clock partway through what it starts. */
    private fun change(change: () -> Unit) {
        compose.runOnIdle(change)
        compose.waitForIdle()
        repeat(8) { compose.mainClock.advanceTimeByFrame() }
    }

    /** A block above the stepper goes with the first step, at once: the worst a form can do. */
    @Composable
    private fun Form() {
        Spacer(Modifier.height(900.dp))
        if (value.value == 0) Spacer(Modifier.height(150.dp))
        NumberStepperField(
            label = "Minutes",
            value = value.value,
            onValueChange = { value.value = it },
            modifier = Modifier.testTag("stepper"),
            debounceMs = 0,
        )
        Spacer(Modifier.height(900.dp))
    }

    private fun top(tag: String) = compose.onNodeWithTag(tag).getUnclippedBoundsInRoot().top.value

    private fun assertStepsInPlace() {
        compose.onNodeWithTag("stepper").performScrollTo()
        val before = top("stepper")

        compose.onNodeWithContentDescription("Minutes: increase").performClick()
        compose.waitForIdle()
        assertEquals(1, value.value)
        assertEquals(before, top("stepper"), 1f)

        compose.onNodeWithContentDescription("Minutes: decrease").performClick()
        compose.waitForIdle()
        assertEquals(0, value.value)
        assertEquals(before, top("stepper"), 1f)
    }

    @Test
    fun aSteppedFieldStaysPutWhenSomethingAboveItGoes() {
        compose.setContent {
            MaterialTheme {
                Column(Modifier.steadyVerticalScroll(rememberScrollState())) { Form() }
            }
        }

        assertStepsInPlace()
    }

    @Test
    fun aSharedSheetKeepsItsFieldsInPlaceToo() {
        compose.setContent {
            MaterialTheme { SettingsBottomSheet(title = "Settings", onDismiss = {}) { Column { Form() } } }
        }

        assertStepsInPlace()
    }

    @Test
    fun aPartThatComesAndGoesMovesWhatIsBelowGradually() {
        val message = mutableStateOf<String?>(null)
        compose.setContent {
            MaterialTheme {
                Column {
                    Reveal(message.value) { Text(it, Modifier.height(100.dp)) }
                    Text("below", Modifier.testTag("below"))
                }
            }
        }
        val closed = top("below")
        compose.mainClock.autoAdvance = false

        change { message.value = "Wrong" }
        assertTrue(top("below") > closed && top("below") < closed + 100f)
        compose.mainClock.advanceTimeBy(1_000)
        assertEquals(closed + 100f, top("below"), 1f)

        change { message.value = null }
        // It still reads as it did while it closes.
        compose.onNodeWithText("Wrong").assertExists()
        assertTrue(top("below") > closed && top("below") < closed + 100f)
        compose.mainClock.advanceTimeBy(1_000)
        compose.onNodeWithText("Wrong").assertDoesNotExist()
        assertEquals(closed, top("below"), 1f)
    }

    @Test
    fun aFieldMakesRoomForItsMessageGradually() {
        val wrong = mutableStateOf(false)
        compose.setContent {
            MaterialTheme {
                Column {
                    ClearableTextField(
                        value = "",
                        onValueChange = {},
                        label = "Name",
                        isError = wrong.value,
                        supportingText = if (wrong.value) ({ Text("Required") }) else null,
                    )
                    Text("below", Modifier.testTag("below"))
                }
            }
        }
        val before = top("below")
        compose.mainClock.autoAdvance = false

        change { wrong.value = true }
        val during = top("below")
        compose.mainClock.advanceTimeBy(1_000)

        assertTrue("$before < $during < ${top("below")}", before < during && during < top("below"))
    }
}
