package app.simt.ui.internal.platform

import androidx.activity.OnBackPressedCallback
import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.runtime.Composable
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState

@Composable
internal actual fun ObserveBack(onBack: () -> Unit) {
    val dispatcher = LocalOnBackPressedDispatcherOwner.current?.onBackPressedDispatcher ?: return
    val latest by rememberUpdatedState(onBack)
    DisposableEffect(dispatcher) {
        val callback =
            object : OnBackPressedCallback(true) {
                override fun handleOnBackPressed() {
                    isEnabled = false
                    latest()
                    dispatcher.onBackPressed()
                }
            }
        dispatcher.addCallback(callback)
        onDispose { callback.remove() }
    }
}

@Composable
internal actual fun InterceptBack(
    enabled: Boolean,
    onBack: () -> Unit,
) {
    if (LocalOnBackPressedDispatcherOwner.current != null) BackHandler(enabled, onBack)
}
