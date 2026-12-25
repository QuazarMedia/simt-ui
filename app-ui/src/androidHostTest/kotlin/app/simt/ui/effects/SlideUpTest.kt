package app.simt.ui.effects

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.size
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.click
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.onRoot
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.height
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w400dp-h800dp-mdpi")
class SlideUpTest {
    @get:Rule
    val compose = createComposeRule()

    private var value by mutableStateOf<String?>(null)
    private var panelHeight by mutableStateOf(200.dp)
    private val heights = mutableListOf<Int>()
    private var taps = 0

    private fun show(tier: CosmosTier = CosmosTier.FULL) {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier) {
                Column(Modifier.size(400.dp, 800.dp)) {
                    Box(Modifier.weight(1f).fillMaxWidth().testTag("above"))
                    SlideUp(value, onHeight = heights::add) { shown ->
                        Box(Modifier.fillMaxWidth().height(panelHeight).clickable { taps++ }.testTag("panel")) { Text(shown) }
                    }
                }
            }
        }
        compose.mainClock.advanceTimeByFrame()
    }

    private fun above(): Dp = compose.onNodeWithTag("above").getUnclippedBoundsInRoot().height

    private fun change(action: () -> Unit) {
        compose.runOnUiThread {
            action()
            Snapshot.sendApplyNotifications()
        }
        repeat(3) { compose.mainClock.advanceTimeByFrame() }
    }

    private fun set(next: String?) = change { value = next }

    @Test
    fun thePanelSlidesInAndWhatIsAboveMovesAlong() {
        show()
        set("first")
        compose.mainClock.advanceTimeBy(50)

        val halfway = above()
        assertTrue("$halfway", halfway < 800.dp && halfway > 600.dp)
        assertEquals(halfway, compose.onNodeWithTag("panel").getUnclippedBoundsInRoot().top)
        assertEquals("the height it ends at is known at once", listOf(0, 200), heights)

        compose.mainClock.advanceTimeBy(500)
        assertEquals(600.dp, above())
        assertEquals(listOf(0, 200), heights)
    }

    @Test
    fun theFirstFramesOnlyStartTheWay() {
        show()
        set("first")

        assertTrue("${above()}", above() < 800.dp && above() > 700.dp)
    }

    @Test
    fun thePanelLeavesWithItsLastContentAndTakesNoMoreTaps() {
        show()
        set("first")
        compose.mainClock.advanceTimeBy(500)
        set(null)

        assertEquals(0, heights.last())
        assertTrue("${above()}", above() < 800.dp)
        compose.onRoot().performTouchInput { click(Offset(200f, 795f)) }
        compose.mainClock.advanceTimeBy(500)

        assertEquals(0, taps)
        assertEquals(800.dp, above())
        compose.onNodeWithText("first").assertDoesNotExist()
    }

    @Test
    fun aPanelThatGrowsDoesSoGradually() {
        show()
        set("first")
        compose.mainClock.advanceTimeBy(500)

        change { panelHeight = 400.dp }
        compose.mainClock.advanceTimeBy(50)

        assertTrue("${above()}", above() > 400.dp && above() < 600.dp)
        assertEquals(400, heights.last())
        compose.mainClock.advanceTimeBy(500)
        assertEquals(400.dp, above())
    }

    @Test
    fun nothingMovesWhereAnimationsAreOff() {
        show(CosmosTier.STATIC)
        set("first")
        assertEquals(600.dp, above())
        set(null)
        assertEquals(800.dp, above())
    }
}
