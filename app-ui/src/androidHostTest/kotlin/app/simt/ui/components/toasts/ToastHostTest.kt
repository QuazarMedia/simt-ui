package app.simt.ui.components.toasts

import android.os.Looper
import android.view.Gravity
import android.view.ViewGroup
import android.view.Window
import android.view.WindowManager
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.AccessibilityManager
import androidx.compose.ui.platform.LocalAccessibilityManager
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertHeightIsEqualTo
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertWidthIsEqualTo
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithText
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.width
import app.simt.ui.components.layout.UNDO_MINIMUM_MILLIS
import app.simt.ui.icons.SimtIcons
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import org.robolectric.shadows.ShadowDialog
import java.time.Duration
import java.util.concurrent.TimeUnit
import java.util.concurrent.atomic.AtomicLong

/**
 * Smoke coverage for the toast kit: the surface renders its message, the host stacks every toast in
 * the controller's state, and each entry auto-dismisses after its duration.
 */
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@OptIn(ExperimentalTestApi::class)
class ToastHostTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun `toast surface renders its message`() {
        compose.setContent {
            MaterialTheme {
                ToastSurface(
                    message = "Target saved to your list",
                    icon = SimtIcons.Bolt,
                    accentColor = ToastSuccessColor,
                )
            }
        }
        compose.onNodeWithText("Target saved to your list").assertExists()
    }

    @Test
    fun `global toast host renders every toast in the stack`() {
        val controller = FakeToastController()
        compose.setContent {
            MaterialTheme {
                GlobalToastHost(controller = controller)
            }
        }
        controller.showSuccess("Pulse sent")
        controller.showInfo("Peer sent you a Pulse", icon = SimtIcons.Bolt)

        compose.onNodeWithText("Pulse sent").assertExists()
        compose.onNodeWithText("Peer sent you a Pulse").assertExists()
    }

    @Test
    fun `each toast auto-dismisses after its duration`() {
        val controller = FakeToastController()
        compose.setContent {
            MaterialTheme {
                GlobalToastHost(controller = controller)
            }
        }
        controller.showSuccess("Saving")
        compose.onNodeWithText("Saving").assertExists()
        compose.mainClock.autoAdvance = false

        // Drive both the test frame clock (the exit animation) and the main looper (the auto-dismiss
        // delay) in small steps until the stack has drained, bounded so a regression fails the test
        // instead of looping.
        val looper = shadowOf(Looper.getMainLooper())
        val deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(10)
        while (controller.uiState.value.isNotEmpty() && System.nanoTime() < deadline) {
            compose.mainClock.advanceTimeBy(16)
            looper.idleFor(Duration.ofMillis(16))
        }

        assertTrue("the toast must auto-dismiss after its duration", controller.uiState.value.isEmpty())
    }

    private var undone = 0

    @Test
    fun `toast surface without action hugs its icon and message`() {
        compose.setContent {
            MaterialTheme {
                ToastSurface("Saved", SimtIcons.Bolt, ToastSuccessColor, Modifier.testTag("toast"))
            }
        }
        val words = compose.onNodeWithText("Saved", useUnmergedTree = true).getUnclippedBoundsInRoot()
        // 16 dp padding, the 24 dp icon and an 8 dp gap before the words, 16 dp after them.
        compose.onNodeWithTag("toast").assertWidthIsEqualTo(words.width + 64.dp).assertHeightIsEqualTo(48.dp)
    }

    private fun setHost(
        controller: ToastController,
        accessibility: AccessibilityManager? = null,
        direction: LayoutDirection = LayoutDirection.Ltr,
    ) {
        compose.setContent {
            CompositionLocalProvider(
                LocalAccessibilityManager provides accessibility,
                LocalLayoutDirection provides direction,
            ) {
                MaterialTheme { GlobalToastHost(controller = controller) }
            }
        }
    }

    private fun toastWindow(): Window = requireNotNull(ShadowDialog.getLatestDialog().window)

    private fun Window.has(flag: Int): Boolean = attributes.flags and flag != 0

    private fun advance(millis: Long) {
        compose.mainClock.advanceTimeBy(millis)
        shadowOf(Looper.getMainLooper()).idleFor(Duration.ofMillis(millis))
    }

    @Test
    fun `undo is called once and the toast leaves`() {
        val controller = FakeToastController()
        setHost(controller)
        controller.showUndoable("Deleted Vega", { undone++ })
        compose.onNodeWithText("Deleted Vega").assertIsDisplayed()
        compose.mainClock.autoAdvance = false

        compose.onNodeWithText("Undo").assertHasClickAction().assertHeightIsAtLeast(48.dp).performClick()
        compose.onNodeWithText("Undo").performClick()
        compose.mainClock.autoAdvance = true

        compose.onNodeWithText("Deleted Vega").assertDoesNotExist()
        assertEquals(1, undone)
        assertTrue(controller.uiState.value.isEmpty())
    }

    @Test
    fun `the window takes touches only while a toast offers undo`() {
        val controller = FakeToastController()
        setHost(controller)
        controller.showSuccess("Saved")
        compose.waitForIdle()
        val window = toastWindow()
        assertTrue(window.has(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE))

        val id = controller.showUndoable("Deleted Vega", {}, durationMillis = null)
        compose.waitForIdle()
        assertTrue(!window.has(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE))
        assertTrue(window.has(WindowManager.LayoutParams.FLAG_NOT_TOUCH_MODAL))
        assertTrue(window.has(WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE))
        assertTrue(!window.has(WindowManager.LayoutParams.FLAG_DIM_BEHIND))
        assertEquals(Gravity.TOP or Gravity.CENTER_HORIZONTAL, window.attributes.gravity)
        assertEquals(ViewGroup.LayoutParams.WRAP_CONTENT, window.attributes.height)
        assertTrue(window.attributes.width in 1 until window.context.resources.displayMetrics.widthPixels)

        controller.showSuccess("Saved again")
        controller.dismiss(id)
        compose.waitForIdle()
        compose.onNodeWithText("Deleted Vega").assertDoesNotExist()
        assertTrue(toastWindow().has(WindowManager.LayoutParams.FLAG_NOT_TOUCHABLE))
    }

    @Test
    fun `undoable toasts stack with their own times beside the three second ones`() {
        val controller = FakeToastController()
        compose.mainClock.autoAdvance = false
        setHost(controller)
        controller.showUndoable("Deleted Vega", {}, durationMillis = 1_000L)
        controller.showUndoable("Deleted Sirius", {}, durationMillis = 2 * UNDO_MINIMUM_MILLIS)
        controller.showInfo("Peer joined", SimtIcons.Bolt)
        advance(100)
        compose.onAllNodesWithText("Undo").assertCountEquals(2)
        compose
            .onAllNodes(SemanticsMatcher.expectValue(SemanticsProperties.LiveRegion, LiveRegionMode.Polite))
            .assertCountEquals(2)

        advance(TOAST_DURATION_MILLIS + 1_000)
        compose.onNodeWithText("Peer joined").assertDoesNotExist()
        compose.onNodeWithText("Deleted Vega").assertExists()

        advance(UNDO_MINIMUM_MILLIS - TOAST_DURATION_MILLIS)
        compose.onNodeWithText("Deleted Vega").assertDoesNotExist()
        compose.onNodeWithText("Deleted Sirius").assertExists()

        advance(UNDO_MINIMUM_MILLIS)
        compose.onNodeWithText("Deleted Sirius").assertDoesNotExist()
    }

    @Test
    fun `accessibility settings lengthen the time of an undoable toast`() {
        val controller = FakeToastController()
        compose.mainClock.autoAdvance = false
        setHost(
            controller,
            object : AccessibilityManager {
                override fun calculateRecommendedTimeoutMillis(
                    originalTimeoutMillis: Long,
                    containsIcons: Boolean,
                    containsText: Boolean,
                    containsControls: Boolean,
                ): Long = if (containsText && containsControls) 3 * originalTimeoutMillis else originalTimeoutMillis
            },
        )
        controller.showUndoable("Deleted Vega", {})
        advance(2 * UNDO_MINIMUM_MILLIS)
        compose.onNodeWithText("Deleted Vega").assertExists()

        advance(2 * UNDO_MINIMUM_MILLIS)
        compose.onNodeWithText("Deleted Vega").assertDoesNotExist()
    }

    @Test
    fun `an undoable toast without a time stays until it is dismissed`() {
        val controller = FakeToastController()
        compose.mainClock.autoAdvance = false
        setHost(controller)
        val id = controller.showUndoable("Deleted Vega", {}, durationMillis = null)
        advance(10 * UNDO_MINIMUM_MILLIS)
        compose.onNodeWithText("Deleted Vega").assertExists()

        controller.dismiss(id)
        advance(1_000)
        compose.onNodeWithText("Deleted Vega").assertDoesNotExist()
    }

    @Test
    @Config(qualifiers = "ar-ldrtl-w320dp-h640dp", fontScale = 2f)
    fun `undo fits in Arabic at large text on a narrow screen`() {
        val message = "تم حذف مجرة المرأة المسلسلة العظيمة وكل ما يرافقها"
        val controller = FakeToastController()
        setHost(controller, direction = LayoutDirection.Rtl)
        controller.showUndoable(message, {})

        val words = compose.onNodeWithText(message).assertIsDisplayed().getUnclippedBoundsInRoot()
        val button = compose.onNodeWithText("تراجع").assertIsDisplayed().assertHeightIsAtLeast(48.dp)
        val bounds = button.getUnclippedBoundsInRoot()
        assertTrue("the button ends the row, on the left", bounds.left >= 0.dp && bounds.right <= words.left)
        assertTrue("the message is inside the narrow window", words.right <= 288.dp)
    }

    @Test
    fun `a controller that does not override showUndoable says so`() {
        assertThrows(UnsupportedOperationException::class.java) { PlainToastController.showUndoable("Deleted", {}) }
    }

    private object PlainToastController : ToastController {
        override val uiState: StateFlow<List<ToastUiState>> = MutableStateFlow(emptyList())

        override fun showSuccess(message: String) = Unit

        override fun showError(message: String) = Unit

        override fun showInfo(
            message: String,
            icon: ImageVector,
        ) = Unit

        override fun dismiss(id: Long) = Unit

        override fun clear() = Unit
    }

    private class FakeToastController : ToastController {
        private val nextId = AtomicLong(1L)
        private val _uiState = MutableStateFlow<List<ToastUiState>>(emptyList())
        override val uiState: StateFlow<List<ToastUiState>> = _uiState.asStateFlow()

        override fun showSuccess(message: String) {
            emit(message, ToastStyle.SUCCESS)
        }

        override fun showError(message: String) {
            emit(message, ToastStyle.ERROR)
        }

        override fun showInfo(
            message: String,
            icon: ImageVector,
        ) {
            emit(message, ToastStyle.INFO, icon)
        }

        override fun showUndoable(
            message: String,
            onUndo: () -> Unit,
            icon: ImageVector,
            durationMillis: Long?,
        ): Long = emit(message, ToastStyle.UNDOABLE, icon, ToastUndo(onUndo, durationMillis))

        override fun dismiss(id: Long) {
            _uiState.update { stack -> stack.filterNot { it.id == id } }
        }

        override fun clear() {
            _uiState.value = emptyList()
        }

        private fun emit(
            message: String,
            style: ToastStyle,
            icon: ImageVector? = null,
            undo: ToastUndo? = null,
        ): Long {
            val toast =
                ToastUiState(
                    id = nextId.getAndIncrement(),
                    message = message,
                    style = style,
                    icon = icon,
                    undo = undo,
                )
            _uiState.update { stack -> stack + toast }
            return toast.id
        }
    }
}
