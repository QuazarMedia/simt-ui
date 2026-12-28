package app.simt.ui.icons

import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.addPathNodes
import androidx.compose.ui.unit.dp

internal const val NAME_PREFIX = "SimtIcons."

// Black, so that the tint of an `Icon` colours the whole vector.
private val Ink = SolidColor(Color.Black)

/** One drawing as a vector: the tints, the strokes over them, then the solid dots. */
internal fun simtIcon(
    name: String,
    strokes: String? = null,
    tints: List<String> = emptyList(),
    dots: String? = null,
    mirror: Boolean = false,
): ImageVector {
    val builder = ImageVector.Builder(name, GRID.dp, GRID.dp, GRID, GRID, autoMirror = mirror)
    tints.forEach { builder.addPath(addPathNodes(it), fill = Ink, fillAlpha = TINT) }
    strokes?.let {
        builder.addPath(
            addPathNodes(it),
            stroke = Ink,
            strokeLineWidth = LINE_REGULAR,
            strokeLineCap = StrokeCap.Round,
            strokeLineJoin = StrokeJoin.Round,
        )
    }
    dots?.let { builder.addPath(addPathNodes(it), fill = Ink) }
    return builder.build()
}
