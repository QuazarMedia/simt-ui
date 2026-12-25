package app.simt.ui.effects

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.math.abs

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class DetentScaleTest {
    @get:Rule
    val compose = createComposeRule()

    private var key by mutableStateOf<String?>(null)
    private var motion by mutableStateOf(true)
    private lateinit var scale: State<Float>

    private fun show(
        initial: String? = null,
        tier: CosmosTier = CosmosTier.FULL,
    ) {
        key = initial
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
                scale = rememberDetentScale(key)
            }
        }
        compose.mainClock.advanceTimeByFrame()
    }

    private fun change(to: String?) {
        compose.runOnUiThread {
            key = to
            Snapshot.sendApplyNotifications()
        }
    }

    private fun frames(count: Int = 20): List<Float> =
        List(count) {
            compose.mainClock.advanceTimeByFrame()
            scale.value
        }

    private fun assertPulse(values: List<Float>) {
        assertTrue("$values", values.max() > 1.04f && values.max() <= 1.06f)
        assertEquals(1f, values.last(), 0f)
    }

    private fun assertStill(values: List<Float>) {
        assertTrue("$values", values.all { it == 1f })
    }

    @Test
    fun aNewKeyPulsesOnce() {
        show()
        change("north")
        val values = frames()
        assertPulse(values)
        // Over within 150 ms and the frames Compose needs to start.
        assertEquals(1f, values[12], 0f)

        change("east")
        assertPulse(frames())
    }

    @Test
    fun firstCompositionAndTheSameKeyPlayNothing() {
        show(initial = "north")
        assertStill(frames())
        change("north")
        assertStill(frames())
    }

    @Test
    fun aChangeToNullPlaysNothingAndTheSameKeyAfterItPulses() {
        show(initial = "north")
        change(null)
        assertStill(frames())
        change("north")
        assertPulse(frames())
    }

    @Test
    fun aChangeToNullMidWayStillEndsAtRest() {
        show()
        change("north")
        frames(5)
        change(null)
        val values = frames()
        assertEquals(1f, values.last(), 0f)
    }

    @Test
    fun aNewKeyMidWayStartsFromTheCurrentScale() {
        show()
        change("north")
        val before = frames(5).last()
        assertTrue("$before", before > 1.02f)
        change("east")
        val values = frames()
        assertTrue("$before then $values", abs(values.first() - before) < 0.03f && values.first() > 1.01f)
        assertPulse(values)
    }

    @Test
    fun staysStillWithMotionOff() {
        motion = false
        show()
        change("north")
        assertStill(frames())
    }

    @Test
    fun staysStillOnTheReducedTier() {
        show(tier = CosmosTier.REDUCED)
        change("north")
        assertStill(frames())
    }

    @Test
    fun staysStillOnTheStaticTier() {
        show(tier = CosmosTier.STATIC)
        change("north")
        assertStill(frames())
    }
}
