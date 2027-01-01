package app.simt.ui.theme

import androidx.compose.material3.ColorScheme
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.luminance

/** Whether this scheme is a light one, told by the luminance of its background. */
public val ColorScheme.isLight: Boolean
    get() = background.luminance() > 0.5f

/** Whether this scheme is for red light only, told by a background and a primary of pure red. */
internal val ColorScheme.isRed: Boolean
    get() = background.isPureRed && primary.isPureRed

/** The light of a thing switched on or won: SIMT gold in a dark theme, `primary` in a light or red one. */
internal val ColorScheme.goldAccent: Color
    get() = if (isLight || isRed) primary else SimtGold

private val SimtGold = Color(0xFFFFC766)

/** Some red, and no green or blue. Black is not. */
private val Color.isPureRed: Boolean
    get() = red > 0f && green == 0f && blue == 0f
