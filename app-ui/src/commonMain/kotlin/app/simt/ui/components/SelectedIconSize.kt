package app.simt.ui.components

import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.core.snap
import androidx.compose.animation.core.tween
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.LocalUiMotionEnabled

/** The size of an icon button's icon: [baseSize], a little larger while what it stands for is on. */
@Composable
internal fun selectedIconSize(
    isSelected: Boolean,
    baseSize: Dp = IconSize,
): Dp {
    val scale by animateFloatAsState(
        targetValue = if (isSelected) SELECTED_SCALE else 1f,
        animationSpec = if (LocalUiMotionEnabled.current) tween(GROW_MILLIS) else snap(),
        label = "selectedIconScale",
    )
    return baseSize * scale
}

private val IconSize = 24.dp
private const val SELECTED_SCALE = 1.1f
private const val GROW_MILLIS = 200
