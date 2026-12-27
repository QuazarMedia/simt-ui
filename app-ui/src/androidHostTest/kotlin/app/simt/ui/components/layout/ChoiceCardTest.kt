package app.simt.ui.components.layout

import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Delete
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.DpRect
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val CHOICE = "Someone next to me and also someone a little further away"
private const val MEANING = "Works without internet, even in the middle of nowhere"

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w320dp-h640dp-mdpi")
class ChoiceCardTest {
    @get:Rule
    val compose = createComposeRule()

    private var clicks = 0

    private fun show(
        fontScale: Float = 1f,
        direction: LayoutDirection = LayoutDirection.Ltr,
        enabled: Boolean = true,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalDensity provides Density(1f, fontScale),
                LocalLayoutDirection provides direction,
            ) {
                MaterialTheme {
                    ChoiceCard(
                        title = CHOICE,
                        text = MEANING,
                        icon = Icons.Default.Delete,
                        onClick = { clicks++ },
                        modifier = Modifier.testTag("card"),
                        enabled = enabled,
                    )
                }
            }
        }
    }

    private fun bounds(text: String): DpRect = compose.onNodeWithText(text, useUnmergedTree = true).getUnclippedBoundsInRoot()

    private fun layoutOf(text: String): TextLayoutResult {
        val results = mutableListOf<TextLayoutResult>()
        compose
            .onNodeWithText(text, useUnmergedTree = true)
            .fetchSemanticsNode()
            .config[SemanticsActions.GetTextLayoutResult]
            .action
            ?.invoke(results)
        return results.single()
    }

    @Test
    fun theCardIsOneButtonThatSaysTitleThenLine() {
        show()
        compose.onNode(hasClickAction()).assertHeightIsAtLeast(48.dp)
        val config = compose.onNodeWithTag("card").fetchSemanticsNode().config
        assertEquals(Role.Button, config[SemanticsProperties.Role])
        assertEquals(listOf(CHOICE, MEANING), config[SemanticsProperties.Text].map { it.text })
        assertTrue(SemanticsProperties.ContentDescription !in config)
        compose.onNodeWithTag("card").performClick()
        compose.runOnIdle { assertEquals(1, clicks) }
    }

    @Test
    fun aDisabledCardDoesNothing() {
        show(enabled = false)
        compose.onNodeWithTag("card").assertHasClickAction().assertIsNotEnabled().performClick()
        compose.runOnIdle { assertEquals(0, clicks) }
    }

    @Test
    fun atTextSizeTwoTheWordsWrapAndAreNotCut() {
        show(fontScale = 2f)
        val card = compose.onNodeWithTag("card").getUnclippedBoundsInRoot()
        listOf(CHOICE, MEANING).forEach { words ->
            val layout = layoutOf(words)
            assertTrue(layout.lineCount > 1)
            assertFalse(layout.hasVisualOverflow)
            val place = bounds(words)
            assertTrue("$card $place", place.left >= card.left && place.right <= card.right && place.bottom <= card.bottom)
        }
        assertTrue(bounds(MEANING).top >= bounds(CHOICE).bottom)
    }

    @Test
    fun theWordsStartAfterTheIcon() {
        show()
        val card = compose.onNodeWithTag("card").getUnclippedBoundsInRoot()
        assertTrue("$card ${bounds(CHOICE)}", bounds(CHOICE).left - card.left >= 52.dp)
    }

    @Test
    fun rightToLeftMirrorsTheCard() {
        show(direction = LayoutDirection.Rtl)
        val card = compose.onNodeWithTag("card").getUnclippedBoundsInRoot()
        assertTrue("$card ${bounds(CHOICE)}", card.right - bounds(CHOICE).right >= 52.dp)
    }
}
