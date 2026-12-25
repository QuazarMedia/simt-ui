package app.simt.ui.effects

import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import app.simt.ui.internal.platform.hapticConstant
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class HapticsTest {
    @get:Rule
    val compose = createComposeRule()

    private var now = 0L
    private val played = mutableListOf<SimtHaptic>()
    private var enabled = true
    private val haptics = GatedHaptics({ enabled }, HapticCooldown { now }) { played += it }

    @Test
    fun aHapticPlaysAtMostOncePerCooldown() {
        haptics.perform(SimtHaptic.TICK)
        now = 49
        haptics.perform(SimtHaptic.TICK)
        haptics.perform(SimtHaptic.DETENT)
        now = 50
        haptics.perform(SimtHaptic.TICK)

        assertEquals(listOf(SimtHaptic.TICK, SimtHaptic.DETENT, SimtHaptic.TICK), played)
    }

    @Test
    fun nothingPlaysWhenHapticsAreOffAndNoCooldownIsSpent() {
        enabled = false
        haptics.perform(SimtHaptic.CONFIRM)
        enabled = true
        haptics.perform(SimtHaptic.CONFIRM)

        assertEquals(listOf(SimtHaptic.CONFIRM), played)
    }

    @Test
    fun rememberedHapticsReadTheLatestPolicyAtCallTime() {
        var allowed by mutableStateOf(false)
        lateinit var view: View
        lateinit var remembered: SimtHaptics
        compose.setContent {
            CompositionLocalProvider(LocalUiHapticsEnabled provides allowed) {
                view = LocalView.current
                remembered = rememberSimtHaptics()
            }
        }
        val first = remembered

        compose.runOnIdle { first.perform(SimtHaptic.PRESS) }
        assertEquals(-1, shadowOf(view).lastHapticFeedbackPerformed())

        allowed = true
        compose.runOnIdle { first.perform(SimtHaptic.PRESS) }
        assertEquals(HapticFeedbackConstants.VIRTUAL_KEY, shadowOf(view).lastHapticFeedbackPerformed())
    }

    @Test
    @Config(sdk = [34])
    fun newestAndroidConstants() {
        assertConstants(
            HapticFeedbackConstants.SEGMENT_TICK,
            HapticFeedbackConstants.VIRTUAL_KEY,
            HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE,
            HapticFeedbackConstants.DRAG_START,
            HapticFeedbackConstants.GESTURE_END,
            HapticFeedbackConstants.CONFIRM,
            HapticFeedbackConstants.REJECT,
        )
    }

    @Test
    @Config(sdk = [30])
    fun android30Constants() {
        assertConstants(
            HapticFeedbackConstants.CLOCK_TICK,
            HapticFeedbackConstants.VIRTUAL_KEY,
            HapticFeedbackConstants.CONTEXT_CLICK,
            HapticFeedbackConstants.LONG_PRESS,
            HapticFeedbackConstants.GESTURE_END,
            HapticFeedbackConstants.CONFIRM,
            HapticFeedbackConstants.REJECT,
        )
    }

    @Test
    @Config(sdk = [28])
    fun oldestAndroidConstants() {
        assertConstants(
            HapticFeedbackConstants.CLOCK_TICK,
            HapticFeedbackConstants.VIRTUAL_KEY,
            HapticFeedbackConstants.CONTEXT_CLICK,
            HapticFeedbackConstants.LONG_PRESS,
            HapticFeedbackConstants.VIRTUAL_KEY_RELEASE,
            HapticFeedbackConstants.CONTEXT_CLICK,
            HapticFeedbackConstants.LONG_PRESS,
        )
    }

    private fun assertConstants(vararg expected: Int) {
        assertEquals(expected.toList(), SimtHaptic.entries.map(::hapticConstant))
    }
}
