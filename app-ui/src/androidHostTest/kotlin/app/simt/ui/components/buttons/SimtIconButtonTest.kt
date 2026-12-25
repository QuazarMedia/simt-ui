package app.simt.ui.components.buttons

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import app.simt.ui.components.layout.EditableItemCard
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtIconButtonTest {
    @get:Rule
    val compose = createComposeRule()

    private var clicks = 0

    private fun show(enabled: Boolean = true) {
        compose.setContent {
            MaterialTheme {
                SimtIconButton(
                    icon = Icons.Default.Add,
                    label = "Add",
                    onClick = { clicks++ },
                    modifier = Modifier.size(56.dp),
                    buttonModifier = Modifier.testTag("button"),
                    enabled = enabled,
                )
            }
        }
    }

    @Test
    fun theLabelIsReadOutAndShownOnALongPressThatDoesNotClick() {
        show()
        val button = compose.onNodeWithTag("button")

        button.assertContentDescriptionEquals("Add").assertWidthIsEqualTo(56.dp).assertHeightIsEqualTo(56.dp)
        button.performTouchInput { longClick() }

        compose.onNodeWithText("Add").assertExists()
        assertEquals(0, clicks)
        button.performTouchInput { click() }
        compose.runOnIdle { assertEquals(1, clicks) }
    }

    @Test
    fun aButtonThatIsOffStillSaysItsName() {
        show(enabled = false)

        compose.onNodeWithTag("button").assertIsNotEnabled().performTouchInput { longClick() }

        compose.onNodeWithText("Add").assertExists()
        assertEquals(0, clicks)
    }

    @Test
    fun aCardSaysTheNamesOfItsEditAndDeleteButtons() {
        compose.setContent {
            MaterialTheme {
                EditableItemCard(
                    icon = Icons.Default.Add,
                    title = "Alpha",
                    isEditing = false,
                    isEditEnabled = true,
                    isDeleteEnabled = true,
                    editLabel = "Edit item",
                    deleteLabel = "Delete item",
                    onStartEdit = { clicks++ },
                    onDelete = { clicks++ },
                    onEditSave = {},
                    onEditCancel = {},
                )
            }
        }

        listOf("Edit item", "Delete item").forEach { name ->
            compose.onNodeWithContentDescription(name).performTouchInput { longClick() }
            compose.onNodeWithText(name).assertExists()
        }
        assertEquals(0, clicks)
    }
}
