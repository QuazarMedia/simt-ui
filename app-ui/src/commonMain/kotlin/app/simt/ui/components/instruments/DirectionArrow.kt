package app.simt.ui.components.instruments

import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * A small filled needle that points at [degrees], clockwise from the top of the screen.
 *
 * [degrees] is read in the layer only, so turning recomposes, measures and draws nothing again. NaN
 * or infinity draws no arrow and keeps its place. It is never mirrored in right-to-left layouts.
 *
 * It is decoration for screen readers: say the direction in words beside it, or give
 * [contentDescription].
 */
@Composable
public fun DirectionArrow(
    degrees: () -> Float,
    modifier: Modifier = Modifier,
    size: Dp = 24.dp,
    color: Color = MaterialTheme.colorScheme.primary,
    contentDescription: String? = null,
) {
    val spoken =
        if (contentDescription == null) {
            Modifier
        } else {
            Modifier.semantics {
                this.contentDescription = contentDescription
                role = Role.Image
            }
        }
    Spacer(
        modifier
            .size(size)
            .then(spoken)
            .graphicsLayer {
                val turn = degrees()
                alpha = if (turn.isFinite()) 1f else 0f
                if (turn.isFinite()) rotationZ = turn % FULL_TURN
            }.drawWithCache {
                val side = this.size.minDimension
                val left = (this.size.width - side) / 2f
                val top = (this.size.height - side) / 2f
                val needle =
                    Path().apply {
                        moveTo(left + side * 0.5f, top + side * 0.04f)
                        lineTo(left + side * 0.82f, top + side * 0.92f)
                        lineTo(left + side * 0.5f, top + side * 0.72f)
                        lineTo(left + side * 0.18f, top + side * 0.92f)
                        close()
                    }
                onDrawBehind { drawPath(needle, color) }
            },
    )
}

private const val FULL_TURN = 360f
