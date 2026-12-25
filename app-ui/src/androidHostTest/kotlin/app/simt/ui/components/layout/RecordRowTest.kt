package app.simt.ui.components.layout

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material.icons.filled.VisibilityOff
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val TITLE = "A very long record name that needs two lines and then even more than that"

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
class RecordRowTest {
    @get:Rule
    val compose = createComposeRule()

    private var clicks = 0
    private var longClicks = 0
    private var ran = 0

    private fun show(
        value: String? = "12 km",
        fontScale: Float = 1f,
        direction: LayoutDirection = LayoutDirection.Ltr,
        selected: Boolean? = null,
        description: String? = null,
        title: String = TITLE,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalDensity provides Density(1f, fontScale),
                LocalLayoutDirection provides direction,
            ) {
                MaterialTheme {
                    RecordRow(
                        title = title,
                        onClick = { clicks++ },
                        modifier = Modifier.testTag("row"),
                        supportingText = "Second line",
                        value = value,
                        leading = { Text("L", Modifier.size(40.dp).testTag("leading")) },
                        end = { TextButton(onClick = {}, modifier = Modifier.size(48.dp)) { Text("E") } },
                        sign = RecordSign(Icons.Default.VisibilityOff, "Hidden"),
                        selected = selected,
                        onLongClick = { longClicks++ },
                        contentDescription = description,
                        actions =
                            listOf(
                                RowAction("Delete", Icons.Default.Delete) { ran++ },
                                RowAction("Off", Icons.Default.Delete, enabled = false) {},
                            ),
                    )
                }
            }
        }
    }

    private fun bounds(text: String): DpRect = compose.onNodeWithText(text, useUnmergedTree = true).getUnclippedBoundsInRoot()

    private fun rowNode() = compose.onNodeWithText("Second line")

    @Test
    fun titleHasHalfOfTheRowAndTheValueSitsBeside() {
        show()
        val title = bounds(TITLE)
        val value = bounds("12 km")
        assertTrue("$title", title.right - title.left >= 180.dp)
        assertTrue("$title $value", value.left >= title.right)
        compose.onNodeWithTag("row").assertHeightIsAtLeast(56.dp)
    }

    @Test
    fun aValueThatWouldSqueezeTheTitleMovesBelow() {
        show(value = "1,234,567 kilometres")
        val title = bounds(TITLE)
        assertTrue("$title", title.right - title.left >= 180.dp)
        val value = bounds("1,234,567 kilometres")
        val second = bounds("Second line")
        assertTrue("$title $second $value", value.top >= second.bottom)
    }

    @Test
    fun atTextSizeTwoTheValueMovesBelow() {
        show(value = "5 m", fontScale = 2f)
        val title = bounds(TITLE)
        assertTrue("$title", title.right - title.left >= 180.dp)
        assertTrue(bounds("5 m").top >= bounds("Second line").bottom)
    }

    @Test
    fun rightToLeftMirrorsTheRow() {
        show(direction = LayoutDirection.Rtl)
        assertTrue(bounds("12 km").right <= bounds(TITLE).left)
        assertTrue(bounds(TITLE).right <= bounds("L").left)
    }

    @Test
    fun tapLongPressAndCustomActions() {
        show()
        rowNode().performClick()
        rowNode().performTouchInput { longClick() }
        val actions = rowNode().fetchSemanticsNode().config[SemanticsActions.CustomActions]
        assertEquals(listOf("Delete"), actions.map { it.label })
        compose.runOnIdle {
            actions.single().action()
            assertEquals(listOf(1, 1, 1), listOf(clicks, longClicks, ran))
        }
    }

    @Test
    fun theEndSlotIsItsOwnTarget() {
        show()
        compose.onNodeWithText("E").performClick()
        compose.runOnIdle { assertEquals(0, clicks) }
    }

    @Test
    fun aRowThatCannotBeSelectedHasNoState() {
        show()
        assertTrue(SemanticsProperties.Selected !in rowNode().fetchSemanticsNode().config)
    }

    @Test
    fun selectedStateIsExposed() {
        show(selected = true)
        rowNode().assertIsSelected()
    }

    @Test
    fun notSelectedStateIsExposed() {
        show(selected = false)
        rowNode().assertIsNotSelected()
    }

    @Test
    fun theCallersWordsReplaceTheRows() {
        show(description = "Sirius, 12 kilometres north")
        compose.onNodeWithText("Second line").assertDoesNotExist()
        compose.onNodeWithTag("row").assertExists()
        compose.onNodeWithText("E").assertExists()
        compose
            .onNode(androidx.compose.ui.test.hasContentDescription("Sirius, 12 kilometres north"))
            .assertContentDescriptionEquals("Sirius, 12 kilometres north")
    }
}
