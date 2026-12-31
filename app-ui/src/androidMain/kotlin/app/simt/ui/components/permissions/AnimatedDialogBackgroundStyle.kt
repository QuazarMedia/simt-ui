package app.simt.ui.components.permissions

import androidx.compose.ui.graphics.Color

/**
 * Accent choice for an animated header background: [NetworkGrid] takes the secondary color,
 * every other style the primary. The styles do not differ in what is drawn.
 */
public enum class AnimatedDialogBackgroundStyle {
    NetworkGrid,
    RadarSweep,
    Geometric,
}

internal fun AnimatedDialogBackgroundStyle.accent(
    primaryColor: Color,
    secondaryColor: Color,
): Color = if (this == AnimatedDialogBackgroundStyle.NetworkGrid) secondaryColor else primaryColor
