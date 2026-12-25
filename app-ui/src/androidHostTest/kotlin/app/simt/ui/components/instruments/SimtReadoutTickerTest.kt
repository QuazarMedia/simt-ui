package app.simt.ui.components.instruments

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.width
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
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
@Config(sdk = [36], qualifiers = "w360dp-h800dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtReadoutTickerTest {
    @get:Rule
    val compose = createComposeRule()

    private var value by mutableStateOf("11")
    private var unit by mutableStateOf<String?>(null)
    private var width by mutableStateOf(300.dp)

    private fun show(
        rolls: Boolean = false,
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        direction: LayoutDirection = LayoutDirection.Ltr,
        fontScale: Float = 1f,
        align: TextAlign = TextAlign.Unspecified,
        label: String? = null,
        words: String? = null,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalCosmosTier provides tier,
                LocalUiMotionEnabled provides motion,
                LocalLayoutDirection provides direction,
                LocalDensity provides Density(1f, fontScale),
            ) {
                Box(Modifier.width(width).testTag("box").background(Color.White)) {
                    SimtReadoutTicker(
                        value = value,
                        modifier = Modifier.testTag("readout").then(if (align == TextAlign.Unspecified) Modifier else Modifier.fillMaxWidth()),
                        unit = unit,
                        label = label,
                        style = TextStyle(textAlign = align),
                        minFontSize = 32.sp,
                        maxFontSize = 64.sp,
                        color = Color.Red,
                        secondaryColor = Color.Blue,
                        rolls = rolls,
                        contentDescription = words,
                    )
                }
            }
        }
    }

    private fun size(): IntSize {
        compose.waitForIdle()
        return compose.onNodeWithTag("readout").fetchSemanticsNode().size
    }

    private fun picture(): List<Pair<Int, Int>> {
        compose.waitForIdle()
        return compose.ink("box").points
    }

    private fun blue(): Ink = compose.ink("box") { it.blue > 0.5f && it.red < 0.5f }

    private fun change(to: String) {
        compose.runOnUiThread {
            value = to
            Snapshot.sendApplyNotifications()
        }
    }

    private fun frame(count: Int = 1) = repeat(count) { compose.mainClock.advanceTimeByFrame() }

    /** The picture of [from] and of [to], then stops the clock a few frames into the change. */
    private fun midWay(
        from: String,
        to: String,
        frames: Int = 5,
    ): Triple<Ink, Ink, Ink> {
        value = to
        compose.waitForIdle()
        val after = compose.ink("box")
        value = from
        compose.waitForIdle()
        val before = compose.ink("box")
        compose.mainClock.autoAdvance = false
        change(to)
        frame(frames)
        return Triple(before, compose.ink("box"), after)
    }

    private fun Ink.column(range: IntRange) = points.filter { it.first in range }

    @Test
    fun theHeightDoesNotDependOnTheValue() {
        show()
        val heights =
            listOf("1", "8888888888888888888888", "-12.5°", "١٢٣", "", "gjÅ").map {
                value = it
                size().height
            }

        assertEquals(1, heights.distinct().size)
        assertEquals(80, heights.first())
    }

    @Test
    fun aLongValueShrinksToItsWidthOnOneLine() {
        show()
        value = "8"
        val short = picture()
        value = "88888888888"
        val long = compose.also { it.waitForIdle() }.ink("box")

        assertTrue(long.right < 300)
        assertTrue(long.right > 270)
        assertTrue(long.bottom - long.top < Ink(short, 0, 0).let { it.bottom - it.top })
        assertTrue(size().width <= 300)
    }

    @Test
    fun belowTheSmallestSizeItIsDrawnSmallerAndNeverCut() {
        width = 100.dp
        value = "888888888888888888"
        show(fontScale = 2f)
        compose.waitForIdle()
        val ink = compose.ink("box")

        // Every digit is there: the last one ends at the edge.
        assertTrue("${ink.right}", ink.right in 90..99)
        val height = size().height
        value = "1"
        assertEquals(height, size().height)
    }

    @Test
    fun aScreenReaderGetsOneNodeWithTheFinalValueFromTheFirstFrame() {
        unit = "km"
        show(rolls = true, label = "Distance")
        compose.onNodeWithTag("readout").assertContentDescriptionEquals("11 km, Distance")
        compose.mainClock.autoAdvance = false

        change("19")
        frame()

        compose.onNodeWithTag("readout").assertContentDescriptionEquals("19 km, Distance")
    }

    @Test
    fun theCallersWordsAreSpoken() {
        show(words = "Eleven kilometres")

        compose.onNodeWithTag("readout").assertContentDescriptionEquals("Eleven kilometres")
    }

    @Test
    fun theUnitFollowsTheNumberInReadingOrder() {
        unit = "km"
        show()
        compose.waitForIdle()
        assertTrue(blue().left > compose.ink("box").right)
    }

    @Test
    fun theUnitFollowsTheNumberRightToLeft() {
        unit = "كم"
        show(direction = LayoutDirection.Rtl)
        compose.waitForIdle()
        val number = compose.ink("box")

        assertTrue(blue().right < number.left)
        // It starts on the right.
        assertTrue("${number.right}", number.right > 280)
    }

    @Test
    fun itAlignsAsTheStyleSays() {
        show(align = TextAlign.Center)
        compose.waitForIdle()
        val ink = compose.ink("box")

        assertEquals(150.0, (ink.left + ink.right) / 2.0, 6.0)
    }

    @Test
    fun theSignStaysInFrontRightToLeft() {
        show(direction = LayoutDirection.Rtl)
        value = "-1"
        compose.waitForIdle()
        val ink = compose.ink("box")
        // The hyphen is the leftmost ink and is a low flat bar.
        val first = ink.points.filter { it.first < ink.left + 8 }

        assertTrue(first.maxOf { it.second } - first.minOf { it.second } < 12)
    }

    @Test
    fun withoutRollsANewValueIsThereAtOnce() {
        show()
        val (_, mid, after) = midWay("11", "19", frames = 2)

        assertEquals(after.points, mid.points)
    }

    @Test
    fun aRollMovesOnlyTheChangedDigitAndEndsOnTheNewValue() {
        show(rolls = true)
        val (before, mid, after) = midWay("11", "19")
        val unchanged = 0..(before.right + before.left) / 2 - 2

        assertNotEquals(before.points, mid.points)
        assertNotEquals(after.points, mid.points)
        assertEquals(before.column(unchanged), mid.column(unchanged))

        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        assertEquals(after.points, compose.ink("box").points)
    }

    @Test
    fun aRisingValueLeavesUpwardAndAFallingOneDownward() {
        show(rolls = true)
        value = "1"
        compose.waitForIdle()
        val rest = compose.ink("box")
        compose.mainClock.autoAdvance = false

        // Early in the change most of the ink is the old digit, on its way out.
        change("2")
        frame(3)
        val rising = compose.ink("box")
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
        val two = compose.ink("box")
        compose.mainClock.autoAdvance = false
        change("1")
        frame(3)
        val falling = compose.ink("box")

        assertTrue("${rest.top} ${rising.top}", rising.top < rest.top)
        assertTrue("${two.bottom} ${falling.bottom}", falling.bottom > two.bottom)
    }

    @Test
    fun aRollOnTheReducedTierFadesWithoutTravel() {
        show(rolls = true, tier = CosmosTier.REDUCED)
        val (before, mid, after) = midWay("11", "19")

        // Faded ink stays within the places of the old and the new digit.
        val faint = compose.ink("box") { it.red > 0.9f && it.green < 0.95f }
        assertTrue(faint.top >= minOf(before.top, after.top) - 1)
        assertTrue(faint.bottom <= maxOf(before.bottom, after.bottom) + 1)
        assertNotEquals(after.points, mid.points)

        // Over within 150 ms.
        frame(8)
        assertEquals(after.points, compose.ink("box").points)
    }

    @Test
    fun theStaticTierChangesAtOnce() {
        show(rolls = true, tier = CosmosTier.STATIC)
        val (_, mid, after) = midWay("11", "19", frames = 2)

        assertEquals(after.points, mid.points)
    }

    @Test
    fun motionOffChangesAtOnce() {
        show(rolls = true, motion = false)
        val (_, mid, after) = midWay("11", "19", frames = 2)

        assertEquals(after.points, mid.points)
    }

    @Test
    fun aNewValueDuringARollEndsOnTheNewest() {
        show(rolls = true)
        value = "١٩"
        compose.waitForIdle()
        val last = compose.ink("box").points
        value = "١١"
        compose.waitForIdle()
        compose.mainClock.autoAdvance = false
        change("١٥")
        frame(4)
        change("١٩")
        frame()
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()

        assertEquals(last, compose.ink("box").points)
    }

    @Test
    fun aReadingIsReadAsANumber() {
        assertEquals(-12.5, readingNumber("−12.5°")!!, 0.0)
        assertEquals(1000.0, readingNumber("1,000")!!, 0.0)
        assertEquals(1234567.0, readingNumber("1.234.567")!!, 0.0)
        assertEquals(1.5, readingNumber("1,5 ")!!, 0.0)
        assertEquals(3.125, readingNumber("٣٫١٢٥")!!, 0.0)
        assertEquals(null, readingNumber("—"))
        assertEquals(1, rollDirection("999", "1,000"))
        assertEquals(1, rollDirection("٩", "١٠"))
        assertEquals(-1, rollDirection("-1", "-2"))
        assertEquals(1, replacedIndex("9.9", "10.0", 2))
        assertEquals(-1, replacedIndex("9.9", "10.0", 0))
    }
}
