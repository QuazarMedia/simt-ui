package app.simt.ui.components.controls

import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertContentDescriptionContains
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.instruments.Ink
import app.simt.ui.components.instruments.ink
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
class SimtSegmentedButtonTest {
    @get:Rule
    val compose = createComposeRule()

    private var selected by mutableIntStateOf(0)
    private var place by mutableFloatStateOf(0f)
    private val picked = mutableListOf<Int>()
    private lateinit var view: View

    private fun show(
        labels: List<String> = listOf("Dial", "Maps", "Sky"),
        pager: Boolean = false,
        direction: LayoutDirection = LayoutDirection.Ltr,
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        fontScale: Float = 1f,
        width: Int = 300,
        spoken: Map<String, String> = emptyMap(),
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalLayoutDirection provides direction,
                LocalDensity provides Density(1f, fontScale),
                LocalCosmosTier provides tier,
                LocalUiMotionEnabled provides motion,
            ) {
                MaterialTheme(lightColorScheme(secondaryContainer = Color.Red)) {
                    view = LocalView.current
                    Column(Modifier.width(width.dp)) {
                        SimtSegmentedButton(
                            options =
                                labels.mapIndexed { index, label ->
                                    val badge: (@Composable () -> Unit)? = if (index == 2) ({ Icon(SimtIcons.Lock, "Locked") }) else null
                                    SimtSegment(label, badge = badge, contentDescription = spoken[label])
                                },
                            selectedIndex = selected,
                            onSelect = {
                                picked.add(it)
                                selected = it
                            },
                            modifier = Modifier.fillMaxWidth().testTag("bar"),
                            position = if (pager) ({ place }) else null,
                        )
                    }
                }
            }
        }
    }

    private fun thumb(): Ink = compose.ink("bar")

    private fun centre(label: String): Float {
        val bounds = compose.onNodeWithText(label).getUnclippedBoundsInRoot()
        return (bounds.left.value + bounds.right.value) / 2
    }

    private fun frames(count: Int) {
        compose.waitForIdle()
        repeat(count) { compose.mainClock.advanceTimeByFrame() }
        compose.waitForIdle()
    }

    private fun haptic() = shadowOf(view).lastHapticFeedbackPerformed()

    @Test
    fun aTapSelectsAndTicksOnceAndTheSelectedOptionStaysSilent() {
        show()
        compose.onNodeWithText("Dial").performClick()
        compose.waitForIdle()
        assertEquals(-1, haptic())

        compose.onNodeWithText("Maps").performClick()
        compose.waitForIdle()

        assertEquals(listOf(0, 1), picked)
        assertEquals(HapticFeedbackConstants.SEGMENT_TICK, haptic())
        compose.onNodeWithText("Maps").assertIsSelected()
        compose.onNodeWithText("Dial").assertIsNotSelected()
    }

    @Test
    fun aChangeFromOutsideDoesNotTick() {
        show()
        selected = 2
        compose.waitForIdle()
        assertEquals(-1, haptic())
    }

    @Test
    fun eachOptionIsATabWithAtLeastFortyEightDpAndTheBadgeIsRead() {
        show()
        val tab = SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab)
        listOf("Dial", "Maps", "Sky").forEach {
            compose.onNodeWithText(it).assert(tab).assertTouchHeightIsEqualTo(48.dp)
        }
        compose.onNodeWithText("Sky").assertContentDescriptionContains("Locked")
        compose.onNode(SemanticsMatcher.keyIsDefined(SemanticsProperties.SelectableGroup)).assertExists()
        // The thumb looks lower than the touch area.
        assertTrue(thumb().bottom - thumb().top + 1 <= 36)
    }

    @Test
    fun aDescribedOptionIsOneTabThatSaysTheNameInsteadOfTheLabel() {
        show(labels = listOf("2D", "3D", "4D"), spoken = mapOf("2D" to "Ruler, 2D", "4D" to "Time, 4D"))
        val tab = compose.onNodeWithContentDescription("Ruler, 2D")
        tab.assertIsSelected().assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Tab))
        tab.assertContentDescriptionEquals("Ruler, 2D")
        compose.onNodeWithContentDescription("Time, 4D").assertContentDescriptionEquals("Time, 4D", "Locked")
        compose.onNodeWithText("2D").assertDoesNotExist()
        compose.onNodeWithText("3D").assertExists()
    }

    @Test
    fun aDescriptionTakesNoRoom() {
        var name by mutableStateOf<String?>(null)
        compose.setContent {
            SimtSegmentedButton(listOf(SimtSegment("2D", contentDescription = name), SimtSegment("3D")), 0, {}, Modifier.testTag("bar"))
        }
        val plain = compose.onNodeWithTag("bar").getUnclippedBoundsInRoot()

        name = "A ruler that measures in two dimensions"

        compose.onNodeWithContentDescription(name!!).assertExists()
        assertEquals(plain, compose.onNodeWithTag("bar").getUnclippedBoundsInRoot())
    }

    @Test
    fun optionsFillTheWidthAndTheThumbSitsUnderTheSelectedOne() {
        selected = 1
        show()
        assertEquals(centre("Maps"), thumb().meanX.toFloat(), 2f)
        assertEquals(300f, compose.onNodeWithTag("bar").getUnclippedBoundsInRoot().run { right - left }.value, 1f)
    }

    @Test
    fun theThumbFollowsThePositionBetweenOptions() {
        show(pager = true)
        place = 1.5f
        compose.waitForIdle()

        assertEquals((centre("Maps") + centre("Sky")) / 2, thumb().meanX.toFloat(), 3f)
    }

    @Test
    fun rightToLeftMirrorsTheOrderAndTheThumb() {
        show(pager = true, direction = LayoutDirection.Rtl)
        assertTrue(centre("Dial") > centre("Maps"))
        assertTrue(centre("Maps") > centre("Sky"))
        assertEquals(centre("Dial"), thumb().meanX.toFloat(), 2f)
        place = 2f
        compose.waitForIdle()
        assertEquals(centre("Sky"), thumb().meanX.toFloat(), 2f)
    }

    @Test
    fun withFullMotionTheThumbGlides() {
        show()
        compose.mainClock.autoAdvance = false
        compose.runOnUiThread { selected = 2 }
        frames(4)
        val midway = thumb().meanX
        assertTrue(midway > centre("Dial") + 5 && midway < centre("Sky") - 5)
        compose.mainClock.advanceTimeBy(1000)
        assertEquals(centre("Sky"), thumb().meanX.toFloat(), 2f)
    }

    @Test
    fun withStaticTierTheThumbIsThereAtOnce() {
        show(tier = CosmosTier.STATIC)
        compose.mainClock.autoAdvance = false
        compose.runOnUiThread { selected = 2 }
        frames(3)
        assertEquals(centre("Sky"), thumb().meanX.toFloat(), 2f)
    }

    @Test
    fun withReducedTierTheThumbFadesInAtTheNewOptionWithoutTravel() {
        show(tier = CosmosTier.REDUCED)
        compose.mainClock.autoAdvance = false
        compose.runOnUiThread { selected = 2 }
        frames(4)
        // Half faded: already at the new option, not yet at full strength.
        val faint = compose.ink("bar") { it.red > 0.93f && it.green in 0.1f..0.85f }
        assertEquals(centre("Sky"), faint.meanX.toFloat(), 4f)
        compose.mainClock.advanceTimeBy(200)
        assertEquals(centre("Sky"), thumb().meanX.toFloat(), 2f)
    }

    @Test
    fun optionsThatDoNotFitScrollAndTheSelectedOneIsBroughtIntoView() {
        val labels = listOf("Compass", "Small map", "Plumb bob", "Launcher", "Lumina", "Telescope", "Horizon")
        show(labels = labels, width = 240, fontScale = 2f)
        selected = 6
        compose.waitForIdle()

        compose.onNodeWithText("Horizon").assertIsDisplayed()
        assertEquals(centre("Horizon"), thumb().meanX.toFloat(), 3f)
        labels.forEach {
            val bounds = compose.onNodeWithText(it, useUnmergedTree = true).getUnclippedBoundsInRoot()
            // One line, never squeezed onto two or cut.
            assertTrue((bounds.bottom - bounds.top).value < 48f)
            assertTrue((bounds.right - bounds.left).value > it.length * 8f)
        }
    }

    @Test(expected = IllegalArgumentException::class)
    fun oneOptionIsRefused() {
        show(labels = listOf("Dial"))
    }
}
