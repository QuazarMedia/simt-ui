package app.simt.ui.components.instruments

import androidx.compose.runtime.Composable
import androidx.compose.runtime.Stable
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.ParentDataModifier
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth

/** The content of a [RadialScaffold]. A child without a radial position sits in the middle. */
@Stable
public interface RadialScope {
    /**
     * Puts the centre of this child at [angleDegrees] on the instrument, so the instrument's
     * rotation is added, and at [radiusFraction] of its radius. The child keeps its own size and
     * stays upright. Both are read in the child's layer: moving a mark recomposes and places nothing.
     */
    public fun Modifier.radialPosition(
        angleDegrees: () -> Float,
        radiusFraction: () -> Float,
    ): Modifier
}

private object RadialScopeInstance : RadialScope {
    override fun Modifier.radialPosition(
        angleDegrees: () -> Float,
        radiusFraction: () -> Float,
    ): Modifier = then(RadialPosition(angleDegrees, radiusFraction))
}

private data class RadialPosition(
    val angleDegrees: () -> Float,
    val radiusFraction: () -> Float,
) : ParentDataModifier {
    override fun Density.modifyParentData(parentData: Any?): Any = this@RadialPosition
}

@Composable
internal fun RadialContent(
    rotationDegrees: () -> Float,
    modifier: Modifier,
    content: @Composable RadialScope.() -> Unit,
) {
    Layout(content = { RadialScopeInstance.content() }, modifier = modifier) { measurables, constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val placeables = measurables.map { it.measure(loose) }
        val width = constraints.constrainWidth(constraints.minWidth)
        val height = constraints.constrainHeight(constraints.minHeight)
        layout(width, height) {
            val radius = minOf(width, height) / 2f
            for (index in placeables.indices) {
                val placeable = placeables[index]
                val position = placeable.parentData as? RadialPosition
                // The layer moves the child, so a slow turn glides between pixels instead of
                // stepping over them. Directions are never mirrored, so this is not placeRelative.
                placeable.placeWithLayer(0, 0) {
                    val fromCentre =
                        if (position == null) {
                            Offset.Zero
                        } else {
                            radialOffset(position.angleDegrees() + rotationDegrees(), radius * position.radiusFraction())
                        }
                    translationX = (width - placeable.width) / 2f + fromCentre.x
                    translationY = (height - placeable.height) / 2f + fromCentre.y
                }
            }
        }
    }
}
