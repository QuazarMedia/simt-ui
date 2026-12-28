package app.simt.ui.icons

import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import kotlin.concurrent.Volatile

// The heavier vector of each icon asked for so far, by name, with the vector it was made from.
// Replaced whole on every change: a lost race costs one rebuild and never a broken map.
@Volatile
private var heavier: Map<String, Pair<ImageVector, ImageVector>> = emptyMap()

/**
 * The vector to draw at [size]: a SIMT icon below 20 dp has the heavier line,
 * and every other vector or size comes back as it is. The result is kept, so
 * asking again returns the same instance.
 */
public fun ImageVector.forIconSize(size: Dp): ImageVector {
    if (size >= LINE_SMALL_BELOW.dp || !name.startsWith(NAME_PREFIX)) return this
    heavier[name]?.let { (from, to) -> if (from === this) return to }
    // A drawing of dots and tints alone has no line to change, and neither has a heavier vector.
    if (root.none { it is VectorPath && it.strokeLineWidth == LINE_REGULAR }) return this
    return withHeavierLine().also { heavier = heavier + (name to (this to it)) }
}

private fun ImageVector.withHeavierLine(): ImageVector {
    val builder = ImageVector.Builder(name, defaultWidth, defaultHeight, viewportWidth, viewportHeight, autoMirror = autoMirror)
    root.filterIsInstance<VectorPath>().forEach {
        builder.addPath(
            it.pathData,
            fill = it.fill,
            fillAlpha = it.fillAlpha,
            stroke = it.stroke,
            strokeLineWidth = if (it.strokeLineWidth == LINE_REGULAR) LINE_SMALL else it.strokeLineWidth,
            strokeLineCap = it.strokeLineCap,
            strokeLineJoin = it.strokeLineJoin,
        )
    }
    return builder.build()
}
