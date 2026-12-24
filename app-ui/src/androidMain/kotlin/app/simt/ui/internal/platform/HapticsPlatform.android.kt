package app.simt.ui.internal.platform

import android.os.Build
import android.view.HapticFeedbackConstants
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalView
import app.simt.ui.effects.SimtHaptic

@Composable
internal actual fun rememberHapticPlayer(): (SimtHaptic) -> Unit {
    val view = LocalView.current
    return remember(view) {
        // No override flags, so the system setting is followed.
        { haptic -> view.performHapticFeedback(hapticConstant(haptic)) }
    }
}

internal fun hapticConstant(haptic: SimtHaptic): Int =
    when (haptic) {
        SimtHaptic.TICK ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                HapticFeedbackConstants.SEGMENT_TICK
            } else {
                HapticFeedbackConstants.CLOCK_TICK
            }

        SimtHaptic.PRESS -> HapticFeedbackConstants.VIRTUAL_KEY

        SimtHaptic.DETENT ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                HapticFeedbackConstants.GESTURE_THRESHOLD_ACTIVATE
            } else {
                HapticFeedbackConstants.CONTEXT_CLICK
            }

        SimtHaptic.LIFT ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
                HapticFeedbackConstants.DRAG_START
            } else {
                HapticFeedbackConstants.LONG_PRESS
            }

        SimtHaptic.DROP ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                HapticFeedbackConstants.GESTURE_END
            } else {
                HapticFeedbackConstants.VIRTUAL_KEY_RELEASE
            }

        SimtHaptic.CONFIRM ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                HapticFeedbackConstants.CONFIRM
            } else {
                HapticFeedbackConstants.CONTEXT_CLICK
            }

        SimtHaptic.REJECT ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                HapticFeedbackConstants.REJECT
            } else {
                HapticFeedbackConstants.LONG_PRESS
            }
    }
