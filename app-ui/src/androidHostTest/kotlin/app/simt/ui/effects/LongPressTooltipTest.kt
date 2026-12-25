package app.simt.ui.effects

import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsNode
import androidx.compose.ui.test.getBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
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
class LongPressTooltipTest {
    @get:Rule
    val compose = createComposeRule()

    private var clicks = 0
    private var rowClicks = 0
    private var rowLongClicks = 0

    private fun show(
        buttonEnabled: Boolean = true,
        tooltipEnabled: Boolean = true,
    ) {
        compose.setContent {
            MaterialTheme {
                Row(Modifier.width(200.dp).combinedClickable(onLongClick = { rowLongClicks++ }) { rowClicks++ }) {
                    Box(Modifier.weight(1f))
                    LongPressTooltip("Add", enabled = tooltipEnabled) {
                        IconButton(onClick = { clicks++ }, enabled = buttonEnabled, modifier = Modifier.size(48.dp).testTag("button")) {
                            Icon(Icons.Default.Add, contentDescription = "Add")
                        }
                    }
                }
            }
        }
    }

    private fun button() = compose.onNodeWithContentDescription("Add")

    private fun tooltip() = compose.onNodeWithText("Add")

    @Test
    fun aLongPressShowsTheNameAndDoesNotClickTheButtonOrTheRowAroundIt() {
        show()

        button().performTouchInput { longClick() }

        tooltip().assertExists()
        assertEquals(0, clicks)
        assertEquals(0, rowClicks)
        assertEquals(0, rowLongClicks)
    }

    @Test
    fun aTapClicksOnceAndShowsNoName() {
        show()

        button().performClick()

        compose.waitForIdle()
        assertEquals(1, clicks)
        tooltip().assertDoesNotExist()
    }

    @Test
    fun aButtonThatIsOffStillSaysItsName() {
        show(buttonEnabled = false)

        button().performTouchInput { longClick() }

        tooltip().assertExists()
        assertEquals(0, clicks)
    }

    @Test
    fun aWrapperThatIsOffLeavesTheButtonAsItWas() {
        show(tooltipEnabled = false)

        button().performTouchInput { longClick() }

        compose.waitForIdle()
        tooltip().assertDoesNotExist()
        assertEquals(1, clicks)
    }

    @Test
    fun aScreenReaderFindsOneNodeForTheButtonAndNothingElseIsAdded() {
        show()

        fun nodes(node: SemanticsNode): List<SemanticsNode> = listOf(node) + node.children.flatMap(::nodes)

        val all = nodes(compose.onRoot().fetchSemanticsNode())
        // The root, the row and the button.
        assertEquals(3, all.size)
        assertEquals(1, all.count { SemanticsActions.OnLongClick in it.config })
        assertEquals(48.dp, compose.onNodeWithTag("button").getBoundsInRoot().let { it.right - it.left })
        assertEquals(200.dp, compose.onNodeWithTag("button").getBoundsInRoot().right)
    }
}
