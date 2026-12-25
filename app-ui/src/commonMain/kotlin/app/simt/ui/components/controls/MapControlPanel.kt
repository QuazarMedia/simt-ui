package app.simt.ui.components.controls

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.MyLocation
import androidx.compose.material.icons.filled.Remove
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.TextUnit
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.simt.ui.effects.LongPressTooltipEffect
import app.simt.ui.theme.SimtSpacing

private val MapControlButtonSize = 48.dp
private val MapPanelColor = Color(0xCC1A1F3A)

/** As see-through as the header, so that both let the same amount of map show. */
private const val TOOLBOX_ALPHA = 0.8f

/**
 * The column of buttons over a map or a scene, at its bottom end. It holds [MapControlButton]s only:
 * what is there to read, such as a [MapScale], stands beside it. Give it a scroll where the height
 * may not hold every button.
 *
 * @param border for a map that can have the same colour as the toolbox.
 */
@Composable
public fun MapToolbox(
    modifier: Modifier = Modifier,
    color: Color = MaterialTheme.colorScheme.surface.copy(alpha = TOOLBOX_ALPHA),
    contentColor: Color = MaterialTheme.colorScheme.onSurface,
    border: BorderStroke? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    Surface(modifier = modifier, shape = MaterialTheme.shapes.large, color = color, contentColor = contentColor, border = border) {
        Column(
            modifier = Modifier.padding(SimtSpacing.x4),
            horizontalAlignment = Alignment.CenterHorizontally,
            content = content,
        )
    }
}

/** A [MapToolbox] that is dark in every theme, with caller-owned recenter, zoom and additional actions. */
@Composable
public fun MapControlPanel(
    onRecenter: () -> Unit,
    onZoomIn: () -> Unit,
    onZoomOut: () -> Unit,
    recenterContentDescription: String,
    zoomInContentDescription: String,
    zoomOutContentDescription: String,
    modifier: Modifier = Modifier,
    recenterIcon: ImageVector = Icons.Default.MyLocation,
    zoomInfo: (@Composable () -> Unit)? = null,
    additionalContent: @Composable ColumnScope.() -> Unit = {},
) {
    MapToolbox(modifier = modifier, color = MapPanelColor, contentColor = Color.White) {
        MapControlButton(
            icon = recenterIcon,
            onClick = onRecenter,
            contentDescription = recenterContentDescription,
        )

        Spacer(modifier = Modifier.height(SimtSpacing.x8))

        MapControlButton(
            icon = Icons.Default.Add,
            onClick = onZoomIn,
            contentDescription = zoomInContentDescription,
        )

        zoomInfo?.invoke()

        MapControlButton(
            icon = Icons.Default.Remove,
            onClick = onZoomOut,
            contentDescription = zoomOutContentDescription,
        )

        additionalContent()
    }
}

/** A 48 dp map-panel action with an accessible long-press tooltip. */
@Composable
public fun MapControlButton(
    icon: ImageVector,
    onClick: () -> Unit,
    contentDescription: String,
    modifier: Modifier = Modifier,
    tint: Color = LocalContentColor.current,
    enabled: Boolean = true,
) {
    val effectiveTint = if (enabled) tint else tint.copy(alpha = 0.4f)
    MapControlButton(onClick = onClick, contentDescription = contentDescription, modifier = modifier, enabled = enabled) {
        Icon(
            imageVector = icon,
            contentDescription = null,
            tint = effectiveTint,
            modifier = Modifier.size(22.dp),
        )
    }
}

/** A 48 dp map-panel action that draws its own [content], such as a needle that turns. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun MapControlButton(
    onClick: () -> Unit,
    contentDescription: String,
    modifier: Modifier = Modifier,
    enabled: Boolean = true,
    content: @Composable BoxScope.() -> Unit,
) {
    LongPressTooltipEffect(
        tooltipText = contentDescription,
        onClick = onClick,
        modifier = modifier,
        contentModifier = Modifier.size(MapControlButtonSize).semantics { this.contentDescription = contentDescription },
        fillMaxHeight = false,
        contentAlignment = Alignment.Center,
        enabled = enabled,
        role = Role.Button,
        content = content,
    )
}

/** A small caller-styled label for map-panel value readouts. */
@Composable
public fun MapControlLabel(
    text: String,
    modifier: Modifier = Modifier,
    color: Color = Color.White.copy(alpha = 0.7f),
    fontSize: TextUnit = 11.sp,
    fontWeight: FontWeight? = null,
) {
    Text(
        text = text,
        modifier = modifier,
        color = color,
        fontSize = fontSize,
        fontWeight = fontWeight,
    )
}
