package app.simt.ui.components

import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.hasScrollAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.simt.ui.components.feedback.SimtLiveCapsule
import app.simt.ui.components.layout.AppTabItem
import app.simt.ui.components.layout.AppTabs
import app.simt.ui.components.layout.RecordRow
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val LONG = "A very long name that needs two lines and then even more than that, and still more"

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "en-w360dp-h640dp-mdpi")
class LargeTextLabelsTest {
    @get:Rule
    val compose = createComposeRule()

    private fun show(
        fontScale: Float,
        content: @androidx.compose.runtime.Composable () -> Unit,
    ) {
        compose.setContent { CompositionLocalProvider(LocalDensity provides Density(1f, fontScale)) { MaterialTheme { content() } } }
        compose.waitForIdle()
    }

    private fun tabs(
        fontScale: Float,
        vararg labels: String,
        width: Int = 360,
    ) = show(fontScale) { AppTabs(0, {}, labels.map { AppTabItem(it, badgeCount = 3.takeIf { _ -> it == "Linked" }) }, Modifier.width(width.dp)) }

    private fun SemanticsNodeInteraction.layout(): TextLayoutResult {
        val results = mutableListOf<TextLayoutResult>()
        performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(results) }
        return results.single()
    }

    private fun label(text: String) = compose.onNodeWithText(text, useUnmergedTree = true).layout()

    private fun TextLayoutResult.pixels() = with(layoutInput.density) { layoutInput.style.fontSize.toPx() }

    /** No line ends inside a word. */
    private fun TextLayoutResult.breaksBetweenWords(): Boolean {
        val text = layoutInput.text.text
        return (0 until lineCount - 1).all { text[getLineEnd(it) - 1] == ' ' }
    }

    private fun scrolls() =
        compose.onAllNodes(hasScrollAction(), useUnmergedTree = true).fetchSemanticsNodes().any {
            it.config.getOrNull(SemanticsProperties.HorizontalScrollAxisRange) != null
        }

    @Test
    fun `at text size 1 the labels have the size of the style`() {
        tabs(1f, "My Targets", "Linked", "Predefined")

        assertEquals(16f, label("Predefined").layoutInput.style.fontSize.value)
    }

    @Test
    fun `with large text no label breaks inside a word, and all get one size`() {
        val labels = arrayOf("My Targets", "Linked", "Predefined")
        tabs(2f, *labels)

        val layouts = labels.map { label(it) }

        assertTrue(layouts.all { it.breaksBetweenWords() })
        assertEquals("the longest word is whole", 1, layouts[2].lineCount)
        val sizes = layouts.map { it.pixels() }.distinct()
        assertEquals(1, sizes.size)
        // Smaller than the large text asked for, but not smaller than at text size 1.
        assertTrue("$sizes", sizes.single() < with(Density(1f, 2f)) { 16.sp.toPx() } && sizes.single() >= 16f)
        assertEquals(false, scrolls())
    }

    @Test
    fun `a row that cannot hold its words even small scrolls`() {
        tabs(1.5f, "Notifications", "Synchronisation", "Accessibility", "Subscriptions", width = 320)

        assertTrue(scrolls())
        assertEquals(1, label("Synchronisation").lineCount)
        assertEquals(16f, label("Synchronisation").pixels(), 0.1f)
    }

    @Test
    fun `a capsule title takes two lines from text size one and a half`() {
        show(1.5f) { SimtLiveCapsule(title = LONG, value = "1 km", expandLabel = "Show", collapseLabel = "Hide") }

        assertEquals(2, compose.onNodeWithText(LONG, useUnmergedTree = true).layout().lineCount)
    }

    @Test
    fun `a capsule title stays on one line below that`() {
        show(1.3f) { SimtLiveCapsule(title = LONG, value = "1 km", expandLabel = "Show", collapseLabel = "Hide") }

        assertEquals(1, compose.onNodeWithText(LONG, useUnmergedTree = true).layout().lineCount)
    }

    @Test
    fun `a row title takes three lines from text size one and a half`() {
        show(1.5f) { RecordRow(title = LONG, onClick = {}) }

        assertEquals(3, compose.onNodeWithText(LONG, useUnmergedTree = true).layout().lineCount)
    }

    @Test
    fun `a row title takes two lines below that`() {
        show(1.3f) { RecordRow(title = LONG, onClick = {}) }

        assertEquals(2, compose.onNodeWithText(LONG, useUnmergedTree = true).layout().lineCount)
    }
}
