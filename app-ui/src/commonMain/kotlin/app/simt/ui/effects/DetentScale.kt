package app.simt.ui.effects

import androidx.compose.animation.core.Animatable
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.State
import androidx.compose.runtime.remember

/**
 * The scale pulse of the published `instrumentDetent` motif, for a reticle, a badge or a thumb.
 *
 * When [key] changes to a new value that is not null, the scale goes from 1 to [peak] and back
 * once, in 150 ms. It does not play on first composition. It stays 1 with [LocalUiMotionEnabled]
 * off and in the [CosmosTier.REDUCED] and [CosmosTier.STATIC] tiers. Read it in `graphicsLayer`,
 * and do not scale text or a value being read with it.
 */
@Composable
public fun rememberDetentScale(
    key: Any?,
    peak: Float = 1.06f,
): State<Float> {
    val scale = remember { Animatable(1f) }
    val previous = remember { PreviousKey(key) }
    val moves = LocalUiMotionEnabled.current && LocalCosmosTier.current == CosmosTier.FULL
    LaunchedEffect(key, moves) {
        val crossed = key != null && key != previous.value
        previous.value = key
        if (!moves) {
            scale.snapTo(1f)
            return@LaunchedEffect
        }
        val half = SimtMotion.FAST / 2
        if (crossed) scale.animateTo(peak, SimtMotion.standardSpec(half))
        // Also ends a pulse that a change to null cut short.
        if (scale.value != 1f) scale.animateTo(1f, SimtMotion.standardSpec(half))
    }
    return scale.asState()
}

private class PreviousKey(
    var value: Any?,
)
