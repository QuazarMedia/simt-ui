package app.simt.ui.effects

import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.spring

/**
 * The seven springs of SIMT Design. Use them only where a motion names a spring (C36).
 *
 * A spring with overshoot (every one but [smooth] and [gentle]) never moves text, a boundary or a
 * value being read. With reduced or static motion, use no spring.
 */
public object SimtSprings {
    /** Contact and toggles: a control returns to rest, a switch thumb lands. */
    public fun <T> snap(visibilityThreshold: T? = null): SpringSpec<T> = spring(0.86f, 986.96f, visibilityThreshold)

    /** A change in place: expand, select, neighbours making room. No overshoot. */
    public fun <T> smooth(visibilityThreshold: T? = null): SpringSpec<T> = spring(1f, 438.65f, visibilityThreshold)

    /** A held object: the lift when grabbed and the drop when it lands. */
    public fun <T> lift(visibilityThreshold: T? = null): SpringSpec<T> = spring(0.75f, 322.27f, visibilityThreshold)

    /** A celebrated arrival, such as a completion. Once per change. */
    public fun <T> bouncy(visibilityThreshold: T? = null): SpringSpec<T> = spring(0.62f, 194.96f, visibilityThreshold)

    /** Following input such as a tilt, and the return when it stops. No overshoot. */
    public fun <T> gentle(visibilityThreshold: T? = null): SpringSpec<T> = spring(1f, 109.66f, visibilityThreshold)

    /** A rotary or picker detent: the list snaps to the released item. */
    public fun <T> crown(visibilityThreshold: T? = null): SpringSpec<T> = spring(0.8f, 1218.47f, visibilityThreshold)

    /** A shutter that opens, such as the thumb of a switch turning on. */
    public fun <T> aperture(visibilityThreshold: T? = null): SpringSpec<T> = spring(0.7f, 157.91f, visibilityThreshold)
}
