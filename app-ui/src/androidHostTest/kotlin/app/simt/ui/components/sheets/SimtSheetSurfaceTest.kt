package app.simt.ui.components.sheets

import android.view.View
import androidx.compose.foundation.layout.height
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.TouchInjectionScope
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeUp
import androidx.compose.ui.test.swipeWithVelocity
import androidx.compose.ui.unit.dp
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import app.simt.ui.components.TopOverlayNavigation
import app.simt.ui.components.drawnNavigation
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalSurfaceLeaving
import app.simt.ui.theme.SimtSpacing
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w400dp-h800dp")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtSheetSurfaceTest {
    @get:Rule
    val compose = createComposeRule()

    private var shown by mutableStateOf(true)
    private var dismissals = 0
    private var leaving = false
    private lateinit var sheetView: View

    /** The close button of a sheet at its limit: under a tenth of the 800 dp window, in its header. */
    private val closeTopAtLimit = 101.dp

    private fun setSheet(
        edge: SheetEdge = SheetEdge.Bottom,
        tier: CosmosTier = CosmosTier.FULL,
        rows: Int = 3,
        isBlocking: Boolean = false,
        isScrollable: Boolean = true,
        confirm: () -> Boolean = { true },
        onSave: (() -> Unit)? = null,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier) {
                MaterialTheme {
                    if (shown) {
                        SimtSheetSurface(
                            title = "Sheet",
                            edge = edge,
                            isBlocking = isBlocking,
                            isScrollable = isScrollable,
                            confirmDismiss = confirm,
                            onSave = onSave,
                            onDismissRequest = {
                                dismissals++
                                shown = false
                            },
                        ) {
                            leaving = LocalSurfaceLeaving.current
                            val view = LocalView.current
                            SideEffect { sheetView = view }
                            repeat(rows) { Text("Row $it", Modifier.height(100.dp)) }
                        }
                    }
                }
            }
        }
        compose.waitForIdle()
    }

    /** A slow pull, so that only the distance decides. */
    private fun TouchInjectionScope.pull(distance: Float) {
        down(center)
        repeat(20) {
            moveBy(androidx.compose.ui.geometry.Offset(0f, distance / 20), delayMillis = 100)
        }
        up()
    }

    private fun pullOn(
        text: String,
        dp: Int,
    ) {
        compose.onNodeWithText(text).performTouchInput { pull(dp.dp.toPx()) }
        compose.waitForIdle()
    }

    @Test
    fun `the exit plays, then the caller is told once`() {
        setSheet()
        compose.mainClock.autoAdvance = false

        compose.onNodeWithContentDescription("Close").performClick()
        compose.mainClock.advanceTimeBy(64)
        compose.waitForIdle()

        assertEquals(0, dismissals)
        assertTrue(leaving)

        compose.mainClock.advanceTimeBy(160)
        compose.waitForIdle()

        assertEquals(1, dismissals)
    }

    @Test
    @Config(qualifiers = "+xxxhdpi")
    fun `a bottom sheet closes with an arrow down`() = assertClosesWith(SheetEdge.Bottom, TopOverlayNavigation.CloseDown)

    @Test
    @Config(qualifiers = "+xxxhdpi")
    fun `a top sheet closes with an arrow up`() = assertClosesWith(SheetEdge.Top, TopOverlayNavigation.CloseUp)

    private fun assertClosesWith(
        edge: SheetEdge,
        navigation: TopOverlayNavigation,
    ) {
        setSheet(edge = edge)
        val close = compose.onNodeWithContentDescription("Close")

        assertEquals(setOf(navigation), close.drawnNavigation(compose.density))
        close.performClick()
        compose.waitForIdle()

        assertEquals(1, dismissals)
    }

    @Test
    fun `a short pull brings the sheet back`() {
        setSheet()

        pullOn("Sheet", 60)

        assertEquals(0, dismissals)
        compose.onNodeWithText("Sheet").assertExists()
    }

    @Test
    fun `a pull past a third by the header closes it`() {
        setSheet()

        pullOn("Sheet", 300)

        assertEquals(1, dismissals)
    }

    @Test
    fun `a pull past a third by content at its start closes it`() {
        setSheet()

        pullOn("Row 0", 300)

        assertEquals(1, dismissals)
    }

    @Test
    fun `a short fling closes it`() {
        setSheet()

        compose.onNodeWithText("Sheet").performTouchInput {
            swipeWithVelocity(center, center.copy(y = center.y + 80.dp.toPx()), 3000.dp.toPx())
        }
        compose.waitForIdle()

        assertEquals(1, dismissals)
    }

    @Test
    fun `scrolled content scrolls back before it pulls the sheet`() {
        setSheet(rows = 20)
        compose.onNodeWithText("Row 3").performTouchInput { swipeUp() }
        compose.waitForIdle()

        compose.onNodeWithText("Sheet").assertExists()
        compose.onNodeWithText("Row 5").performTouchInput { pull(200.dp.toPx()) }
        compose.waitForIdle()

        assertEquals(0, dismissals)
    }

    @Test
    fun `a top sheet closes when pulled up`() {
        setSheet(edge = SheetEdge.Top)

        pullOn("Sheet", -300)

        assertEquals(1, dismissals)
    }

    @Test
    fun `a blocked sheet does not follow a pull`() {
        setSheet(isBlocking = true)

        pullOn("Sheet", 300)
        compose.onNodeWithContentDescription("Close").performClick()
        compose.waitForIdle()

        assertEquals(0, dismissals)
    }

    @Test
    fun `a question keeps the sheet for a pull and for the close button`() {
        var asked = 0
        setSheet(confirm = { asked++ < 0 })

        pullOn("Sheet", 300)
        compose.onNodeWithContentDescription("Close").performClick()
        compose.waitForIdle()

        assertEquals(2, asked)
        assertEquals(0, dismissals)
        compose.onNodeWithText("Row 0").assertExists()
    }

    @Test
    fun `a tall sheet stays under the status bar while the keyboard is open`() {
        setSheet(rows = 20)
        val insets =
            WindowInsetsCompat.Builder()
                .setInsets(WindowInsetsCompat.Type.statusBars(), Insets.of(0, 24, 0, 0))
                .setInsets(WindowInsetsCompat.Type.ime(), Insets.of(0, 0, 0, 300))
                .setVisible(WindowInsetsCompat.Type.ime(), true)
                .build()

        compose.runOnIdle { ViewCompat.dispatchApplyWindowInsets(sheetView, insets) }
        compose.waitForIdle()

        val close = compose.onNodeWithContentDescription("Close").getUnclippedBoundsInRoot()
        assertTrue("${close.top}", close.top >= 24.dp + SimtSpacing.x16)
    }

    @Test
    fun `a short sheet that does not scroll is as tall as its content`() {
        setSheet(isScrollable = false)

        val lastRow = compose.onNodeWithText("Row 2").getUnclippedBoundsInRoot()
        assertEquals((800.dp - SimtSpacing.x8).value, lastRow.bottom.value, 1f)
    }

    @Test
    fun `a tall sheet that does not scroll stops at the limit`() {
        setSheet(rows = 20, isScrollable = false, onSave = {})

        val close = compose.onNodeWithContentDescription("Close").getUnclippedBoundsInRoot()
        val save = compose.onNodeWithText("Save").getUnclippedBoundsInRoot()
        assertEquals(closeTopAtLimit.value, close.top.value, 1f)
        assertTrue("${save.bottom}", save.bottom <= 800.dp)
    }

    @Test
    fun `a tall top sheet that does not scroll keeps its actions above the limit`() {
        setSheet(edge = SheetEdge.Top, rows = 20, isScrollable = false, onSave = {})

        val save = compose.onNodeWithText("Save").getUnclippedBoundsInRoot()
        assertTrue("${save.bottom}", save.bottom <= 720.dp)
    }

    @Test
    fun `a short sheet that scrolls keeps the full height`() {
        setSheet()

        val close = compose.onNodeWithContentDescription("Close").getUnclippedBoundsInRoot()
        assertEquals(closeTopAtLimit.value, close.top.value, 1f)
    }

    @Test
    fun `saving closes without the question`() {
        var saved = 0
        setSheet(confirm = { false }, onSave = { saved++ })

        compose.onNodeWithText("Save").performClick()
        compose.waitForIdle()

        assertEquals(1, saved)
        assertEquals(1, dismissals)
    }

    @Test
    fun `a static sheet closes at once`() {
        setSheet(tier = CosmosTier.STATIC)
        compose.mainClock.autoAdvance = false

        compose.onNodeWithContentDescription("Close").performClick()
        compose.mainClock.advanceTimeBy(48)
        compose.waitForIdle()

        assertEquals(1, dismissals)
    }
}
