package app.simt.ui.components.sheets

import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtHaptics
import kotlinx.coroutines.test.TestScope
import org.junit.Assert.assertEquals
import org.junit.Test

class SheetPullTest {
    private val played = mutableListOf<SimtHaptic>()
    private val haptics =
        object : SimtHaptics {
            override fun perform(haptic: SimtHaptic) {
                played += haptic
            }
        }

    private fun pull(direction: Float = 1f) = SheetPull(direction, flingPx = 800f, TestScope(), haptics).apply { height = 300f }

    @Test
    fun `one detent where letting go starts to close`() {
        val pull = pull()
        pull.start()

        pull.dragBy(90f)
        assertEquals(emptyList<SimtHaptic>(), played)

        pull.dragBy(20f)
        pull.dragBy(-40f)
        pull.dragBy(80f)

        assertEquals(listOf(SimtHaptic.DETENT), played)
    }

    @Test
    fun `a top sheet is pulled upwards only`() {
        val pull = pull(direction = -1f)

        pull.dragBy(50f)
        assertEquals(0f, pull.offset)

        pull.dragBy(-50f)
        assertEquals(50f, pull.offset)
    }
}
