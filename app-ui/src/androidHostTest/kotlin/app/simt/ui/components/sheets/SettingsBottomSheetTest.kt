package app.simt.ui.components.sheets

import android.view.View
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.pager.rememberPagerState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertIsDisplayed
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performClick
import androidx.compose.ui.test.performScrollTo
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.test.swipeDown
import androidx.compose.ui.test.swipeLeft
import androidx.compose.ui.test.swipeRight
import androidx.compose.ui.unit.dp
import androidx.core.graphics.Insets
import androidx.core.view.ViewCompat
import androidx.core.view.WindowInsetsCompat
import androidx.test.espresso.Espresso.pressBack
import app.simt.ui.components.layout.AppTabItem
import app.simt.ui.components.layout.AppTabPages
import org.junit.Assert.assertEquals
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "en-w411dp-h800dp-port")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SettingsBottomSheetTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun rendersCallerOwnedHeaderAndContent() {
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(
                    title = "Track settings",
                    overline = "TRACK+",
                    onDismiss = {},
                ) {
                    Text("Visual tracking")
                }
            }
        }

        compose.onNodeWithText("Track settings").assertIsDisplayed()
        compose.onNodeWithText("TRACK+").assertIsDisplayed()
        compose.onNodeWithText("Visual tracking").assertIsDisplayed()
    }

    @Test
    fun longContentScrollsToTheLastRow() {
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(
                    title = "Advanced",
                    onDismiss = {},
                ) {
                    repeat(20) { index ->
                        Text(
                            text = "Option ${index + 1}",
                            modifier = Modifier.fillMaxWidth().height(48.dp),
                        )
                    }
                }
            }
        }

        compose.onNodeWithText("Option 20").performScrollTo().assertIsDisplayed()
        compose.onNodeWithText("Advanced").assertIsNotDisplayed()
    }

    @Test
    fun theHeaderStaysWhileAContentThatScrollsByItselfScrolls() {
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Advanced", onDismiss = {}, isScrollable = false) {
                    Rows("Option")
                }
            }
        }
        val header = compose.onNodeWithText("Advanced").fetchSemanticsNode().boundsInRoot

        compose.onNodeWithText("Option 30").performScrollTo().assertIsDisplayed()

        compose.onNodeWithText("Advanced").assertIsDisplayed()
        assertEquals(header, compose.onNodeWithText("Advanced").fetchSemanticsNode().boundsInRoot)
    }

    @Test
    fun tabPagesChangeByTapAndSwipeAndScrollEachAlone() {
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Filters and layers", onDismiss = {}, isScrollable = false) {
                    AppTabPages(
                        state = rememberPagerState { 2 },
                        tabs = listOf(AppTabItem("Filters"), AppTabItem("Layers")),
                    ) { page -> Rows(if (page == 0) "Filter" else "Layer") }
                }
            }
        }
        compose.onNodeWithText("Filter 1").assertIsDisplayed()
        compose.onNodeWithText("Filter 30").performScrollTo().assertIsDisplayed()

        compose.onNodeWithText("Layers").performClick()
        compose.onNodeWithText("Layer 1").assertIsDisplayed()

        compose.onNodeWithText("Layer 1").performTouchInput { swipeRight(startX = 10f, endX = 400f) }
        compose.onNodeWithText("Filter 30").assertIsDisplayed()

        compose.onNodeWithText("Filter 30").performTouchInput { swipeLeft(startX = 300f, endX = -300f) }
        compose.onNodeWithText("Layer 1").assertIsDisplayed()
    }

    @Test
    fun draggingDownAContentThatIsAtItsTopClosesTheSheet() {
        var dismissals = 0
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Settings", onDismiss = { dismissals++ }, isScrollable = false) {
                    Rows("Option")
                }
            }
        }

        compose.onNodeWithText("Option 1").performTouchInput { swipeDown(startY = 0f, endY = 700f) }

        compose.waitUntil(timeoutMillis = 5_000) { dismissals == 1 }
    }

    @Test
    fun aShortContentKeepsTheSheetLowWithoutTheEndSpacingOfAScrollingOne() {
        var isScrollable by mutableStateOf(true)
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Settings", onDismiss = {}, isScrollable = isScrollable) {
                    Text("Music")
                    Text("Sound")
                }
            }
        }

        fun tops() = listOf("Settings", "Music", "Sound").map { compose.onNodeWithText(it).fetchSemanticsNode().positionOnScreen.y }
        val scrolling = tops()

        isScrollable = false
        compose.waitForIdle()

        // The end padding, the gap before the end spacer and the spacer.
        val endSpacing = with(compose.density) { (32.dp + 20.dp + 8.dp).toPx() }
        assertEquals(scrolling.map { it + endSpacing }, tops())
    }

    @Test
    fun aFillingContentEndsAtTheNavigationBarInset() {
        val navigationBar = 48
        lateinit var window: View
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Settings", onDismiss = {}, isScrollable = false) {
                    window = LocalView.current.rootView
                    Box(modifier = Modifier.fillMaxSize().testTag("content"))
                }
            }
        }

        compose.runOnUiThread {
            val insets =
                WindowInsetsCompat
                    .Builder()
                    .setInsets(WindowInsetsCompat.Type.navigationBars(), Insets.of(0, 0, 0, navigationBar))
                    .build()
            ViewCompat.dispatchApplyWindowInsets(window, insets)
        }
        compose.waitForIdle()

        val content = compose.onNodeWithTag("content").fetchSemanticsNode()
        assertEquals((window.height - navigationBar).toFloat(), content.positionOnScreen.y + content.size.height)
    }

    @Test
    fun aWeightedChildLeavesRoomForWhatFollowsIt() {
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(title = "Settings", onDismiss = {}, isScrollable = false) {
                    Box(modifier = Modifier.weight(1f)) { Rows("Option") }
                    Text("Footer")
                }
            }
        }

        compose.onNodeWithText("Settings").assertIsDisplayed()
        compose.onNodeWithText("Footer").assertIsDisplayed()
    }

    @Test
    fun backDismissalInvokesTheCallerCallback() {
        var dismissals = 0
        compose.setContent {
            MaterialTheme {
                SettingsBottomSheet(
                    title = "Settings",
                    onDismiss = { dismissals++ },
                ) {
                    Text("Music")
                }
            }
        }
        compose.onNodeWithText("Settings").assertExists()

        pressBack()

        compose.waitUntil(timeoutMillis = 5_000) { dismissals == 1 }
        assertEquals(1, dismissals)
    }

    @Composable
    private fun Rows(label: String) {
        Column(modifier = Modifier.fillMaxSize().verticalScroll(rememberScrollState())) {
            repeat(30) { index ->
                Text(text = "$label ${index + 1}", modifier = Modifier.fillMaxWidth().height(48.dp))
            }
        }
    }
}
