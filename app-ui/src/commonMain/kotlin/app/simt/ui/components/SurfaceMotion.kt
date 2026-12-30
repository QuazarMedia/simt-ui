package app.simt.ui.components

import androidx.compose.animation.core.FiniteAnimationSpec
import androidx.compose.runtime.Composable
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion

/** How a surface or a guide may arrive, move and leave, from the published tiers of `sheetRise`. */
internal enum class SurfaceMotion {
    TRAVEL,
    FADE,
    NONE,
    ;

    fun enterSpec(): FiniteAnimationSpec<Float> = SimtMotion.enterSpec(if (this == TRAVEL) SimtMotion.MEDIUM else SimtMotion.FAST)

    fun exitSpec(): FiniteAnimationSpec<Float> = SimtMotion.exitSpec(SimtMotion.FAST)
}

@Composable
internal fun rememberSurfaceMotion(): SurfaceMotion {
    val tier = LocalCosmosTier.current
    return when {
        !LocalUiMotionEnabled.current || tier == CosmosTier.STATIC -> SurfaceMotion.NONE
        tier == CosmosTier.REDUCED -> SurfaceMotion.FADE
        else -> SurfaceMotion.TRAVEL
    }
}
