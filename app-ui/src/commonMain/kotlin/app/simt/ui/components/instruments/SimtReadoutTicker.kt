package app.simt.ui.components.instruments

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.text.BasicText
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.clipRect
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.layout.layout
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.text.TextLayoutResult
import androidx.compose.ui.text.TextMeasurer
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.drawText
import androidx.compose.ui.text.rememberTextMeasurer
import androidx.compose.ui.text.style.LineHeightStyle
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDirection
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.constrainHeight
import androidx.compose.ui.unit.constrainWidth
import androidx.compose.ui.unit.em
import androidx.compose.ui.unit.sp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import kotlin.math.ceil

/**
 * A large reading, such as a distance or a count, with an optional [unit] and [label]: the published
 * `readoutTicker`.
 *
 * The number stays on one line with tabular digits. It is [maxFontSize] high and shrinks to fit its
 * width, down to [minFontSize]; a number that does not fit even then is drawn smaller rather than
 * cut. Its height comes from [maxFontSize] only, so a new value moves nothing around it. The font,
 * weight and alignment come from [style]; to centre it or put it at the end, give [modifier] a
 * width.
 *
 * With [rolls] the digits that changed move one line in the direction of the change (`numberRoll`),
 * and unchanged digits hold still. On [CosmosTier.REDUCED] they cross-fade in 150 ms. On
 * [CosmosTier.STATIC] or with [LocalUiMotionEnabled] off they change at once. Without [rolls] there
 * is no animation at all, for a value that changes many times a second. Rolling is for slow values.
 * No haptic is played.
 *
 * A screen reader gets one node with the final value from the first frame (C18): [contentDescription]
 * if given, else the value, unit and label. Nothing is announced by itself; add a live region on
 * [modifier] for a value that should be.
 */
@Composable
public fun SimtReadoutTicker(
    value: String,
    modifier: Modifier = Modifier,
    unit: String? = null,
    label: String? = null,
    style: TextStyle = MaterialTheme.typography.displayLarge,
    minFontSize: TextUnit = 32.sp,
    maxFontSize: TextUnit = 64.sp,
    color: Color = MaterialTheme.colorScheme.onSurface,
    secondaryColor: Color = MaterialTheme.colorScheme.onSurfaceVariant,
    rolls: Boolean = false,
    contentDescription: String? = null,
) {
    require(minFontSize.value <= maxFontSize.value) { "minFontSize must not be more than maxFontSize" }
    val measurer = rememberTextMeasurer()
    val roll = if (rolls) rememberRoll(value) else null
    val spoken =
        contentDescription
            ?: listOfNotNull(if (unit == null) value else "$value $unit", label).joinToString(", ")

    Column(
        modifier.clearAndSetSemantics { this.contentDescription = spoken },
        horizontalAlignment = style.textAlign.toAlignment(),
    ) {
        val line = remember { ReadoutLine() }
        Spacer(
            Modifier
                .layout { measurable, constraints ->
                    line.fit(measurer, value, unit, roll?.from, style, minFontSize, maxFontSize, constraints, this.layoutDirection)
                    val width = constraints.constrainWidth(ceil(line.contentWidth).toInt())
                    val height = constraints.constrainHeight(line.height)
                    val placeable = measurable.measure(Constraints.fixed(width, height))
                    layout(width, height) { placeable.place(0, 0) }
                }.drawBehind {
                    drawReadout(line, value, roll, color, secondaryColor)
                },
        )
        if (label != null) {
            BasicText(label, style = MaterialTheme.typography.labelLarge.copy(color = secondaryColor))
        }
    }
}

private fun TextAlign.toAlignment(): Alignment.Horizontal =
    when (this) {
        TextAlign.Center -> Alignment.CenterHorizontally
        TextAlign.End -> Alignment.End
        TextAlign.Left -> AbsoluteAlignment.Left
        TextAlign.Right -> AbsoluteAlignment.Right
        else -> Alignment.Start
    }

/** One change of a rolling value. [progress] goes from 0, the old value, to 1. */
private class Roll(
    val from: String?,
    val direction: Int,
    val progress: Animatable<Float, AnimationVector1D>,
    val fades: Boolean,
)

private class LastValue(
    var value: String?,
)

@Composable
private fun rememberRoll(value: String): Roll {
    val tier = LocalCosmosTier.current
    val moves = LocalUiMotionEnabled.current && tier != CosmosTier.STATIC
    val last = remember { LastValue(null) }
    // Made during composition, so that the first frame of a new value already shows the old one.
    val roll =
        remember(value) {
            val from = last.value?.takeIf { moves && it != value }
            Roll(
                from = from,
                direction = if (from == null) 1 else rollDirection(from, value),
                progress = Animatable(if (from == null) 1f else 0f),
                fades = tier == CosmosTier.REDUCED,
            )
        }
    SideEffect { last.value = value }
    LaunchedEffect(roll, moves) {
        when {
            !moves -> roll.progress.snapTo(1f)
            roll.progress.value < 1f ->
                roll.progress.animateTo(
                    1f,
                    if (roll.fades) SimtMotion.standardSpec(SimtMotion.FAST) else SimtSprings.smooth(ROLL_THRESHOLD),
                )
        }
    }
    return roll
}

/** The measured parts of a reading, kept between measure and draw. */
private class ReadoutLine {
    lateinit var number: TextLayoutResult
    var previous: TextLayoutResult? = null
    var unit: TextLayoutResult? = null
    var height = 0
    var baseline = 0f
    var gap = 0f
    var contentWidth = 0f
    var shrink = 1f
    var rightToLeft = false

    fun fit(
        measurer: TextMeasurer,
        value: String,
        unitText: String?,
        from: String?,
        style: TextStyle,
        min: TextUnit,
        max: TextUnit,
        constraints: Constraints,
        direction: LayoutDirection,
    ) {
        val numbers = style.numberStyle()

        fun measure(size: Float) {
            number = measurer.measure(value, numbers.copy(fontSize = size.sp), softWrap = false, maxLines = 1)
            unit =
                unitText?.let {
                    measurer.measure(
                        it,
                        numbers.copy(fontSize = (size * UNIT_SCALE).sp, textDirection = TextDirection.Content),
                        softWrap = false,
                        maxLines = 1,
                    )
                }
            gap = if (unit == null) 0f else number.size.height * UNIT_GAP
            contentWidth = number.size.width + gap + (unit?.size?.width ?: 0)
        }

        // The tallest line this reading can have, whatever its digits.
        val reference = measurer.measure("0", numbers.copy(fontSize = max), softWrap = false, maxLines = 1)
        height = reference.size.height
        baseline = reference.firstBaseline

        measure(max.value)
        var size = max.value
        val available = if (constraints.hasBoundedWidth) constraints.maxWidth.toFloat() else Float.POSITIVE_INFINITY
        if (contentWidth > available) {
            size = (size * available / contentWidth).coerceAtLeast(min.value)
            measure(size)
        }
        shrink = if (contentWidth > available && contentWidth > 0f) available / contentWidth else 1f
        contentWidth *= shrink
        previous = from?.let { measurer.measure(it, numbers.copy(fontSize = size.sp), softWrap = false, maxLines = 1) }
        rightToLeft = direction == LayoutDirection.Rtl
    }

    private fun TextStyle.numberStyle(): TextStyle =
        copy(
            fontFeatureSettings = listOfNotNull(fontFeatureSettings, "tnum").joinToString(", "),
            // A number reads left to right in every language, sign and degree included.
            textDirection = TextDirection.Ltr,
            textAlign = TextAlign.Unspecified,
            lineHeight = LINE_HEIGHT,
            lineHeightStyle = LineHeightStyle(LineHeightStyle.Alignment.Center, LineHeightStyle.Trim.None),
        )
}

private fun DrawScope.drawReadout(
    line: ReadoutLine,
    value: String,
    roll: Roll?,
    color: Color,
    unitColor: Color,
) {
    val number = line.number
    val unit = line.unit
    val unitWidth = unit?.size?.width ?: 0
    // The unit follows the number in reading order.
    val numberLeft = if (unit != null && line.rightToLeft) unitWidth + line.gap else 0f
    val unitLeft = if (line.rightToLeft) 0f else number.size.width + line.gap
    val top = line.baseline - number.firstBaseline

    scale(line.shrink, pivot = Offset(0f, line.baseline)) {
        if (unit != null) {
            val unitTop = line.baseline - unit.firstBaseline
            drawText(unit, unitColor, Offset(unitLeft, unitTop))
        }
        val x = numberLeft
        val previous = line.previous
        val progress = roll?.progress?.value ?: 1f
        if (roll == null || previous == null || roll.from == null || progress >= 1f) {
            drawText(number, color, Offset(x, top))
        } else {
            drawRoll(number, previous, value, roll, progress, x, top, color)
        }
    }
}

private fun DrawScope.drawRoll(
    number: TextLayoutResult,
    previous: TextLayoutResult,
    value: String,
    roll: Roll,
    progress: Float,
    x: Float,
    top: Float,
    color: Color,
) {
    val from = roll.from ?: return
    // Both end at the same place, so that the units stay under the units.
    val oldX = x + number.size.width - previous.size.width
    val travel = if (roll.fades) 0f else number.size.height * roll.direction.toFloat()
    val bottom = top + number.size.height
    for (index in value.indices) {
        val cell = number.getBoundingBox(index)
        val replaced = replacedIndex(from, value, index)
        val same = replaced >= 0 && from[replaced] == value[index]
        val rolls = !same && (value[index].isDigit() || (replaced >= 0 && from[replaced].isDigit()))
        clipRect(left = x + cell.left, top = top, right = x + cell.right, bottom = bottom) {
            drawText(
                number,
                color,
                Offset(x, if (rolls) top + travel * (1f - progress) else top),
                alpha = if (rolls && roll.fades) progress else 1f,
            )
        }
        if (rolls && replaced >= 0) {
            val oldCell = previous.getBoundingBox(replaced)
            clipRect(left = oldX + oldCell.left, top = top, right = oldX + oldCell.right, bottom = bottom) {
                drawText(
                    previous,
                    color,
                    Offset(oldX, top - travel * progress),
                    alpha = if (roll.fades) 1f - progress else 1f,
                )
            }
        }
    }
}

private val LINE_HEIGHT = 1.25.em
private const val UNIT_SCALE = 0.4f
private const val UNIT_GAP = 0.08f
private const val ROLL_THRESHOLD = 0.001f
