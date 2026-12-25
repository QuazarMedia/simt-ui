package app.simt.ui.internal.platform

import androidx.compose.runtime.Composable

/** Hears the system Back without taking it: the screen below still goes back. No-op without one. */
@Composable
internal expect fun ObserveBack(onBack: () -> Unit)
