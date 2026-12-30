package app.simt.ui.components

import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.requiredWidth
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.snapshots.Snapshot
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsActions
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.SemanticsMatcher
import androidx.compose.ui.test.assert
import androidx.compose.ui.test.assertCountEquals
import androidx.compose.ui.test.assertHasClickAction
import androidx.compose.ui.test.assertHeightIsAtLeast
import androidx.compose.ui.test.assertIsNotDisplayed
import androidx.compose.ui.test.assertIsNotEnabled
import androidx.compose.ui.test.assertIsNotSelected
import androidx.compose.ui.test.assertIsSelected
import androidx.compose.ui.test.assertTextContains
import androidx.compose.ui.test.assertWidthIsAtLeast
import androidx.compose.ui.test.click
import androidx.compose.ui.test.hasClickAction
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.longClick
import androidx.compose.ui.test.onNodeWithContentDescription
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.onNodeWithText
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.icons.SimtIcons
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
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class TopOverlayHeaderTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun disabledLabeledToolHasNoWrapperClickAndEnabledToolUsesCurrentStateExactlyOnce() {
        val original = mutableListOf<Boolean>()
        val replacement = mutableListOf<Boolean>()
        var disabledCalls = 0
        var closeCalls = 0
        val tools =
            mutableStateOf(
                listOf(
                    TopOverlayToolToggle(false, SimtIcons.Star, onClick = { original.add(it) }, contentDescription = "Toggle"),
                    TopOverlayToolToggle(true, SimtIcons.Info, onClick = { disabledCalls++ }, contentDescription = "Disabled", disabled = true),
                ),
            )
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader("Title", { closeCalls++ }, applyTopInsets = false, tools = tools.value)
            }
        }
        compose.onAllNodes(hasClickAction()).assertCountEquals(3)
        val disabled = compose.onNodeWithContentDescription("Disabled")
        disabled.assertIsNotEnabled().assertIsSelected()
        disabled.performTouchInput { click() }
        disabled.performTouchInput { longClick() }
        compose.onNodeWithText("Disabled").assertDoesNotExist()
        compose.runOnIdle {
            assertEquals(0, disabledCalls)
            assertEquals(emptyList<Boolean>(), original)
            assertEquals(0, closeCalls)
        }
        compose.onNodeWithContentDescription("Toggle").assertIsNotSelected().performTouchInput { click() }
        compose.runOnIdle {
            assertEquals(listOf(false), original)
            tools.value =
                tools.value.toMutableList().apply {
                    this[0] =
                        this[0].copy(
                            isOn = true,
                            onClick = { replacement.add(it) },
                            iconTint = Color.Magenta,
                        )
                }
        }
        compose.onNodeWithContentDescription("Toggle").assertIsSelected().performTouchInput { click() }
        compose.runOnIdle {
            assertEquals(listOf(false), original)
            assertEquals(listOf(true), replacement)
            assertEquals(0, disabledCalls)
        }
        compose.onNodeWithContentDescription("Toggle").performTouchInput { longClick() }
        compose.onNodeWithText("Toggle").assertExists()
        compose.runOnIdle {
            assertEquals(listOf(false), original)
            assertEquals(listOf(true), replacement)
            assertEquals(0, closeCalls)
        }
    }

    @Test
    fun latestSlotSurvivesExitAndReentryCancelsPendingRemoval() {
        val mounted = mutableListOf<String>()
        val disposed = mutableListOf<String>()
        val first: @Composable () -> Unit = {
            DisposableEffect(Unit) {
                mounted.add("first")
                onDispose { disposed.add("first") }
            }
            Text("First", Modifier.testTag("first"))
        }
        val second: @Composable () -> Unit = {
            DisposableEffect(Unit) {
                mounted.add("second")
                onDispose { disposed.add("second") }
            }
            Text("Second", Modifier.testTag("second"))
        }
        val third: @Composable () -> Unit = {
            DisposableEffect(Unit) {
                mounted.add("third")
                onDispose { disposed.add("third") }
            }
            Text("Third", Modifier.testTag("third"))
        }
        val slot = mutableStateOf<(@Composable () -> Unit)?>(first)
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme { TopOverlayHeader("Title", {}, applyTopInsets = false, contentCard = slot.value) }
        }
        compose.waitForIdle()
        compose.onNodeWithTag("first").assertExists()
        compose.runOnIdle {
            slot.value = second
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.onNodeWithTag("first").assertDoesNotExist()
        compose.onNodeWithTag("second").assertExists()
        compose.runOnIdle {
            slot.value = null
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(160)
        compose.onNodeWithTag("second").assertExists()
        assertEquals(listOf("first", "second"), mounted)
        assertEquals(listOf("first"), disposed)
        compose.runOnIdle {
            slot.value = third
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.onNodeWithTag("second").assertDoesNotExist()
        compose.onNodeWithTag("third").assertExists()
        compose.mainClock.advanceTimeBy(400)
        compose.onNodeWithTag("third").assertExists()
        assertEquals(listOf("first", "second", "third"), mounted)
        assertEquals(listOf("first", "second"), disposed)
        compose.runOnIdle {
            slot.value = null
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.mainClock.advanceTimeBy(160)
        compose.onNodeWithTag("third").assertExists()
        compose.mainClock.advanceTimeBy(160)
        compose.onNodeWithTag("third").assertDoesNotExist()
        assertEquals(listOf("first", "second", "third"), disposed)
    }

    @Test
    fun firstEntryAndReentryAfterCompletedExitExpandOverTime() {
        val slot = mutableStateOf<(@Composable () -> Unit)?>(null)
        val card: @Composable () -> Unit = { Text("Detail", Modifier.size(96.dp)) }
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader("Title", {}, Modifier.testTag("header"), applyTopInsets = false, contentCard = slot.value)
            }
        }
        compose.waitForIdle()

        fun height() = compose.onNodeWithTag("header").fetchSemanticsNode().boundsInRoot.height
        val emptyHeight = height()
        repeat(2) {
            compose.runOnIdle {
                slot.value = card
                Snapshot.sendApplyNotifications()
            }
            compose.mainClock.advanceTimeBy(96)
            compose.waitForIdle()
            val enteringHeight = height()
            compose.mainClock.advanceTimeBy(400)
            compose.waitForIdle()
            val expandedHeight = height()
            assertTrue("Card did not expand beyond empty header", enteringHeight > emptyHeight)
            assertTrue("Card entered immediately at full height", enteringHeight < expandedHeight - 1f)
            compose.runOnIdle {
                slot.value = null
                Snapshot.sendApplyNotifications()
            }
            compose.mainClock.advanceTimeBy(400)
            compose.waitForIdle()
            assertEquals(emptyHeight, height(), 1f)
        }
    }

    @Test
    fun motionDisabledReleasesSlotImmediatelyAndPreservesAllHeaderSlots() {
        var titleCalls = 0
        var closeCalls = 0
        var disposed = 0
        val slot =
            mutableStateOf<(@Composable () -> Unit)?>(
                {
                    DisposableEffect(Unit) { onDispose { disposed++ } }
                    Text("Card", Modifier.testTag("card"))
                },
            )
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme {
                CompositionLocalProvider(LocalUiMotionEnabled provides false) {
                    TopOverlayHeader(
                        "Title",
                        { closeCalls++ },
                        modifier = Modifier.size(320.dp, 200.dp).testTag("root"),
                        applyTopInsets = false,
                        subtitle = "Subtitle",
                        icon = { Text("Icon slot") },
                        contentCard = slot.value,
                        onTitleAreaClick = { titleCalls++ },
                    )
                }
            }
        }
        compose.onNodeWithText("Icon slot").assertExists()
        compose.onNodeWithText("Subtitle").assertExists()
        compose.onNodeWithText("Title").performTouchInput { click() }
        compose.onNodeWithContentDescription("Close").performTouchInput { click() }
        compose.runOnIdle {
            slot.value = null
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.waitForIdle()
        compose.onNodeWithTag("card").assertDoesNotExist()
        assertEquals(1, disposed)
        assertEquals(1, titleCalls)
        assertEquals(1, closeCalls)
        val root = compose.onNodeWithTag("root").fetchSemanticsNode().boundsInRoot
        assertEquals(with(compose.density) { 320.dp.toPx() }, root.width, 1f)
        assertEquals(with(compose.density) { 200.dp.toPx() }, root.height, 1f)
    }

    @Test
    fun cardCanEnterAnInitiallyEmptySlotAndUpdatesRetainedContentDuringExit() {
        val text = mutableStateOf("Initial detail")
        val slot = mutableStateOf<(@Composable () -> Unit)?>(null)
        compose.mainClock.autoAdvance = false
        compose.setContent {
            MaterialTheme { TopOverlayHeader("Title", {}, applyTopInsets = false, contentCard = slot.value) }
        }
        compose.waitForIdle()
        compose.onNodeWithText("Initial detail").assertDoesNotExist()
        compose.runOnIdle {
            slot.value = { Text(text.value) }
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(320)
        compose.waitForIdle()
        compose.onNodeWithText("Initial detail").assertExists()
        compose.runOnIdle {
            slot.value = null
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.runOnIdle {
            text.value = "Current detail"
            Snapshot.sendApplyNotifications()
        }
        compose.mainClock.advanceTimeBy(32)
        compose.waitForIdle()
        compose.onNodeWithText("Initial detail").assertDoesNotExist()
        compose.onNodeWithText("Current detail").assertExists()
        compose.mainClock.advanceTimeBy(320)
        compose.waitForIdle()
        compose.onNodeWithText("Current detail").assertDoesNotExist()
    }

    @Test
    @Config(qualifiers = "fr")
    fun defaultCloseDescriptionIsTranslated() {
        var closes = 0
        compose.setContent {
            MaterialTheme { TopOverlayHeader("Titre", { closes++ }, applyTopInsets = false) }
        }
        compose.onNodeWithContentDescription("Close").assertDoesNotExist()
        compose.onNodeWithContentDescription("Fermer").performTouchInput { click() }
        assertEquals(1, closes)
    }

    @Test
    fun closeLeadsTheTitleFollowsItAndToolsEndTheBar() {
        show(width = 440, tools = 1)

        val bar = bounds("bar")
        val close = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot
        val tool = compose.onNodeWithContentDescription("Tool 0").fetchSemanticsNode().boundsInRoot
        assertTrue(close.left - bar.left < px(8.dp))
        assertTrue(bar.right - tool.right < px(8.dp))
        assertEquals(close.right + px(4.dp), bounds("title").left, 1f)
    }

    @Test
    fun titleGivesWayToToolsWithoutOverlapAndDropsItsIconFirst() {
        show(width = 296, tools = 3, title = "A rather long title for a narrow bar", subtitle = "And an equally long subtitle under it")

        val title = bounds("title")
        val firstTool = compose.onNodeWithContentDescription("Tool 0").fetchSemanticsNode().boundsInRoot
        val close = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot
        assertTrue("$title starts after $close", title.left >= close.right)
        assertTrue("$title ends before $firstTool", title.right <= firstTool.left)
        compose.onNodeWithTag("icon").assertIsNotDisplayed()
    }

    @Test
    fun twoToolsStayOnTheBarWithoutAMenu() {
        show(width = 440, tools = 2)
        compose.onNodeWithContentDescription("Tool 0").assertHasClickAction()
        compose.onNodeWithContentDescription("Tool 1").assertHasClickAction()
        compose.onNodeWithContentDescription("More tools").assertDoesNotExist()
    }

    @Test
    fun aNarrowBarKeepsTheFirstOfThreeToolsAndListsTheOthersInAMenu() {
        val calls = mutableListOf<String>()
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader(
                    title = "Title",
                    onClose = {},
                    modifier = Modifier.width(NARROW),
                    applyTopInsets = false,
                    tools =
                        listOf(
                            TopOverlayToolToggle(false, SimtIcons.Star, onClick = { calls += "first:$it" }, contentDescription = "First"),
                            TopOverlayToolToggle(true, SimtIcons.Info, onClick = { calls += "second:$it" }, contentDescription = "Second"),
                            TopOverlayToolToggle(false, SimtIcons.Star, onClick = { calls += "third:$it" }, contentDescription = "Third", disabled = true),
                        ),
                )
            }
        }
        val more = compose.onNodeWithContentDescription("More tools")
        compose.onNodeWithContentDescription("First").assertHasClickAction()
        compose.onNodeWithContentDescription("Second").assertDoesNotExist()
        compose.onNodeWithText("Second").assertDoesNotExist()

        more.performTouchInput { click() }
        compose.onNodeWithText("First").assertDoesNotExist()
        compose.onNodeWithText("Third").assertIsNotEnabled().assertIsNotSelected()
        val second = compose.onNodeWithText("Second").assertIsSelected()
        assertTrue(second.fetchSemanticsNode().boundsInRoot.top < compose.onNodeWithText("Third").fetchSemanticsNode().boundsInRoot.top)
        second.performTouchInput { click() }
        compose.waitForIdle()

        assertEquals(listOf("second:true"), calls)
        compose.onNodeWithText("Second").assertDoesNotExist()
    }

    @Test
    fun anActionHasNoSelectedStateInTheBarOrTheMenuAndAToggleHasOne() {
        var runs = 0
        val tools =
            mutableStateOf(
                listOf(
                    TopOverlayToolAction(SimtIcons.Star, "Share", onClick = { runs++ }),
                    TopOverlayToolToggle(false, SimtIcons.Info, onClick = {}, contentDescription = "Markers"),
                ),
            )
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader("Title", {}, Modifier.width(NARROW), applyTopInsets = false, tools = tools.value)
            }
        }
        val isButton = SemanticsMatcher.expectValue(SemanticsProperties.Role, Role.Button)
        val hasNoState = SemanticsMatcher.keyNotDefined(SemanticsProperties.Selected)
        compose.onNodeWithContentDescription("Share").assert(hasNoState and isButton).performTouchInput { click() }
        compose.onNodeWithContentDescription("Markers").assertIsNotSelected()
        compose.runOnIdle {
            assertEquals(1, runs)
            tools.value = listOf(tools.value[0], tools.value[1].copy(isOn = true), TopOverlayToolAction(SimtIcons.Star, "Export", onClick = {}))
        }

        compose.onNodeWithContentDescription("Share").assert(hasNoState)
        compose.onNodeWithContentDescription("More tools").assert(hasNoState and isButton).performTouchInput { click() }
        compose.onNodeWithText("Export").assert(hasNoState and isButton)
        compose.onNodeWithText("Markers").assertIsSelected()
    }

    @Test
    fun barKeepsItsHeightWhateverItHolds() {
        val subtitle = mutableStateOf<String?>(null)
        val title = mutableStateOf("Short")
        val tools = mutableStateOf(emptyList<TopOverlayToolToggle>())
        compose.setContent {
            MaterialTheme {
                Box(Modifier.width(360.dp)) {
                    TopOverlayHeader(title.value, {}, Modifier.testTag("bar"), applyTopInsets = false, subtitle = subtitle.value, tools = tools.value)
                }
            }
        }
        val height = bounds("bar").height
        val long = "A title that is far too long to be written on a single line of a phone"
        for (case in listOf("Short" to "Subtitle", long to null, long to long)) {
            title.value = case.first
            subtitle.value = case.second
            tools.value = List(3) { TopOverlayToolToggle(it == 1, SimtIcons.Star, onClick = {}, contentDescription = "Tool $it") }
            compose.waitForIdle()
            assertEquals("$case", height, bounds("bar").height, 0.5f)
        }
    }

    @Test
    @Config(qualifiers = "xxxhdpi")
    fun eachNavigationHasItsOwnDrawingAndTheDefaultIsTheX() {
        val navigation = mutableStateOf<TopOverlayNavigation?>(null)
        compose.setContent {
            MaterialTheme {
                navigation.value?.let { TopOverlayHeader("Title", {}, applyTopInsets = false, navigation = it, closeContentDescription = "First") }
                    ?: TopOverlayHeader("Title", {}, applyTopInsets = false, closeContentDescription = "First")
            }
        }

        fun drawn() = compose.onNodeWithContentDescription("First").drawnNavigation(compose.density)
        assertEquals(setOf(TopOverlayNavigation.Close), drawn())
        TopOverlayNavigation.entries.forEach {
            navigation.value = it
            compose.waitForIdle()
            assertEquals(setOf(it), drawn())
        }
    }

    @Test
    fun wideScreensCapTheBarInTheMiddle() {
        compose.setContent {
            MaterialTheme {
                Box(Modifier.requiredWidth(900.dp).testTag("root")) {
                    TopOverlayHeader("Title", {}, applyTopInsets = false, tools = listOf(TopOverlayToolToggle(false, SimtIcons.Star, onClick = {}, contentDescription = "Tool")))
                }
            }
        }
        val root = bounds("root")
        val close = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot
        val tool = compose.onNodeWithContentDescription("Tool").fetchSemanticsNode().boundsInRoot
        assertTrue(tool.right - close.left <= px(TopOverlayHeaderDefaults.MaxWidth))
        assertEquals(close.left - root.left, root.right - tool.right, 1f)
    }

    @Test
    fun titleIsOneLabelledButtonAndBackHasItsOwnName() {
        var taps = 0
        var backs = 0
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader(
                    title = "Old Lighthouse",
                    onClose = { backs++ },
                    applyTopInsets = false,
                    navigation = TopOverlayNavigation.Back,
                    onTitleAreaClick = { taps++ },
                    titleClickLabel = "Change target",
                    titleTrailingIcon = SimtIcons.ChevronDown,
                    titleModifier = Modifier.testTag("title"),
                )
            }
        }
        compose
            .onNodeWithTag("title")
            .assertHasClickAction()
            .assertHeightIsAtLeast(48.dp)
            .assertTextContains("Old Lighthouse")
            .performTouchInput { click() }
        val spoken = compose.onNodeWithTag("title").fetchSemanticsNode().config
        assertEquals("Change target", spoken[SemanticsActions.OnClick].label)
        assertNull("the arrow says again what a tap does", spoken.getOrNull(SemanticsProperties.ContentDescription))
        compose.onNodeWithContentDescription("Close").assertDoesNotExist()
        compose.onNodeWithContentDescription("Back").performTouchInput { click() }
        assertEquals(1, taps)
        assertEquals(1, backs)
    }

    @Test
    fun aShortClickableTitleKeepsAFullTarget() {
        compose.setContent {
            MaterialTheme {
                TopOverlayHeader("I", {}, applyTopInsets = false, onTitleAreaClick = {}, titleModifier = Modifier.testTag("title"))
            }
        }
        compose.onNodeWithTag("title").assertWidthIsAtLeast(48.dp).assertHeightIsAtLeast(48.dp)
        val close = compose.onNodeWithContentDescription("Close").fetchSemanticsNode().boundsInRoot
        assertEquals(close.right + px(4.dp), bounds("title").left, 1f)
    }

    private fun show(
        width: Int,
        tools: Int,
        title: String = "Title",
        subtitle: String? = "Subtitle",
    ) {
        compose.setContent {
            MaterialTheme {
                Box(Modifier.requiredWidth(width.dp)) {
                    TopOverlayHeader(
                        title = title,
                        onClose = {},
                        modifier = Modifier.testTag("bar"),
                        applyTopInsets = false,
                        subtitle = subtitle,
                        icon = { Icon(SimtIcons.Info, null, Modifier.testTag("icon")) },
                        tools = List(tools) { TopOverlayToolToggle(false, SimtIcons.Star, onClick = {}, contentDescription = "Tool $it") },
                        titleModifier = Modifier.testTag("title"),
                        outerPadding = PaddingValues(0.dp),
                    )
                }
            }
        }
    }

    private fun bounds(tag: String) = compose.onNodeWithTag(tag).fetchSemanticsNode().boundsInRoot

    private fun px(size: Dp) = with(compose.density) { size.toPx() }

    private companion object {
        /** Holds one tool and the menu beside a short title, and no more. */
        val NARROW = 240.dp
    }
}
