package app.simt.ui.components.dialogs

import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.SideEffect
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val TOP_INSET = 40
private const val BOTTOM_INSET = 80

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "w360dp-h640dp-mdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class ContentDialogOverlayTest {
    @get:Rule
    val compose = createComposeRule()

    private fun bodyBounds(): Rect = compose.onNodeWithText("Body").fetchSemanticsNode().boundsInRoot

    @Test
    fun `the overlay covers the bars and the card stays between them`() {
        lateinit var view: View
        compose.setContent {
            MaterialTheme {
                ContentDialog(onDismissRequest = {}, overlay = { Box(Modifier.fillMaxSize().testTag("overlay")) }) {
                    val current = LocalView.current
                    SideEffect { view = current }
                    Text("Body")
                }
            }
        }
        compose.waitForIdle()
        val before = bodyBounds()

        val insets =
            WindowInsetsCompat
                .Builder()
                .setInsets(WindowInsetsCompat.Type.statusBars(), Insets.of(0, TOP_INSET, 0, 0))
                .setInsets(WindowInsetsCompat.Type.navigationBars(), Insets.of(0, 0, 0, BOTTOM_INSET))
                .build()
        compose.runOnIdle { ViewCompat.dispatchApplyWindowInsets(view, insets) }
        compose.waitForIdle()

        val overlay = compose.onNodeWithTag("overlay").fetchSemanticsNode().boundsInRoot
        assertEquals(Rect(0f, 0f, view.width.toFloat(), view.height.toFloat()), overlay)
        // Centred between the bars, so moved by half of their difference.
        assertEquals(before.center.y + (TOP_INSET - BOTTOM_INSET) / 2f, bodyBounds().center.y, 1f)
    }
}
