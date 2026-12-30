package app.simt.ui.components.controls

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsEnabled
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.dp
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
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class VerticalTwinControlTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun halvesExposeIndependentButtonSemanticsAndMinimumTargets() {
        var topClicks = 0
        var bottomClicks = 0
        var minimumTarget = 0f
        compose.setContent {
            MaterialTheme {
                minimumTarget = with(LocalDensity.current) { 48.dp.toPx() }
                VerticalTwinControl(
                    topIcon = SimtIcons.Plus,
                    bottomIcon = SimtIcons.Minus,
                    topContentDescription = "Zoom in",
                    bottomContentDescription = "Zoom out",
                    onTopClick = { topClicks++ },
                    onBottomClick = { bottomClicks++ },
                )
            }
        }

        val top = compose.onNodeWithContentDescription("Zoom in")
        val bottom = compose.onNodeWithContentDescription("Zoom out")
        val buttonRole = SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)
        top.assertIsEnabled().assert(buttonRole)
        bottom.assertIsEnabled().assert(buttonRole)
        val bounds = listOf(top, bottom).map { it.fetchSemanticsNode().boundsInRoot }
        bounds.forEach {
            assertTrue("minimum target width: $it", it.width >= minimumTarget)
            assertTrue("minimum target height: $it", it.height >= minimumTarget)
        }
        assertTrue("twin targets must not overlap", bounds[0].bottom <= bounds[1].top)

        top.performClick()
        bottom.performClick()
        compose.runOnIdle {
            assertEquals(1, topClicks)
            assertEquals(1, bottomClicks)
        }
    }

    @Test
    fun aLightControlIsANeutralSurface() {
        val colorScheme = lightColorScheme()
        compose.setContent {
            MaterialTheme(colorScheme = colorScheme) {
                VerticalTwinControl(
                    topIcon = SimtIcons.Plus,
                    bottomIcon = SimtIcons.Minus,
                    topContentDescription = "Zoom in",
                    bottomContentDescription = "Zoom out",
                    onTopClick = {},
                    onBottomClick = {},
                    modifier = Modifier.testTag("twin"),
                )
            }
        }

        val pixels = compose.onNodeWithTag("twin").captureToImage().toPixelMap()
        // Beside the icons, near the top and the bottom, where a gradient would differ most.
        assertEquals(colorScheme.surface, pixels[pixels.width / 5, pixels.height / 5])
        assertEquals(colorScheme.surface, pixels[pixels.width / 5, pixels.height * 4 / 5])
    }

    @Test
    fun enabledStateRecompositionSuppressesOnlyTheDisabledHalf() {
        var topClicks = 0
        var bottomClicks = 0
        var topEnabled by mutableStateOf(false)
        var bottomEnabled by mutableStateOf(true)
        compose.setContent {
            MaterialTheme {
                VerticalTwinControl(
                    topIcon = SimtIcons.Plus,
                    bottomIcon = SimtIcons.Minus,
                    topContentDescription = "Zoom in",
                    bottomContentDescription = "Zoom out",
                    onTopClick = { topClicks++ },
                    onBottomClick = { bottomClicks++ },
                    topEnabled = topEnabled,
                    bottomEnabled = bottomEnabled,
                    modifier = Modifier,
                )
            }
        }

        val top = compose.onNodeWithContentDescription("Zoom in")
        val bottom = compose.onNodeWithContentDescription("Zoom out")
        top.assertIsNotEnabled()
        bottom.assertIsEnabled()
        top.performClick()
        bottom.performClick()
        compose.runOnIdle {
            assertEquals(0, topClicks)
            assertEquals(1, bottomClicks)
            topEnabled = true
            bottomEnabled = false
        }

        top.assertIsEnabled()
        bottom.assertIsNotEnabled()
        top.performClick()
        bottom.performClick()
        compose.runOnIdle {
            assertEquals(1, topClicks)
            assertEquals(1, bottomClicks)
        }
    }

    @Test
    fun aLongPressNamesEachHalfAlsoWhenItIsOffAndClicksNeither() {
        var clicks = 0
        compose.setContent {
            MaterialTheme {
                VerticalTwinControl(
                    topIcon = SimtIcons.Plus,
                    bottomIcon = SimtIcons.Minus,
                    topContentDescription = "Zoom in",
                    bottomContentDescription = "Zoom out",
                    onTopClick = { clicks++ },
                    onBottomClick = { clicks++ },
                    bottomEnabled = false,
                )
            }
        }

        for (name in listOf("Zoom in", "Zoom out")) {
            compose.onNodeWithContentDescription(name).performTouchInput { longClick() }
            compose.onNodeWithText(name).assertExists()
        }
        compose.runOnIdle { assertEquals(0, clicks) }
    }

    @Test
    fun theControlHasTheDefaultSize() {
        compose.setContent {
            MaterialTheme { ZoomControl() }
        }

        compose
            .onNodeWithTag("twin")
            .assertWidthIsEqualTo(VerticalTwinControlDefaults.Size.width)
            .assertHeightIsEqualTo(VerticalTwinControlDefaults.Size.height)
    }

    @Test
    fun aTapAtTheEdgeOutsideTheCapsuleClicksItsHalf() {
        var topClicks = 0
        var bottomClicks = 0
        compose.setContent {
            MaterialTheme { ZoomControl(onTopClick = { topClicks++ }, onBottomClick = { bottomClicks++ }) }
        }

        val control = compose.onNodeWithTag("twin")
        control.performTouchInput { click(topLeft + Offset(0.5f, 0.5f)) }
        compose.runOnIdle {
            assertEquals(1, topClicks)
            assertEquals(0, bottomClicks)
        }
        control.performTouchInput { click(bottomRight - Offset(0.5f, 0.5f)) }
        compose.runOnIdle {
            assertEquals(1, topClicks)
            assertEquals(1, bottomClicks)
        }
    }

    @Test
    fun aDarkCapsuleLeavesTheRestOfItsBoundsClear() {
        val behind = Color.Red
        compose.setContent {
            MaterialTheme(colorScheme = darkColorScheme()) {
                Box(Modifier.background(behind).testTag("behind")) { ZoomControl() }
            }
        }

        val pixels = compose.onNodeWithTag("behind").captureToImage().toPixelMap()
        // A corner and the middle of each side, inside the bounds and outside the capsule.
        val outside =
            listOf(
                1 to 1,
                pixels.width / 2 to 1,
                pixels.width / 2 to pixels.height - 2,
                1 to pixels.height / 2,
                pixels.width - 2 to pixels.height / 2,
            )
        outside.forEach { (x, y) -> assertEquals("at $x, $y", behind, pixels[x, y]) }
        assertNotEquals(behind, pixels[pixels.width / 2, pixels.height / 2])
    }

    @Composable
    private fun ZoomControl(
        onTopClick: () -> Unit = {},
        onBottomClick: () -> Unit = {},
    ) {
        VerticalTwinControl(
            topIcon = SimtIcons.Plus,
            bottomIcon = SimtIcons.Minus,
            topContentDescription = "Zoom in",
            bottomContentDescription = "Zoom out",
            onTopClick = onTopClick,
            onBottomClick = onBottomClick,
            modifier = Modifier.testTag("twin"),
        )
    }
}
