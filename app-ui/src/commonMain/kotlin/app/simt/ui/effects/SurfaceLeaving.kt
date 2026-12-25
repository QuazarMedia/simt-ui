package app.simt.ui.effects

import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.compositionLocalOf

/**
 * `true` for the content of a dialog or a sheet that is on its way out, from before its exit
 * starts. A live native view must not be drawn, resized or removed then: show a picture of it, or
 * hide it. It becomes `false` again if the surface stays.
 */
public val LocalSurfaceLeaving: ProvidableCompositionLocal<Boolean> = compositionLocalOf { false }
