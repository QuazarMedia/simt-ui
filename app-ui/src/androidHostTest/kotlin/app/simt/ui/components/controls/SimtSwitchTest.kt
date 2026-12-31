package app.simt.ui.components.controls

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.width
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.PixelMap
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.input.InputMode
import androidx.compose.ui.input.InputModeManager
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalInputModeManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsOff
import androidx.compose.ui.test.assertIsOn
import androidx.compose.ui.test.assertTouchHeightIsEqualTo
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.isToggleable
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.requestFocus
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.forms.SettingLine
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.hypot

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
class SimtSwitchTest {
    @get:Rule
    val compose = createComposeRule()

    private var checked by mutableStateOf(false)
    private var scheme by mutableStateOf(Plain)
    private val changes = mutableListOf<Boolean>()
    private lateinit var inputMode: InputModeManager

    private fun show(
        picture: Boolean = true,
        enabled: Boolean = true,
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        direction: LayoutDirection = LayoutDirection.Ltr,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalDensity provides Density(if (picture) SCALE.toFloat() else 1f),
                LocalLayoutDirection provides direction,
                LocalCosmosTier provides tier,
                LocalUiMotionEnabled provides motion,
            ) {
                inputMode = LocalInputModeManager.current
                MaterialTheme(scheme) {
                    Box(Modifier.testTag(ROOM).background(Color.White).padding(ROOM_PADDING.dp)) {
                        SimtSwitch(
                            checked = checked,
                            onCheckedChange =
                                if (picture) {
                                    null
                                } else {
                                    {
                                        changes.add(it)
                                        checked = it
                                    }
                                },
                            modifier = Modifier.testTag(TAG),
                            enabled = enabled,
                        )
                    }
                }
            }
        }
    }

    private fun switch() = compose.onNodeWithTag(TAG)

    private fun pixels(): PixelMap = switch().captureToImage().toPixelMap()

    /**
     * The middle of the thumb, in dp from the left. It is read on a row under the hexagon, between
     * the ends of the capsule, where only the blades of the [Plain] scheme are red.
     */
    private fun thumb(): Float {
        val pixels = pixels()
        val red = (8 * SCALE until 44 * SCALE).filter { pixels[it, 26 * SCALE].run { red > 0.9f && green < 0.9f } }
        return (red.first() + red.last() + 1) / 2f / SCALE
    }

    private fun check(on: Boolean) {
        compose.runOnUiThread {
            checked = on
            Snapshot.sendApplyNotifications()
        }
    }

    private fun frames(count: Int) = repeat(count) { compose.mainClock.advanceTimeByFrame() }

    private fun startHeld(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
    ) {
        show(tier = tier, motion = motion)
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
    }

    @Test
    fun itIsASwitchThatSaysItsStateAndTogglesOnAClick() {
        show(picture = false)

        switch()
            .assert(SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Switch))
            .assertIsOff()
            .assertTouchHeightIsEqualTo(48.dp)
            .assertWidthIsEqualTo(52.dp)
            .performClick()
        switch().assertIsOn().performClick().assertIsOff()
        assertEquals(listOf(true, false), changes)
    }

    @Test
    fun keyboardFocusDrawsARingSetOffOutsideTheCapsule() {
        show(picture = false)
        // In dp of the room: the switch is 8 dp lower than its touch target, and the ring 2 dp off.
        val middle = ROOM_PADDING + 26
        val top = ROOM_PADDING + 8

        fun above(distance: Int) = compose.onNodeWithTag(ROOM).captureToImage().toPixelMap()[middle, top - distance]
        assertEquals(Color.White, above(3))

        compose.runOnIdle { assertTrue(inputMode.requestInputMode(InputMode.Keyboard)) }
        switch().requestFocus()

        for (name in listOf("dark", "light")) {
            scheme = schemes.getValue(name)
            compose.waitForIdle()
            assertEquals(name, scheme.primary, above(3))
            assertEquals(name, Color.White, above(1))
        }
    }

    @Test
    fun theRingIsWholeAtTheEndOfASettingLine() {
        compose.setContent {
            inputMode = LocalInputModeManager.current
            CompositionLocalProvider(LocalDensity provides Density(1f)) {
                MaterialTheme(Plain.copy(primary = Color.Blue)) {
                    Box(Modifier.testTag(ROOM).background(Color.White).padding(ROOM_PADDING.dp)) {
                        SettingLine("Label", checked = false, onCheckedChange = {}, modifier = Modifier.width(200.dp))
                    }
                }
            }
        }
        compose.runOnIdle { assertTrue(inputMode.requestInputMode(InputMode.Keyboard)) }
        compose.onNode(isToggleable()).requestFocus()
        compose.waitForIdle()

        // 3 dp past the end of the line, level with the middle of its 48 dp row.
        val pixels = compose.onNodeWithTag(ROOM).captureToImage().toPixelMap()
        assertEquals(Color.Blue, pixels[ROOM_PADDING + 200 + 2, ROOM_PADDING + 24])
    }

    @Test
    fun disabledItDoesNotChange() {
        show(picture = false, enabled = false)

        switch().assertIsNotEnabled().performClick().assertIsOff()
        assertTrue(changes.isEmpty())
    }

    @Test
    fun disabledItIsShownAtThirtyEightPercent() {
        show(enabled = false)

        // A blade, red over the white behind it.
        assertEquals(1f - 0.38f, pixels()[16 * SCALE, 26 * SCALE].green, 0.02f)
    }

    @Test
    fun withoutACallbackItIsOnlyAPictureOfItsOwnSize() {
        show()

        val config = switch().assertWidthIsEqualTo(52.dp).assertHeightIsEqualTo(32.dp).fetchSemanticsNode().config
        assertFalse(SemanticsProperties.Role in config)
        assertFalse(SemanticsProperties.ToggleableState in config)
        assertFalse(SemanticsActions.OnClick in config)
    }

    @Test
    fun aCheckedSwitchStartsAtRest() {
        checked = true
        compose.mainClock.autoAdvance = false
        show()
        frames(1)

        assertEquals(ON, thumb(), NEAR)
    }

    @Test
    fun rightToLeftMirrorsTheTravel() {
        show(direction = LayoutDirection.Rtl)
        assertEquals(ON, thumb(), NEAR)

        check(true)
        compose.waitForIdle()

        assertEquals(OFF, thumb(), NEAR)
    }

    @Test
    fun withFullMotionTheThumbTravels() {
        startHeld()

        check(true)
        frames(6)
        val midway = thumb()
        assertTrue("$midway", midway > OFF + 3 && midway < ON - 3)

        compose.mainClock.advanceTimeBy(1000)
        assertEquals(ON, thumb(), NEAR)
    }

    @Test
    fun aChangeInMidFlightTurnsItRoundFromWhereItIs() {
        startHeld()
        check(true)
        frames(6)
        val turnedAt = thumb()

        check(false)
        frames(1)
        val next = thumb()
        // No jump back: the spring still has its speed toward the other side.
        assertTrue("$turnedAt then $next", next >= turnedAt - 0.5f && next < ON)

        frames(6)
        val back = thumb()
        assertTrue("$back", back < next && back > OFF)
        compose.mainClock.advanceTimeBy(1000)
        assertEquals(OFF, thumb(), NEAR)
    }

    @Test
    fun withReducedTierTheNewStateFadesInWithoutTravel() {
        startHeld(tier = CosmosTier.REDUCED)

        check(true)
        frames(4)
        assertEquals(ON, thumb(), NEAR)
        val faint = pixels()[36 * SCALE, 26 * SCALE].green
        assertTrue("$faint", faint in 0.1f..0.9f)

        compose.mainClock.advanceTimeBy(200)
        assertEquals(0f, pixels()[36 * SCALE, 26 * SCALE].green, 0.02f)
    }

    @Test
    fun withStaticTierTheNewStateIsThereAtOnce() {
        startHeld(tier = CosmosTier.STATIC)

        check(true)
        frames(3)

        assertEquals(ON, thumb(), NEAR)
    }

    @Test
    fun withMotionOffTheNewStateIsThereAtOnce() {
        startHeld(motion = false)

        check(true)
        frames(3)

        assertEquals(ON, thumb(), NEAR)
    }

    @Test
    fun theBladesStandOutFromTheTrackAroundThemInEveryScheme() {
        show()
        for ((name, colors) in schemes) {
            for (on in listOf(false, true)) {
                scheme = colors
                checked = on
                compose.waitForIdle()
                val x = if (on) ON else OFF
                val pixels = pixels()

                val ratio = contrast(pixels.commonColor(x, 9f..11f), pixels.commonColor(x, 12.75f..13.75f))
                assertTrue("$name, on=$on: $ratio", ratio >= 3f)
            }
        }
    }

    @Test
    fun theOpenShutterShowsGoldInTheDarkAndThePrimaryElsewhere() {
        checked = true
        show()
        for ((name, colors) in schemes) {
            scheme = colors
            compose.waitForIdle()
            val expected = if (name == "dark") Color(0xFFFFC766) else colors.primary

            assertEquals(name, expected, pixels()[36 * SCALE, 16 * SCALE])
        }
    }

    /** The colour most pixels have at [radii] dp from the middle of a thumb at [x]. */
    private fun PixelMap.commonColor(
        x: Float,
        radii: ClosedFloatingPointRange<Float>,
    ): Color =
        (0 until width)
            .flatMap { column -> (0 until height).map { row -> column to row } }
            .filter { (column, row) -> hypot((column + 0.5f) / SCALE - x, (row + 0.5f) / SCALE - 16f) in radii }
            .groupingBy { (column, row) -> this[column, row] }
            .eachCount()
            .maxBy { it.value }
            .key

    private fun contrast(
        first: Color,
        second: Color,
    ): Float {
        val (darker, lighter) = listOf(first.luminance(), second.luminance()).sorted()
        return (lighter + 0.05f) / (darker + 0.05f)
    }

    private companion object {
        const val TAG = "switch"
        const val ROOM = "room"
        const val ROOM_PADDING = 8
        const val SCALE = 4
        const val OFF = 16f
        const val ON = 36f
        const val NEAR = 1.5f

        /** Red blades on a white track, off and on. */
        val Plain =
            lightColorScheme(
                background = Color.White,
                surfaceContainerHighest = Color.White,
                primary = Color.White,
                outline = Color.Red,
                onPrimary = Color.Red,
            )

        /** The roles of the SIMT theme that the switch draws with. */
        val schemes: Map<String, ColorScheme> =
            mapOf(
                "dark" to
                    darkColorScheme(
                        background = Color(0xFF1A0F22),
                        surfaceContainerHighest = Color(0xFF352040),
                        outline = Color(0xFF9A8294),
                        primary = Color(0xFFFF8C42),
                        onPrimary = Color(0xFF2B1000),
                    ),
                "light" to
                    lightColorScheme(
                        background = Color(0xFFFFF8F4),
                        surfaceContainerHighest = Color(0xFFEAE2D9),
                        outline = Color(0xFF6E625A),
                        primary = Color(0xFFC24400),
                        onPrimary = Color.White,
                    ),
                "red" to
                    darkColorScheme(
                        background = Color(0xFF0A0000),
                        surfaceContainerHighest = Color(0xFF330000),
                        outline = Color(0xFF660000),
                        primary = Color(0xFFC80000),
                        onPrimary = Color(0xFF0A0000),
                    ),
            )
    }
}
