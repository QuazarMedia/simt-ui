package app.simt.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.state.ToggleableState
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import app.simt.ui.components.dialogs.ConfirmDialog
import app.simt.ui.components.dialogs.ContentDialog
import app.simt.ui.components.dialogs.SimtDialog
import app.simt.ui.components.dialogs.SimtDialogVariant
import app.simt.ui.components.forms.NumberStepperField
import app.simt.ui.components.forms.SettingLine
import app.simt.ui.components.layout.AccordionGroup
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "en-w360dp-h640dp-mdpi")
class NamedAndLargeControlsTest {
    @get:Rule
    val compose = createComposeRule()

    private var dismissals = 0

    private fun show(content: @androidx.compose.runtime.Composable () -> Unit) {
        compose.setContent { CompositionLocalProvider(LocalUiMotionEnabled provides false) { MaterialTheme { content() } } }
        compose.waitForIdle()
    }

    private fun dialog() =
        show {
            ContentDialog(onDismissRequest = { dismissals++ }, wrapInDialog = false) {
                Text("First line")
                Text("Second line")
            }
        }

    private fun clickable() = compose.onAllNodes(hasClickAction()).fetchSemanticsNodes()

    private fun SemanticsNode.name() = config.getOrNull(SemanticsProperties.ContentDescription)?.joinToString().orEmpty()

    private fun assertLargeEnough(node: SemanticsNode) {
        assertTrue("${node.layoutInfo.width}x${node.layoutInfo.height}", node.layoutInfo.width >= 48 && node.layoutInfo.height >= 48)
    }

    @Test
    fun `the only control of a content dialog is its close button, 48 dp to touch`() {
        dialog()

        val controls = clickable()

        assertEquals(listOf("Close"), controls.map { it.name() })
        assertLargeEnough(controls.single())
    }

    @Test
    fun `what a card announces is the short text that asks for it, never the card`() {
        show {
            ContentDialog(onDismissRequest = {}, wrapInDialog = false) {
                Text("First line")
                Text("Second line")
                Box(
                    Modifier.size(1.dp).semantics {
                        liveRegion = LiveRegionMode.Polite
                        contentDescription = "Said"
                    },
                )
            }
        }

        val live = compose.onAllNodes(SemanticsMatcher.keyIsDefined(SemanticsProperties.LiveRegion)).fetchSemanticsNodes().single()

        assertEquals("Said", live.name())
        assertEquals(null, live.config.getOrNull(SemanticsProperties.Text))
    }

    @Test
    fun `a tap on the card keeps the dialog and a tap beside it closes it`() {
        dialog()

        compose.onNodeWithText("Second line").performTouchInput { click() }
        compose.waitForIdle()
        assertEquals(0, dismissals)

        compose.onRoot().performTouchInput { click(bottomCenter.copy(y = bottom - 4f)) }
        compose.waitForIdle()
        assertEquals(1, dismissals)
    }

    @Test
    fun `the close buttons of the other dialogs are named and 48 dp to touch`() {
        var closed = 0
        show { ConfirmDialog(onDismissRequest = {}, title = "Delete?", onConfirm = {}, onClose = { closed++ }) }

        val close = compose.onNodeWithContentDescription("Close")
        assertLargeEnough(close.fetchSemanticsNode())
        close.performClick()
        compose.waitForIdle()
        assertEquals(1, closed)
    }

    @Test
    fun `the close button of a glass dialog is 48 dp to touch`() {
        show {
            SimtDialog(onDismissRequest = {}, variant = SimtDialogVariant.Glass, onClose = {}, wrapInDialog = false, text = { Text("Body") })
        }

        assertLargeEnough(compose.onNodeWithContentDescription("Cancel").fetchSemanticsNode())
    }

    @Test
    fun `the stepper buttons are 48 dp each and the field is no larger for it`() {
        var value by mutableStateOf(5)
        show {
            androidx.compose.foundation.layout.Column {
                NumberStepperField(value = value, onValueChange = { value = it }, label = "Radius", modifier = Modifier.testTag("stepper"))
                // What the field was with two buttons of 36 dp.
                OutlinedTextField("5", {}, label = { Text("Radius") }, trailingIcon = { Box(Modifier.size(36.dp, 72.dp)) }, modifier = Modifier.testTag("before"))
            }
        }

        val up = compose.onNodeWithContentDescription("Radius: increase")
        val down = compose.onNodeWithContentDescription("Radius: decrease")
        listOf(up, down).forEach { assertLargeEnough(it.fetchSemanticsNode().let { node -> node.parent?.takeIf { p -> hasClickAction().matches(p) } ?: node }) }
        assertEquals(
            compose.onNodeWithTag("before").fetchSemanticsNode().size.height,
            compose.onNodeWithTag("stepper").fetchSemanticsNode().size.height,
        )

        // The top of the button lies above where the smaller one began.
        up.performTouchInput { click(topCenter.copy(y = 2f)) }
        compose.mainClock.advanceTimeBy(2_000)
        compose.waitForIdle()
        assertEquals(6, value)
    }

    @Test
    fun `the box of a group header is named after the group and tells whether it is ticked`() {
        show {
            AccordionGroup(
                title = "Deep sky",
                isExpanded = false,
                onExpandedChange = {},
                expandLabel = "Expand",
                collapseLabel = "Collapse",
                triState = ToggleableState.Indeterminate,
                onToggleAll = {},
            ) {}
        }

        val box = clickable().single { SemanticsProperties.ToggleableState in it.config }

        assertEquals("Deep sky", box.name())
        assertEquals(ToggleableState.Indeterminate, box.config[SemanticsProperties.ToggleableState])
    }

    @Test
    fun theSwitchOfASettingLineIsNamedAfterIt() {
        var isOn by mutableStateOf(false)
        show { SettingLine(label = "Show on map", checked = isOn, onCheckedChange = { isOn = it }) }

        assertEquals(listOf("Show on map"), clickable().map { it.name() })
        compose.onNodeWithContentDescription("Show on map").performClick()
        assertTrue(isOn)
    }
}
