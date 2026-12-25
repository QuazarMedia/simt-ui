package app.simt.ui.components.controls

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shadow
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/**
 * How far a length on the map is: [text] over a line of [barWidth]. It has no surface and no
 * border, so that it does not pass for a button.
 *
 * @param outline drawn around the line and the text, to keep them legible on what is behind.
 */
@Composable
public fun MapScale(
    text: String,
    barWidth: Dp,
    contentDescription: String,
    modifier: Modifier = Modifier,
    color: Color = Color.White,
    outline: Color = Color.Black,
) {
    Column(
        modifier = modifier.clearAndSetSemantics { this.contentDescription = contentDescription },
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text(
            text = text,
            color = color,
            style = MaterialTheme.typography.labelSmall.copy(shadow = Shadow(outline, blurRadius = 4f)),
        )
        Canvas(Modifier.width(barWidth).height(6.dp)) {
            val stroke = 2.dp.toPx()
            for ((ink, width) in listOf(outline to stroke * 2, color to stroke)) {
                val bottom = size.height - stroke
                drawLine(ink, Offset(0f, bottom), Offset(size.width, bottom), width)
                drawLine(ink, Offset(0f, 0f), Offset(0f, bottom), width)
                drawLine(ink, Offset(size.width, 0f), Offset(size.width, bottom), width)
            }
        }
    }
}
