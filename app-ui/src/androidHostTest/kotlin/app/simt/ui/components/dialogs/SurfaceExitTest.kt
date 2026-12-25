package app.simt.ui.components.dialogs

import androidx.activity.OnBackPressedDispatcher
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.clickable
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.test.click
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.window.Dialog
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalSurfaceLeaving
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

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SurfaceExitTest {
    @get:Rule
    val compose = createComposeRule()

    private var shown by mutableStateOf(true)
    private var dismissals = 0
    private var leaving = false
    private var composed = false
    private var taps = 0
    private lateinit var back: OnBackPressedDispatcher

    private fun setContent(
        tier: CosmosTier = CosmosTier.FULL,
        motion: Boolean = true,
        content: @Composable () -> Unit,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier, LocalUiMotionEnabled provides motion) {
                MaterialTheme { if (shown) content() }
            }
        }
    }

    @Composable
    private fun Body() {
        leaving = LocalSurfaceLeaving.current
        composed = true
        back = checkNotNull(LocalOnBackPressedDispatcherOwner.current).onBackPressedDispatcher
        Text("Body", Modifier.clickable { taps++ })
    }

    @Composable
    private fun Subject(
        removes: Boolean = true,
        confirm: () -> Boolean = { true },
        wrapInDialog: Boolean = true,
    ) {
        ContentDialog(
            onDismissRequest = {
                dismissals++
                if (removes) shown = false
            },
            wrapInDialog = wrapInDialog,
            confirmDismiss = confirm,
        ) { Body() }
    }

    private fun close() = compose.onNodeWithContentDescription("Close").performClick()

    private fun pause() {
        compose.mainClock.autoAdvance = false
    }

    private fun advance(millis: Long) {
        compose.mainClock.advanceTimeBy(millis)
        compose.waitForIdle()
    }

    private fun pressBack() {
        compose.runOnUiThread { back.onBackPressed() }
        compose.waitForIdle()
    }

    @Test
    fun `the exit plays, then the caller is told once`() {
        setContent { Subject() }
        compose.waitForIdle()
        pause()

        close()
        advance(64)

        assertEquals(0, dismissals)
        assertTrue(leaving)
        compose.onNodeWithText("Body").assertDoesNotExist()

        advance(160)

        assertEquals(1, dismissals)
    }

    @Test
    fun `back twice closes once`() {
        setContent { Subject() }
        compose.waitForIdle()
        pause()

        pressBack()
        advance(48)
        pressBack()
        advance(400)

        assertEquals(1, dismissals)
    }

    @Test
    fun `a caller that removes the dialog during the exit is not told`() {
        setContent { Subject() }
        compose.waitForIdle()
        pause()

        close()
        advance(48)
        shown = false
        advance(400)

        assertEquals(0, dismissals)
    }

    @Test
    fun `a caller that keeps the dialog sees it come back and can close it again`() {
        setContent { Subject(removes = false) }
        compose.waitForIdle()

        close()
        compose.waitForIdle()

        compose.onNodeWithText("Body").assertExists()
        assertFalse(leaving)

        close()
        compose.waitForIdle()

        assertEquals(2, dismissals)
    }

    @Test
    fun `a question keeps the dialog for back and for the close button`() {
        var asked = 0
        setContent { Subject(confirm = { asked++ < 0 }) }
        compose.waitForIdle()

        close()
        pressBack()
        compose.waitForIdle()

        assertEquals(2, asked)
        assertEquals(0, dismissals)
        assertFalse(leaving)
    }

    @Test
    fun `a static screen closes at once`() {
        setContent(tier = CosmosTier.STATIC) { Subject() }
        compose.waitForIdle()
        pause()

        close()
        advance(48)

        assertEquals(1, dismissals)
    }

    @Test
    fun `motion off closes at once`() {
        setContent(motion = false) { Subject() }
        compose.waitForIdle()
        pause()

        close()
        advance(48)

        assertEquals(1, dismissals)
    }

    @Test
    fun `reduced motion still plays an exit of at most 200 ms`() {
        setContent(tier = CosmosTier.REDUCED) { Subject() }
        compose.waitForIdle()
        pause()

        close()
        advance(64)
        assertEquals(0, dismissals)

        advance(136)
        assertEquals(1, dismissals)
    }

    @Test
    fun `back in a window of the caller plays the exit before it closes that window`() {
        var poppedByHost = 0
        setContent {
            Dialog(onDismissRequest = { poppedByHost++ }) { Subject(wrapInDialog = false) }
        }
        compose.waitForIdle()
        pause()

        pressBack()
        advance(64)
        assertTrue(leaving)
        assertEquals(0, dismissals)

        advance(160)
        assertEquals(1, dismissals)
        assertEquals(0, poppedByHost)
    }

    @Test
    fun `touches do not reach leaving content`() {
        setContent { Subject() }
        compose.waitForIdle()
        val body = compose.onNodeWithText("Body").fetchSemanticsNode().boundsInRoot.center
        pause()

        close()
        advance(48)
        compose.onAllNodes(androidx.compose.ui.test.isRoot())[1].performTouchInput { click(body) }
        advance(400)

        assertEquals(0, taps)
    }

    @Test
    fun `the back of a centred panel leaves before it dismisses`() {
        setContent {
            SimtDialog(onDismissRequest = {
                dismissals++
                shown = false
            }, title = { Body() })
        }
        compose.waitForIdle()
        pause()

        pressBack()
        advance(64)
        assertTrue(leaving)
        assertEquals(0, dismissals)

        advance(160)
        assertEquals(1, dismissals)
    }

    @Test
    fun `the close button of a glass panel leaves before its callback`() {
        var closed = 0
        setContent {
            SimtDialog(
                onDismissRequest = {},
                variant = SimtDialogVariant.Glass,
                text = { Body() },
                onClose = {
                    closed++
                    shown = false
                },
            )
        }
        compose.waitForIdle()
        pause()

        compose.onNodeWithContentDescription("Cancel").performClick()
        advance(64)
        assertEquals(0, closed)

        advance(160)
        assertEquals(1, closed)
    }
}
