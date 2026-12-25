package app.simt.ui.components.feedback

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.dp
import app.simt.ui.components.instruments.Ink
import app.simt.ui.components.instruments.ink
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtCompletionMarkTest {
    @get:Rule
    val compose = createComposeRule()

    private var key by mutableStateOf(1)
    private var motion by mutableStateOf(true)

    private fun show(
        tier: CosmosTier = CosmosTier.FULL,
        words: String? = null,
    ) {
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
                Box(Modifier.size(200.dp).testTag("box").background(Color.White), Alignment.Center) {
                    SimtCompletionMark(
                        modifier = Modifier.testTag("mark"),
                        playKey = key,
                        size = 48.dp,
                        color = Color.Red,
                        checkColor = Color.Black,
                        sparkColors = listOf(Color.Blue),
                        contentDescription = words,
                    )
                }
            }
        }
        compose.mainClock.advanceTimeByFrame()
    }

    private fun frames(count: Int) = repeat(count) { compose.mainClock.advanceTimeByFrame() }

    private fun mark() = compose.ink("box") { it.red > 0.9f && it.green < 0.1f && it.blue < 0.1f }

    private fun sparks() = compose.ink("box") { it.blue > 0.9f && it.red < 0.9f && it.green < 0.9f }

    private fun anyRed() = compose.ink("box") { it.red > 0.9f && it.green < 0.95f && it.blue < 0.95f }

    /** The mark at rest is a circle of 48 in the middle. */
    private fun assertAtRest(ink: Ink) {
        assertEquals(76.0, ink.left.toDouble(), 1.0)
        assertEquals(123.0, ink.right.toDouble(), 1.0)
    }

    private fun reach(spark: Ink): Double = spark.points.maxOf { (x, y) -> kotlin.math.hypot(x + 0.5 - 100, y + 0.5 - 100) }

    @Test
    fun sparksLeaveWithinOneAndAHalfSizesThenTheMarkLandsAndNothingIsLeft() {
        show()
        var farthest = 0.0
        var seen = false
        repeat(40) {
            compose.mainClock.advanceTimeByFrame()
            val sparks = sparks()
            if (!sparks.isEmpty) {
                seen = true
                farthest = maxOf(farthest, reach(sparks))
            }
        }

        assertTrue(seen)
        assertTrue("$farthest", farthest > 48 && farthest <= 72)
        frames(40)
        assertTrue(sparks().isEmpty)
        assertAtRest(mark())
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
    }

    @Test
    fun aNewKeyPlaysOnceMoreAndTheSameKeyDoesNot() {
        show()
        frames(80)
        compose.runOnUiThread {
            key = 1
            Snapshot.sendApplyNotifications()
        }
        frames(8)
        assertTrue(sparks().isEmpty)

        compose.runOnUiThread {
            key = 2
            Snapshot.sendApplyNotifications()
        }
        frames(8)
        assertTrue(!sparks().isEmpty)
    }

    @Test
    fun theReducedTierOnlyFadesIn() {
        show(tier = CosmosTier.REDUCED)
        frames(4)
        assertTrue(sparks().isEmpty)
        // Half way it is faint but already full size.
        assertTrue(mark().isEmpty)
        assertAtRest(anyRed())

        frames(8)
        assertAtRest(mark())
    }

    @Test
    fun theStaticTierShowsItAtOnce() {
        show(tier = CosmosTier.STATIC)

        assertAtRest(mark())
        assertTrue(sparks().isEmpty)
    }

    @Test
    fun motionOffShowsItAtOnce() {
        motion = false
        show()

        assertAtRest(mark())
        assertTrue(sparks().isEmpty)
    }

    @Test
    fun motionTurnedOffMidWayEndsAtRestAndDoesNotReplay() {
        show()
        frames(8)
        compose.runOnUiThread {
            motion = false
            Snapshot.sendApplyNotifications()
        }
        frames(2)
        assertAtRest(mark())
        assertTrue(sparks().isEmpty)

        compose.runOnUiThread {
            motion = true
            Snapshot.sendApplyNotifications()
        }
        frames(8)
        assertAtRest(mark())
        assertTrue(sparks().isEmpty)
    }

    @Test
    fun itSaysNothingWithoutWords() {
        show()

        val config = compose.onNodeWithTag("mark").fetchSemanticsNode().config
        assertNull(config.getOrNull(SemanticsProperties.ContentDescription))
    }

    @Test
    fun itSaysTheWordsItIsGiven() {
        show(words = "You are there")

        compose.onNodeWithTag("mark").assertContentDescriptionEquals("You are there")
    }

    @Test
    fun theSparksStayWithinTheBudgetOfTheFormFactor() {
        assertEquals(0, particleBudget(239.dp))
        assertEquals(8, particleBudget(240.dp))
        assertEquals(8, particleBudget(599.dp))
        assertEquals(12, particleBudget(600.dp))
        assertEquals(16, particleBudget(1200.dp))
    }

    @Test
    fun aPhoneShowsEightSparks() {
        show()
        frames(8)
        val points = sparks().points.toSet()
        val left = points.toMutableSet()
        var groups = 0
        while (left.isNotEmpty()) {
            groups++
            val queue = ArrayDeque(listOf(left.first().also { left.remove(it) }))
            while (queue.isNotEmpty()) {
                val (x, y) = queue.removeFirst()
                for (dx in -1..1) {
                    for (dy in -1..1) {
                        val next = x + dx to y + dy
                        if (left.remove(next)) queue.add(next)
                    }
                }
            }
        }

        assertEquals(8, groups)
    }
}
