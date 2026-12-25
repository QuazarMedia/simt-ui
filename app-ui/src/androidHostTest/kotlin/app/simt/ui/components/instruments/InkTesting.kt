package app.simt.ui.components.instruments

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.ComposeContentTestRule
import androidx.compose.ui.test.onNodeWithTag

/** The pixels of one colour inside the node tagged [tag], by their centres. */
internal class Ink(
    val points: List<Pair<Int, Int>>,
    val width: Int,
    val height: Int,
) {
    val isEmpty get() = points.isEmpty()
    val meanX get() = points.map { it.first }.average() + 0.5
    val meanY get() = points.map { it.second }.average() + 0.5
    val left get() = points.minOf { it.first }
    val right get() = points.maxOf { it.first }
    val top get() = points.minOf { it.second }
    val bottom get() = points.maxOf { it.second }

    fun has(
        x: Int,
        y: Int,
    ) = (x to y) in points
}

internal fun ComposeContentTestRule.ink(
    tag: String,
    matches: (Color) -> Boolean = { it.red > 0.5f && it.green < 0.5f && it.blue < 0.5f },
): Ink {
    val pixels = onNodeWithTag(tag).captureToImage().toPixelMap()
    val points = ArrayList<Pair<Int, Int>>()
    for (x in 0 until pixels.width) {
        for (y in 0 until pixels.height) {
            if (matches(pixels[x, y])) points.add(x to y)
        }
    }
    return Ink(points, pixels.width, pixels.height)
}
