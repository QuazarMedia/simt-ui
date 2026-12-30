package app.simt.ui.internal.platform

import androidx.compose.runtime.Composable

@Composable
internal actual fun ObserveBack(onBack: () -> Unit) {
    // iOS has no system Back.
}

@Composable
internal actual fun InterceptBack(
    enabled: Boolean,
    onBack: () -> Unit,
) {
    // iOS has no system Back.
}
