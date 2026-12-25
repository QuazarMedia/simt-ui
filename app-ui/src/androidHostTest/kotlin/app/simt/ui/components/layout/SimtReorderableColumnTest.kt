package app.simt.ui.components.layout

import androidx.compose.foundation.ScrollState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Text
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.TouchInjectionScope
import androidx.compose.ui.test.getUnclippedBoundsInRoot
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.test.performTouchInput
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [34], qualifiers = "w400dp-h800dp-mdpi")
class SimtReorderableColumnTest {
    @get:Rule
    val compose = createComposeRule()

    private var items by mutableStateOf(listOf("a", "b", "#", "c", "d"))
    private val drops = mutableListOf<List<String>>()
    private val scroll = ScrollState(0)

    private fun show(
        tier: CosmosTier = CosmosTier.STATIC,
        viewport: Dp = 700.dp,
        canMove: (Int, Int) -> Boolean = { _, _ -> true },
    ) {
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides tier) {
                Box(Modifier.height(viewport).verticalScroll(scroll)) {
                    SimtReorderableColumn(
                        items = items,
                        key = { it },
                        onMove = { from, to -> items = items.toMutableList().apply { add(to, removeAt(from)) } },
                        modifier = Modifier.testTag("column"),
                        canLift = { it != "#" },
                        canMove = canMove,
                        onDrop = { drops += items },
                    ) { item, isHeld ->
                        Box(Modifier.testTag(item).fillMaxWidth().height(50.dp)) { Text(if (isHeld) "$item held" else item) }
                    }
                }
            }
        }
    }

    private fun touch(block: TouchInjectionScope.() -> Unit) {
        compose.onNodeWithTag("column").performTouchInput(block)
        compose.waitForIdle()
    }

    private fun lift(y: Float) =
        touch {
            down(Offset(100f, y))
            advanceEventTime(viewConfiguration.longPressTimeoutMillis + 100)
            move()
        }

    private fun top(item: String) = compose.onNodeWithTag(item).getUnclippedBoundsInRoot().top

    @Test
    fun `a held item goes where it is dragged, past a heading, and is saved once`() {
        show()
        lift(25f)
        repeat(4) { touch { moveBy(Offset(0f, 40f)) } }

        assertEquals(listOf("b", "#", "c", "a", "d"), items)
        assertEquals(emptyList<List<String>>(), drops)
        touch { up() }

        assertEquals(listOf(listOf("b", "#", "c", "a", "d")), drops)
        assertEquals(150.dp, top("a"))
        assertEquals(100.dp, top("c"))
    }

    @Test
    fun `one long step passes several items, and back`() {
        show()
        lift(225f)
        touch { moveBy(Offset(0f, -210f)) }
        assertEquals(listOf("d", "a", "b", "#", "c"), items)

        touch { moveBy(Offset(0f, 220f)) }
        touch { up() }
        assertEquals(listOf("a", "b", "#", "c", "d"), items)
    }

    @Test
    fun `a drag without a long press, and a heading, move nothing`() {
        show()
        touch {
            down(Offset(100f, 25f))
            repeat(5) { moveBy(Offset(0f, 40f)) }
            up()
        }
        lift(125f)
        touch { moveBy(Offset(0f, 80f)) }
        touch { up() }

        assertEquals(listOf("a", "b", "#", "c", "d"), items)
        assertEquals(emptyList<List<String>>(), drops)
    }

    @Test
    fun `it stops before a place that is refused`() {
        show(canMove = { _, to -> to < 2 })
        lift(25f)
        touch { moveBy(Offset(0f, 200f)) }
        touch { up() }

        assertEquals(listOf("b", "a", "#", "c", "d"), items)
        assertEquals(50.dp, top("a"))
    }

    @Test
    fun `what scrolls around it follows to the end of the list`() {
        items = List(20) { "item$it" }
        show(viewport = 300.dp)
        lift(25f)
        repeat(5) { touch { moveBy(Offset(0f, 50f)) } }
        // The finger rests near the lower edge; each step of it is one of the scroll.
        compose.waitForIdle()
        assertTrue("scrolled ${scroll.value}", scroll.value > 0)
        touch { up() }

        assertTrue("at ${items.indexOf("item0")}", items.indexOf("item0") > 5)
        assertEquals(20, items.toSet().size)
    }

    @Test
    fun `with full motion every item comes to rest in its place`() {
        show(tier = CosmosTier.FULL)
        lift(25f)
        touch { moveBy(Offset(0f, 60f)) }
        touch { up() }

        items.forEachIndexed { index, item -> assertEquals((50 * index).toFloat(), top(item).value, 1f) }
        assertEquals("b", items.first())
    }
}
