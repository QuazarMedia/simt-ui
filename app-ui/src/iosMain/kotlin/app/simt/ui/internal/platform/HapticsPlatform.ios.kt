package app.simt.ui.internal.platform

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import app.simt.ui.effects.SimtHaptic
import platform.UIKit.UIImpactFeedbackGenerator
import platform.UIKit.UIImpactFeedbackStyle.UIImpactFeedbackStyleLight
import platform.UIKit.UIImpactFeedbackStyle.UIImpactFeedbackStyleMedium
import platform.UIKit.UIImpactFeedbackStyle.UIImpactFeedbackStyleRigid
import platform.UIKit.UIImpactFeedbackStyle.UIImpactFeedbackStyleSoft
import platform.UIKit.UINotificationFeedbackGenerator
import platform.UIKit.UINotificationFeedbackType.UINotificationFeedbackTypeError
import platform.UIKit.UINotificationFeedbackType.UINotificationFeedbackTypeSuccess
import platform.UIKit.UISelectionFeedbackGenerator

@Composable
internal actual fun rememberHapticPlayer(): (SimtHaptic) -> Unit =
    remember {
        val selection = UISelectionFeedbackGenerator()
        val light = UIImpactFeedbackGenerator(style = UIImpactFeedbackStyleLight)
        val medium = UIImpactFeedbackGenerator(style = UIImpactFeedbackStyleMedium)
        val rigid = UIImpactFeedbackGenerator(style = UIImpactFeedbackStyleRigid)
        val soft = UIImpactFeedbackGenerator(style = UIImpactFeedbackStyleSoft)
        val notification = UINotificationFeedbackGenerator()
        val play: (SimtHaptic) -> Unit = { haptic ->
            when (haptic) {
                SimtHaptic.TICK -> selection.selectionChanged()
                SimtHaptic.PRESS -> light.impactOccurred()
                SimtHaptic.DETENT -> rigid.impactOccurredWithIntensity(0.7)
                SimtHaptic.LIFT -> medium.impactOccurred()
                SimtHaptic.DROP -> soft.impactOccurred()
                SimtHaptic.CONFIRM -> notification.notificationOccurred(UINotificationFeedbackTypeSuccess)
                SimtHaptic.REJECT -> notification.notificationOccurred(UINotificationFeedbackTypeError)
            }
        }
        play
    }
