package app.simt.ui.components

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.drawscope.DrawScope

/** The star of the app icon, in the units of its 108 viewport. Its core is at (54, 54). */
private val POINTS =
    listOf(
        Offset(54f, 21f),
        Offset(58.8f, 49.2f),
        Offset(69f, 54f),
        Offset(58.8f, 58.8f),
        Offset(54f, 73.5f),
        Offset(49.2f, 58.8f),
        Offset(39f, 54f),
        Offset(49.2f, 49.2f),
    )
private const val CENTER_X = 54f
private const val CORE_Y = 54f
private const val TOP = 21f
private const val BOTTOM = 73.5f
private const val MIDDLE_Y = (TOP + BOTTOM) / 2f
private const val CORE_RADIUS = 2.9f

internal const val APP_STAR_HEIGHT = BOTTOM - TOP

/** The core, seen from the origin of [appStarPath]. */
internal val AppStarCore = Offset(0f, CORE_Y - MIDDLE_Y)

/**
 * The outline of the star, with its origin at the middle of its height, so that a turn around it
 * keeps the long tip off the core.
 */
internal fun appStarPath(): Path =
    Path().apply {
        POINTS.forEachIndexed { index, point ->
            val x = point.x - CENTER_X
            val y = point.y - MIDDLE_Y
            if (index == 0) moveTo(x, y) else lineTo(x, y)
        }
        close()
    }

/** The star and its core, [path] being [appStarPath]. */
internal fun DrawScope.drawAppStar(
    path: Path,
    color: Color,
    coreColor: Color,
    alpha: Float = 1f,
) {
    drawPath(path, color, alpha)
    drawCircle(coreColor, CORE_RADIUS, AppStarCore, alpha)
}
