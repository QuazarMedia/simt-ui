package app.simt.ui.internal.platform

import androidx.compose.runtime.Composable
import app.simt.ui.effects.SimtHaptic

@Composable
internal expect fun rememberHapticPlayer(): (SimtHaptic) -> Unit
