package app.simt.ui.components.controls

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
import app.simt.ui.components.layout.RowAction
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class VerticalControlTest {
    @get:Rule
    val compose = createComposeRule()

    private val ran = mutableListOf<String>()

    @Test
    fun threeActionsHaveTheirOwnTargetsOneAboveTheOther() {
        show(actions())

        compose
            .onNodeWithTag(CONTROL)
            .assertWidthIsEqualTo(48.dp)
            .assertHeightIsEqualTo(144.dp)
        val buttonRole = SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)
        val bounds =
            NAMES.map { name ->
                compose
                    .onNodeWithContentDescription(name)
                    .assert(buttonRole)
                    .assertWidthIsEqualTo(48.dp)
                    .assertHeightIsEqualTo(48.dp)
                    .fetchSemanticsNode()
                    .boundsInRoot
            }
        bounds.zipWithNext().forEach { (upper, lower) -> assertTrue("$upper overlaps $lower", upper.bottom <= lower.top) }
    }

    @Test
    fun eachClickRunsOnlyItsAction() {
        show(actions())

        NAMES.forEach { name ->
            ran.clear()
            compose.onNodeWithContentDescription(name).performClick()
            compose.runOnIdle { assertEquals(listOf(name), ran) }
        }
    }

    @Test
    fun aDisabledActionDoesNothingAndStillSaysItsName() {
        show(actions().map { it.copy(enabled = it.label != MIDDLE) })

        val middle = compose.onNodeWithContentDescription(MIDDLE)
        middle.assertIsNotEnabled().performClick()
        middle.performTouchInput { longClick() }
        compose.onNodeWithText(MIDDLE).assertExists()
        compose.runOnIdle { assertTrue(ran.isEmpty()) }
    }

    @Test
    fun theTintTheDestructiveColorAndTheModifierOfAnActionApply() {
        val colorScheme = lightColorScheme()
        val (top, middle, bottom) = actions()
        show(
            listOf(
                top.copy(icon = SimtIcons.Selected.Star, iconTint = TINT, modifier = Modifier.testTag("tinted")),
                middle.copy(icon = SimtIcons.Selected.Star, isDestructive = true, modifier = Modifier.testTag("destructive")),
                bottom,
            ),
        )

        assertTrue(pixelsOf("tinted", TINT) > 0)
        assertTrue(pixelsOf("destructive", colorScheme.error) > 0)
    }

    @Test
    fun aSelectedActionDrawsALargerIcon() {
        var isSelected by mutableStateOf(false)
        compose.setContent {
            MaterialTheme {
                VerticalControl(
                    listOf(
                        RowAction(MIDDLE, SimtIcons.Selected.Star, iconTint = TINT, isSelected = isSelected, modifier = Modifier.testTag("star")) {},
                    ),
                )
            }
        }

        val plain = pixelsOf("star", TINT)
        isSelected = true
        assertTrue(pixelsOf("star", TINT) > plain)
    }

    @Test
    fun theCornersOutsideTheCapsuleStayClear() {
        show(actions())

        val pixels = compose.onNodeWithTag(BEHIND).captureToImage().toPixelMap()
        val right = pixels.width - 2
        val bottom = pixels.height - 2
        listOf(1 to 1, right to 1, 1 to bottom, right to bottom).forEach { (x, y) -> assertEquals("at $x, $y", Color.Red, pixels[x, y]) }
        // Beside the icons, in each of the three segments.
        listOf(1, 3, 5).forEach { sixth -> assertNotEquals(Color.Red, pixels[pixels.width / 5, pixels.height * sixth / 6]) }
    }

    @Test
    fun aSingleActionIsARoundButton() {
        show(actions().take(1))

        compose.onNodeWithTag(CONTROL).assertHeightIsEqualTo(48.dp)
        val pixels = compose.onNodeWithTag(BEHIND).captureToImage().toPixelMap()
        assertEquals(Color.Red, pixels[8, 8])
        assertEquals(Color.Red, pixels[pixels.width - 9, pixels.height - 9])
        compose.onNodeWithContentDescription(NAMES.first()).performClick()
        compose.runOnIdle { assertEquals(NAMES.take(1), ran) }
    }

    @Test
    fun noActionsDrawNothing() {
        show(emptyList())

        compose.onNodeWithTag(CONTROL).assertDoesNotExist()
    }

    private fun actions() =
        listOf(SimtIcons.Plus, SimtIcons.Star, SimtIcons.Minus).zip(NAMES) { icon, name ->
            RowAction(name, icon) { ran.add(name) }
        }

    private fun show(actions: List<RowAction>) {
        compose.setContent {
            MaterialTheme(colorScheme = lightColorScheme()) {
                Box(Modifier.background(Color.Red).testTag(BEHIND)) { VerticalControl(actions, Modifier.testTag(CONTROL)) }
            }
        }
    }

    private fun pixelsOf(
        tag: String,
        color: Color,
    ): Int {
        val pixels = compose.onNodeWithTag(tag).captureToImage().toPixelMap()
        return (0 until pixels.width).sumOf { x -> (0 until pixels.height).count { y -> pixels[x, y] == color } }
    }

    private companion object {
        const val CONTROL = "control"
        const val BEHIND = "behind"
        const val MIDDLE = "Pick on the map"
        val NAMES = listOf("Zoom in", MIDDLE, "Zoom out")
        val TINT = Color(0xFF00FF00)
    }
}
