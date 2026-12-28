package app.simt.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.luminance

/** Whether this scheme is a light one, told by the luminance of its background. */
public val ColorScheme.isLight: Boolean
    get() = background.luminance() > 0.5f
