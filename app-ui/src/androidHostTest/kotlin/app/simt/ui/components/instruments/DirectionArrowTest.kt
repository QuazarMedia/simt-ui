package app.simt.ui.components.instruments

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.SemanticsProperties
import androidx.compose.ui.semantics.getOrNull
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.assertContentDescriptionEquals
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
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
class DirectionArrowTest {
    @get:Rule
    val compose = createComposeRule()

    private val degrees = mutableFloatStateOf(0f)

    private fun show(
        direction: LayoutDirection = LayoutDirection.Ltr,
        words: String? = null,
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                Box(Modifier.testTag("box").size(40.dp).background(Color.White)) {
                    DirectionArrow({ degrees.floatValue }, Modifier.testTag("arrow"), 40.dp, Color.Red, words)
                }
            }
        }
    }

    /** The tip is narrow and the foot wide, so the ink leans away from where the arrow points. */
    private fun lean(at: Float): Pair<Double, Double> {
        degrees.floatValue = at
        compose.waitForIdle()
        val ink = compose.ink("box")
        return ink.meanX - (ink.left + ink.right + 1) / 2.0 to ink.meanY - (ink.top + ink.bottom + 1) / 2.0
    }

    @Test
    fun itPointsAtItsAngle() {
        show()

        assertTrue(lean(0f).second > 2)
        assertTrue(lean(90f).first < -2)
        assertTrue(lean(180f).second < -2)
        assertTrue(lean(-90f).first > 2)
        assertTrue(lean(450f).first < -2)
    }

    @Test
    fun rightToLeftDoesNotMirror() {
        show(LayoutDirection.Rtl)

        assertTrue(lean(90f).first < -2)
    }

    @Test
    fun noValueDrawsNoArrowAndKeepsItsPlace() {
        show()
        for (value in listOf(Float.NaN, Float.NEGATIVE_INFINITY)) {
            degrees.floatValue = value
            compose.waitForIdle()
            assertTrue(compose.ink("box").isEmpty)
        }
        val bounds = compose.onNodeWithTag("arrow", useUnmergedTree = true).fetchSemanticsNode().size
        assertEquals(40, bounds.width)
        assertTrue(lean(0f).second > 2)
    }

    @Test
    fun aTurnComposesNothing() {
        var compositions = 0
        compose.setContent {
            SideEffect { compositions++ }
            DirectionArrow({ degrees.floatValue }, color = Color.Red)
        }
        compose.waitForIdle()
        val composed = compositions

        degrees.floatValue = 33f
        compose.waitForIdle()

        assertEquals(composed, compositions)
    }

    @Test
    fun itIsDecorationWithoutWords() {
        show()

        val config = compose.onNodeWithTag("arrow").fetchSemanticsNode().config
        assertNull(config.getOrNull(SemanticsProperties.ContentDescription))
        assertNull(config.getOrNull(SemanticsProperties.Role))
    }

    @Test
    fun itSaysTheWordsItIsGiven() {
        show(words = "To the right")

        compose.onNodeWithTag("arrow").assertContentDescriptionEquals("To the right")
        assertEquals(Role.Image, compose.onNodeWithTag("arrow").fetchSemanticsNode().config[SemanticsProperties.Role])
    }
}
