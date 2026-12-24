package app.simt.ui.components.buttons

import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Info
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.hasText
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performSemanticsAction
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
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

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h800dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class IconLabelToolbarTextSizeTest {
    @get:Rule
    val compose = createComposeRule()

    private val labels = listOf("Paramètres", "الأهداف", "Enregistrement", "Carte")

    @Test
    fun normalTextKeepsTheBarAndCutsNoLabel() {
        setToolbar(fontScale = 1f, ends = false)

        assertEquals(56f, barHeight().value, 0f)
        assertNothingCut(labels)
    }

    @Test
    fun aTallerFixedIconButtonDoesNotGrowTheBar() {
        setContent(1f) {
            IconLabelActionsToolbar(
                actions = actions(),
                modifier = Modifier.testTag("bar"),
                prefixContent = { androidx.compose.foundation.layout.Spacer(Modifier.size(64.dp)) },
            )
        }

        assertEquals(56f, barHeight().value, 0f)
    }

    @Test
    fun largeTextGrowsTheBarAndCutsNoLabel() = assertGrown(1.5f, ends = false)

    @Test
    fun largestTextGrowsTheBarAndCutsNoLabel() = assertGrown(2f, ends = false)

    @Test
    fun largeTextWithFixedEndsCutsNoLabel() = assertGrown(1.5f, ends = true)

    @Test
    fun largestTextWithFixedEndsCutsNoLabel() = assertGrown(2f, ends = true)

    @Test
    fun rightToLeftCutsNoLabelAtTheLargestText() = assertGrown(2f, ends = true, direction = LayoutDirection.Rtl)

    @Test
    fun crowdedFixedEndsScrollWithTheActions() {
        setToolbar(fontScale = 2f, ends = true)

        compose.onNodeWithText("PARAMÈTRES").assertIsDisplayed()
        compose.onNodeWithText("CARTE").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("الأهداف".uppercase()).assertExists()
        compose.onNodeWithText("FERMER TOUT").performScrollTo().assertIsDisplayed()
    }

    @Test
    fun fixedEndsStayInPlaceWhileTheMiddleHasRoom() {
        setContent(2f) {
            IconLabelActionsToolbar(
                actions = actions(),
                prefixContent = { androidx.compose.foundation.layout.Spacer(Modifier.size(56.dp).testTag("start")) },
                suffixContent = { androidx.compose.foundation.layout.Spacer(Modifier.size(56.dp).testTag("end")) },
            )
        }

        compose.onNodeWithTag("start").assertIsDisplayed()
        compose.onNodeWithTag("end").assertIsDisplayed()
    }

    @Test
    fun aLargerLeastHeightIsKept() {
        setContent(1f) {
            IconLabelActionsToolbar(actions = actions(), modifier = Modifier.testTag("bar"), height = 80.dp)
        }

        assertEquals(80f, barHeight().value, 0f)
    }

    private fun assertGrown(
        fontScale: Float,
        ends: Boolean,
        direction: LayoutDirection = LayoutDirection.Ltr,
    ) {
        setToolbar(fontScale, ends, direction)

        assertTrue("bar is ${barHeight()}", barHeight() > 56.dp)
        assertNothingCut(if (ends) listOf("Paramètres", "Fermer tout", labels.first { it == "الأهداف" }) else labels.take(2))
        val targets = compose.onAllNodes(hasClickAction())
        repeat(targets.fetchSemanticsNodes().size) { index ->
            val bounds = targets[index].getUnclippedBoundsInRoot()
            assertTrue(bounds.right - bounds.left >= 48.dp)
            assertTrue(bounds.bottom - bounds.top >= 48.dp)
        }
    }

    private fun barHeight(): Dp {
        val bounds = compose.onNodeWithTag("bar").getUnclippedBoundsInRoot()
        return bounds.bottom - bounds.top
    }

    private fun assertNothingCut(expected: List<String>) {
        expected.forEach { label ->
            val result = layoutOf(label)
            // Not hasVisualOverflow: for a plain Text the semantics result is laid out again as wide
            // as it may be, so it reports a width overflow for any label that has room to spare.
            assertFalse("$label is cut in height", result.didOverflowHeight)
            val lineWidth = result.getLineRight(0) - result.getLineLeft(0)
            assertTrue("$label is cut in width", lineWidth <= result.size.width + 0.5f)
            assertFalse(result.isLineEllipsized(0))
            assertEquals(1, result.lineCount)
        }
    }

    private fun layoutOf(label: String): TextLayoutResult {
        val results = mutableListOf<TextLayoutResult>()
        compose
            .onNode(hasText(label.uppercase()))
            .performSemanticsAction(SemanticsActions.GetTextLayoutResult) { it(results) }
        return results.single()
    }

    private fun setToolbar(
        fontScale: Float,
        ends: Boolean,
        direction: LayoutDirection = LayoutDirection.Ltr,
    ) {
        setContent(fontScale, direction) {
            IconLabelActionsToolbar(
                actions = if (ends) actions().filter { it.label != "Paramètres" } else actions(),
                modifier = Modifier.testTag("bar"),
                prefixContent = if (ends) fixed("Paramètres") else null,
                suffixContent = if (ends) fixed("Fermer tout") else null,
            )
        }
    }

    private fun fixed(label: String): @Composable () -> Unit =
        {
            IconLabelButton(onClick = {}, icon = Icons.Default.Info, label = label, color = Color.Red)
        }

    private fun actions(): List<IconLabelAction> = labels.map { IconLabelAction(key = it, icon = Icons.Default.Info, label = it, onClick = {}) }

    private fun setContent(
        fontScale: Float,
        direction: LayoutDirection = LayoutDirection.Ltr,
        content: @Composable () -> Unit,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalDensity provides Density(LocalDensity.current.density, fontScale),
                LocalLayoutDirection provides direction,
            ) {
                MaterialTheme { content() }
            }
        }
    }
}
