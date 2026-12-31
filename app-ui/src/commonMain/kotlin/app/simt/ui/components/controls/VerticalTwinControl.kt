package app.simt.ui.components.controls

import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.DpSize
import app.simt.ui.components.layout.RowAction

/** Measures of [VerticalTwinControl]. */
public object VerticalTwinControlDefaults {
    /** The room the control takes, which is its two touch targets of 48 x 48 dp. */
    public val Size: DpSize = DpSize(VerticalControlTarget, VerticalControlTarget * 2)
}

/**
 * A [VerticalControl] of two actions. It takes [VerticalTwinControlDefaults.Size].
 */
@Composable
public fun VerticalTwinControl(
    topIcon: ImageVector,
    bottomIcon: ImageVector,
    topContentDescription: String,
    bottomContentDescription: String,
    onTopClick: () -> Unit,
    onBottomClick: () -> Unit,
    modifier: Modifier = Modifier,
    topEnabled: Boolean = true,
    bottomEnabled: Boolean = true,
) {
    VerticalControl(
        actions =
            listOf(
                RowAction(topContentDescription, topIcon, enabled = topEnabled, onClick = onTopClick),
                RowAction(bottomContentDescription, bottomIcon, enabled = bottomEnabled, onClick = onBottomClick),
            ),
        modifier = modifier,
    )
}
