package app.simt.ui.components

import androidx.compose.ui.unit.Density
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

/** One pixel to the dp, so that the widths below read as dp. */
class ToolsOnBarTest {
    private val widths = 0..1200
    private val toolCounts = 0..6
    private val titles = listOf(0, 40, 96, 200, 600)
    private val fontScales = listOf(0.85f, 1f, 1.3f, 2f)

    @Test
    fun buttonsNeverOverlapAndNeverPassThreeTools() =
        forEveryCase { density, count, title, before, width ->
            val tools = density.tools(width, title, count, before)
            val buttons = buttons(tools, count)
            val case = "width=$width title=$title count=$count before=$before -> $tools"
            assertTrue(case, tools in 0..minOf(count, 3))
            assertTrue(case, buttons <= 4)
            if (count == 1) assertEquals(case, 1, tools)
            if (count >= 2 && buttons >= 2) {
                val gap = if (buttons >= 3) 16 else 4
                val room = width - CLOSE - buttons * TOOL - 2 * gap
                val needed = if (buttons >= 3) title else minOf(title, (96 * density.fontScale).toInt())
                assertTrue(case, room >= needed)
            }
            // A menu holds one tool only where the bar already has its most.
            if (tools < count && count <= 3) assertTrue(case, count - tools >= 2)
        }

    @Test
    fun aWiderBarNeverShowsFewerTools() =
        forEveryCase { density, count, title, before, width ->
            assertTrue(density.tools(width + 1, title, count, before) >= density.tools(width, title, count, before))
        }

    @Test
    fun stepsWithAShortTitle() {
        val density = Density(1f)
        // Close 48, then: one tool and the menu 40 + 8 + 96, two and the menu 40 + 32 + 144, three 40 + 32 + 192.
        assertSteps(density, title = 40, count = 5, steps = mapOf(0 to 0, 192 to 1, 264 to 2, 312 to 3))
        // Two tools need no menu.
        assertSteps(density, title = 40, count = 2, steps = mapOf(0 to 0, 192 to 2))
        // Three tools show all or one and the menu.
        assertSteps(density, title = 40, count = 3, steps = mapOf(0 to 0, 192 to 1, 264 to 3))
    }

    @Test
    fun aLongTitleIsShortenedBesideTwoButtonsAndWholeBesideMore() {
        assertSteps(Density(1f), title = 300, count = 5, steps = mapOf(0 to 0, 248 to 1, 524 to 2, 572 to 3))
    }

    @Test
    fun aLargerFontKeepsMoreRoomForTheTitle() {
        assertSteps(Density(1f, fontScale = 2f), title = 300, count = 2, steps = mapOf(0 to 0, 344 to 2))
    }

    @Test
    fun oneToolMoreNeedsRoomToSpareAndTheCountStaysWhileItFits() {
        val density = Density(1f)
        assertEquals(2, density.tools(width = 311, title = 40, count = 5, before = null))
        assertEquals(3, density.tools(width = 360, title = 40, count = 5, before = 2))
        assertEquals(2, density.tools(width = 327, title = 40, count = 5, before = 2))
        assertEquals(3, density.tools(width = 328, title = 40, count = 5, before = 2))
        assertEquals(3, density.tools(width = 312, title = 40, count = 5, before = 3))
        assertEquals(2, density.tools(width = 311, title = 40, count = 5, before = 3))
        assertEquals(0, density.tools(width = 207, title = 40, count = 5, before = 0))
        assertEquals(1, density.tools(width = 208, title = 40, count = 5, before = 0))
        assertEquals(1, density.tools(width = 192, title = 40, count = 5, before = 1))
    }

    private fun forEveryCase(check: (Density, count: Int, title: Int, before: Int?, width: Int) -> Unit) {
        for (scale in fontScales) {
            val density = Density(1f, scale)
            for (count in toolCounts) {
                for (title in titles) {
                    for (before in listOf(null, 0, 1, 2, 3)) {
                        for (width in widths) check(density, count, title, before, width)
                    }
                }
            }
        }
    }

    /** [steps] maps the least width of each answer to that answer. */
    private fun assertSteps(
        density: Density,
        title: Int,
        count: Int,
        steps: Map<Int, Int>,
    ) {
        for (width in widths) {
            val expected = steps.entries.last { it.key <= width }.value
            assertEquals("width=$width count=$count", expected, density.tools(width, title, count, before = null))
        }
    }

    private fun Density.tools(
        width: Int,
        title: Int,
        count: Int,
        before: Int?,
    ) = toolsOnBar(width, CLOSE, TOOL, title, count, before)

    private fun buttons(
        tools: Int,
        count: Int,
    ) = if (tools < count) tools + 1 else tools

    private companion object {
        const val CLOSE = 48
        const val TOOL = 48
    }
}
