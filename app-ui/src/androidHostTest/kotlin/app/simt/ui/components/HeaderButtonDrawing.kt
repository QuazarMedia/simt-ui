package app.simt.ui.components

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.toPixelMap
import androidx.compose.ui.test.SemanticsNodeInteraction
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import kotlin.math.abs

/** A point of the 24 unit icon grid that, of the first buttons of a header, only one drawing paints. */
private val PROBES =
    mapOf(
        TopOverlayNavigation.Close to Offset(6.5f, 6.5f),
        TopOverlayNavigation.Back to Offset(10.25f, 18f),
        TopOverlayNavigation.CloseDown to Offset(18f, 13.8f),
        TopOverlayNavigation.CloseUp to Offset(18f, 10.2f),
    )

/** A place of the grid that no drawing paints. */
private val BARE = Offset(3f, 3f)

// More than the glass behind a sheet's header changes over a few dp, and less than a line.
private const val INK = 0.2f

/** The drawings that the first button of a header, this node, shows. Read it at a high density. */
internal fun SemanticsNodeInteraction.drawnNavigation(density: Density): Set<TopOverlayNavigation> {
    val image = captureToImage()
    val pixels = image.toPixelMap()
    val unit = with(density) { 24.dp.toPx() } / 24f

    fun at(grid: Offset) = pixels[(image.width / 2f + (grid.x - 12f) * unit).toInt(), (image.height / 2f + (grid.y - 12f) * unit).toInt()]
    val bare = at(BARE)
    return PROBES
        .filterValues { point ->
            val color = at(point)
            maxOf(abs(color.red - bare.red), abs(color.green - bare.green), abs(color.blue - bare.blue)) > INK
        }.keys
}
