package app.simt.ui.components.permissions

import android.view.HapticFeedbackConstants
import android.view.View
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.test.junit4.StateRestorationTester
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onAllNodesWithContentDescription
import androidx.compose.ui.test.onFirst
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import app.simt.ui.icons.SimtIcons
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.Shadows.shadowOf
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private const val TITLE = "Copy"
private const val REASON = "Can't play this video."
private const val GRANT = "GRANT PERMISSION"
private const val SETTINGS = "OPEN APP SETTINGS"

private val PRESENTATION =
    PermissionPresentation(
        icon = SimtIcons.Lock,
        tint = Color.Blue,
        buttonContainerColor = Color.Blue,
        buttonContentColor = Color.White,
        backgroundStyle = AnimatedDialogBackgroundStyle.NetworkGrid,
        titleRes = android.R.string.copy,
        explanationRes = android.R.string.VideoView_error_text_unknown,
        taskLabelRes = android.R.string.copy,
    )

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class PermissionRequestDialogTest {
    @get:Rule
    val compose = createComposeRule()

    @Composable
    private fun Dialog(
        onDismiss: () -> Unit = {},
        onGrant: () -> Unit = {},
        isBlocked: Boolean = false,
        onOpenAppSettings: (() -> Unit)? = null,
    ) {
        MaterialTheme {
            PermissionRequestDialog(
                presentation = PRESENTATION,
                onDismiss = onDismiss,
                onGrantPermission = onGrant,
                isGrantPermissionBlocked = isBlocked,
                onOpenAppSettings = onOpenAppSettings,
                optionalContent = { Text("Active links") },
            )
        }
    }

    @Test
    fun `it shows the reason and grants after a haptic`() {
        lateinit var view: View
        val hapticsAtGrant = mutableListOf<Int>()
        compose.setContent {
            view = LocalView.current
            Dialog(onGrant = { hapticsAtGrant += shadowOf(view).lastHapticFeedbackPerformed() })
        }

        compose.onNodeWithText(TITLE).assertExists()
        compose.onNodeWithText("Active links").assertExists()
        compose.onNodeWithText(REASON).assertExists()
        compose.onNodeWithText(GRANT).performClick()

        assertEquals(listOf(HapticFeedbackConstants.VIRTUAL_KEY), hapticsAtGrant)
    }

    @Test
    fun `a blocked permission offers the app settings instead of the grant`() {
        var opened = 0
        compose.setContent { Dialog(isBlocked = true, onOpenAppSettings = { opened++ }) }

        compose.onNodeWithText("blocked by the system", substring = true).assertExists()
        compose.onNodeWithText(REASON).assertDoesNotExist()
        compose.onNodeWithText(GRANT).assertDoesNotExist()
        compose.onNodeWithText(SETTINGS).performClick()

        assertEquals(1, opened)
    }

    @Test
    fun `a blocked permission without a way to the settings has no action button`() {
        compose.setContent { Dialog(isBlocked = true) }

        compose.onNodeWithText("blocked by the system", substring = true).assertExists()
        compose.onNodeWithText(SETTINGS).assertDoesNotExist()
        compose.onNodeWithText(GRANT).assertDoesNotExist()
    }

    @Test
    fun `a closed reason stays closed after the screen is restored`() {
        val restoration = StateRestorationTester(compose)
        restoration.setContent { Dialog() }

        compose.onAllNodesWithContentDescription("Close").onFirst().performClick()
        compose.onNodeWithText(REASON).assertDoesNotExist()
        restoration.emulateSavedInstanceStateRestore()

        compose.onNodeWithText(REASON).assertDoesNotExist()
        compose.onNodeWithText(GRANT).assertExists()
    }

    @Test
    fun `cancel dismisses`() {
        var dismissed = 0
        compose.setContent { Dialog(onDismiss = { dismissed++ }) }

        compose.onNodeWithText("Cancel").performClick()

        assertEquals(1, dismissed)
    }
}
