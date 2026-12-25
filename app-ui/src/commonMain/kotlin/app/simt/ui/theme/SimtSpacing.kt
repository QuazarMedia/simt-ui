package app.simt.ui.theme

import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * The spacing scale of SIMT Design (C09). Every gap and padding takes one of these, never a number
 * of its own, so that parts made at different times line up. Sizes of icons, targets and pictures
 * are not spacing.
 *
 * The steps are named after their published value, as `space/16` is in the design tokens.
 */
public object SimtSpacing {
    /** An icon and its label, a title and its subtitle. Not for the padding of a page. */
    public val x4: Dp = 4.dp

    /** Inside a compact part, and between small neighbours. */
    public val x8: Dp = 8.dp

    /** Between dense rows or the controls of one group. */
    public val x12: Dp = 12.dp

    /** The edge of a screen on a phone, and the padding of a card. */
    public val x16: Dp = 16.dp

    /** The padding of a relaxed control or card. */
    public val x20: Dp = 20.dp

    /** The padding of a dialog or a wide panel. */
    public val x24: Dp = 24.dp

    /** Between the major sections of a page. */
    public val x32: Dp = 32.dp

    /** Between the parts of an immersive composition. */
    public val x40: Dp = 40.dp
    public val x48: Dp = 48.dp
    public val x64: Dp = 64.dp
    public val x80: Dp = 80.dp
    public val x96: Dp = 96.dp
    public val x128: Dp = 128.dp
}
