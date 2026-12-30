package app.simt.ui.features.onboarding

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.Button
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.compositeOver
import androidx.compose.ui.unit.dp
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_guide_done
import app.simt.ui.resources.simt_ui_guide_skip
import app.simt.ui.resources.simt_ui_next
import app.simt.ui.theme.SimtSpacing
import org.jetbrains.compose.resources.stringResource

private val DOT_SIZE = 8.dp
private val CURRENT_DOT_WIDTH = 20.dp
private val BUTTON_HEIGHT = 48.dp

/** The word of the button that goes on: "Next", and "Done" on the last step. */
@Composable
internal fun guideAction(isLast: Boolean): String = stringResource(if (isLast) Res.string.simt_ui_guide_done else Res.string.simt_ui_next)

/** What one step says, with the steps as dots above it and the buttons below. */
@Composable
internal fun GuideCard(
    step: GuideStep,
    number: Int,
    count: Int,
    onSkip: () -> Unit,
    onNext: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val isLast = number == count
    Surface(
        modifier = modifier,
        shape = MaterialTheme.shapes.large,
        color = colors.surface.compositeOver(colors.background),
        contentColor = colors.onSurface,
        border = BorderStroke(1.dp, colors.outlineVariant),
    ) {
        Column(Modifier.padding(SimtSpacing.x16), verticalArrangement = Arrangement.spacedBy(SimtSpacing.x12)) {
            if (count > 1) GuideDots(number, count)
            Column(
                Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()),
                verticalArrangement = Arrangement.spacedBy(SimtSpacing.x8),
            ) {
                Text(step.title, style = MaterialTheme.typography.titleMedium)
                Text(step.text, color = colors.onSurfaceVariant, style = MaterialTheme.typography.bodyMedium)
            }
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = if (isLast) Arrangement.End else Arrangement.SpaceBetween,
                itemVerticalAlignment = Alignment.CenterVertically,
            ) {
                if (!isLast) {
                    TextButton(onSkip, Modifier.heightIn(min = BUTTON_HEIGHT)) {
                        Text(stringResource(Res.string.simt_ui_guide_skip))
                    }
                }
                Button(onNext, Modifier.heightIn(min = BUTTON_HEIGHT)) { Text(guideAction(isLast)) }
            }
        }
    }
}

@Composable
private fun GuideDots(
    number: Int,
    count: Int,
) {
    val colors = MaterialTheme.colorScheme
    Row(horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x4)) {
        repeat(count) { dot ->
            val isCurrent = dot == number - 1
            Box(
                Modifier
                    .size(width = if (isCurrent) CURRENT_DOT_WIDTH else DOT_SIZE, height = DOT_SIZE)
                    .background(if (isCurrent) colors.primary else colors.outlineVariant, CircleShape),
            )
        }
    }
}
