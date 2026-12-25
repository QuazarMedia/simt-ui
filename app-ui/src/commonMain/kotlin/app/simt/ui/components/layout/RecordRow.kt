package app.simt.ui.components.layout

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.combinedClickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.layout
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.CustomAccessibilityAction
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.customActions
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.dp
import app.simt.ui.theme.SimtSpacing
import kotlin.math.max

/** A quiet sign on a [RecordRow], such as "hidden". [label] is read by screen readers. */
@Immutable
public data class RecordSign(
    val icon: ImageVector,
    val label: String,
)

/**
 * One record in an aligned list (C14): [leading] slot, [title] of up to two lines, an optional
 * second line, an optional short [value] such as a distance, and an [end] slot.
 *
 * The [value] sits beside the title while the title keeps at least half of the row, and moves below
 * it otherwise, or at large text sizes. The row is one button and one screen reader node; [end] is
 * outside it, so a button there is never nested in another target.
 *
 * @param selected null for a row that cannot be selected, else its state.
 * @param contentDescription replaces the words a screen reader says for the row.
 * @param actions offered to screen readers as custom actions of the row.
 */
@Composable
public fun RecordRow(
    title: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    supportingText: String? = null,
    value: String? = null,
    leading: (@Composable () -> Unit)? = null,
    end: (@Composable () -> Unit)? = null,
    sign: RecordSign? = null,
    selected: Boolean? = null,
    onClickLabel: String? = null,
    onLongClick: (() -> Unit)? = null,
    onLongClickLabel: String? = null,
    contentDescription: String? = null,
    actions: List<RowAction> = LocalRowActions.current,
) {
    val rowWidth = remember { RowWidth() }
    val shape = RoundedCornerShape(ROW_CORNER)
    val selection =
        if (selected == true) {
            Modifier
                .background(MaterialTheme.colorScheme.secondaryContainer, shape)
                .border(BorderStroke(1.dp, MaterialTheme.colorScheme.primary), shape)
        } else {
            Modifier
        }
    Row(
        verticalAlignment = Alignment.CenterVertically,
        modifier =
            modifier
                .fillMaxWidth()
                .layout { measurable, constraints ->
                    rowWidth.px = constraints.maxWidth
                    val row = measurable.measure(constraints)
                    layout(row.width, row.height) { row.place(0, 0) }
                }.then(selection),
    ) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            modifier =
                Modifier
                    .weight(1f)
                    .clip(shape)
                    .combinedClickable(
                        role = Role.Button,
                        onClickLabel = onClickLabel,
                        onLongClickLabel = onLongClickLabel,
                        onLongClick = onLongClick,
                        onClick = onClick,
                    ).semantics {
                        if (selected != null) this.selected = selected
                        if (contentDescription != null) this.contentDescription = contentDescription
                        val offered = actions.filter { it.enabled }
                        if (offered.isNotEmpty()) {
                            customActions =
                                offered.map { action ->
                                    CustomAccessibilityAction(action.label) {
                                        action.onClick()
                                        true
                                    }
                                }
                        }
                    }.heightIn(min = ROW_MIN_HEIGHT),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier =
                    Modifier
                        .weight(1f)
                        .then(if (contentDescription != null) Modifier.clearAndSetSemantics {} else Modifier)
                        .padding(start = SimtSpacing.x16, end = if (end == null) SimtSpacing.x16 else 0.dp, top = SimtSpacing.x8, bottom = SimtSpacing.x8),
            ) {
                if (leading != null) {
                    Box(Modifier.padding(end = SimtSpacing.x12)) { leading() }
                }
                RecordText(title, supportingText, value, sign, rowWidth, Modifier.weight(1f))
            }
        }
        if (end != null) {
            Box(Modifier.padding(end = SimtSpacing.x4)) { end() }
        }
    }
}

@Composable
private fun RecordText(
    title: String,
    supportingText: String?,
    value: String?,
    sign: RecordSign?,
    rowWidth: RowWidth,
    modifier: Modifier,
) {
    val largeText = LocalDensity.current.fontScale >= VALUE_BELOW_FONT_SCALE
    Layout(
        modifier = modifier,
        content = {
            Column {
                Text(
                    text = title,
                    style = MaterialTheme.typography.bodyLarge,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = if (largeText) 3 else 2,
                    overflow = TextOverflow.Ellipsis,
                    modifier = Modifier.fillMaxWidth(),
                )
                if (supportingText != null || sign != null) {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        if (sign != null) {
                            Icon(
                                imageVector = sign.icon,
                                contentDescription = sign.label,
                                tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                modifier = Modifier.padding(end = SimtSpacing.x4).size(16.dp),
                            )
                        }
                        if (supportingText != null) {
                            Text(
                                text = supportingText,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 2,
                                overflow = TextOverflow.Ellipsis,
                            )
                        }
                    }
                }
            }
            if (value != null) {
                Text(
                    text = value,
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        },
    ) { measurables, constraints ->
        val width = constraints.maxWidth
        val gap = 8.dp.roundToPx()
        val valueMeasurable = measurables.getOrNull(1)
        val valueWidth = valueMeasurable?.maxIntrinsicWidth(Constraints.Infinity) ?: 0
        val beside =
            valueMeasurable != null && !largeText && width - valueWidth - gap >= (rowWidth.px + 1) / 2
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val valuePlaceable = valueMeasurable?.measure(loose)
        val textWidth = if (beside) width - valueWidth - gap else width
        val text = measurables[0].measure(loose.copy(minWidth = textWidth, maxWidth = textWidth))
        val height =
            when {
                valuePlaceable == null -> text.height
                beside -> max(text.height, valuePlaceable.height)
                else -> text.height + valuePlaceable.height
            }.coerceAtLeast(constraints.minHeight)
        layout(width, height) {
            if (beside && valuePlaceable != null) {
                text.placeRelative(0, (height - text.height) / 2)
                valuePlaceable.placeRelative(width - valuePlaceable.width, (height - valuePlaceable.height) / 2)
            } else {
                text.placeRelative(0, 0)
                valuePlaceable?.placeRelative(0, text.height)
            }
        }
    }
}

/** The width of the whole row, written while the row is measured and read by its text. */
private class RowWidth {
    var px: Int = 0
}

private val ROW_MIN_HEIGHT = 56.dp
private val ROW_CORNER = 20.dp
private const val VALUE_BELOW_FONT_SCALE = 1.5f
