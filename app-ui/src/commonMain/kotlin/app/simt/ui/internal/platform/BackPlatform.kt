package app.simt.ui.internal.platform

import androidx.compose.runtime.Composable

/** Hears the system Back without taking it: the screen below still goes back. No-op without one. */
@Composable
internal expect fun ObserveBack(onBack: () -> Unit)

/** Takes the system Back while [enabled]: it goes to [onBack] and no further. No-op without one. */
@Composable
internal expect fun InterceptBack(
    enabled: Boolean,
    onBack: () -> Unit,
)
