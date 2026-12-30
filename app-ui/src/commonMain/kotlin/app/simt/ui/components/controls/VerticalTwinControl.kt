package app.simt.ui.components.controls

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.indication
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.effects.LongPressTooltip
import app.simt.ui.theme.SimtSpacing
import app.simt.ui.theme.isLight

/** Measures of [VerticalTwinControl]. */
public object VerticalTwinControlDefaults {
    /** The room the control takes, which is its two touch targets of 48 x 48 dp. */
    public val Size: DpSize = DpSize(48.dp, 96.dp)
}

private val CapsuleInset = SimtSpacing.x4
private val HairlineWidth = 1.dp
private val IconSize = SimtSpacing.x20
private const val DARK_CONTAINER_ALPHA = 0.92f
private const val DISABLED_ICON_ALPHA = 0.38f

/** The part of the capsule that one touch target shows. */
private enum class TwinHalf(
    val shape: Shape,
    val inset: PaddingValues,
) {
    Top(
        shape = RoundedCornerShape(topStartPercent = 50, topEndPercent = 50),
        inset = PaddingValues(start = CapsuleInset, top = CapsuleInset, end = CapsuleInset),
    ),
    Bottom(
        shape = RoundedCornerShape(bottomStartPercent = 50, bottomEndPercent = 50),
        inset = PaddingValues(start = CapsuleInset, end = CapsuleInset, bottom = CapsuleInset),
    ),
}

/**
 * Two independently enabled icon actions, one above the other, in a slim neutral capsule with a
 * hairline. The visible capsule is 4 dp smaller on every side than the touch area of
 * [VerticalTwinControlDefaults.Size].
 */
@Composable
public fun VerticalTwinControl(
    topIcon: ImageVector,
    bottomIcon: ImageVector,
    topContentDescription: String,
    bottomContentDescription: String,
    onTopClick: () -> Unit,
    onBottomClick: () -> Unit,
    modifier: Modifier = Modifier,
    topEnabled: Boolean = true,
    bottomEnabled: Boolean = true,
) {
    val colorScheme = MaterialTheme.colorScheme
    val container =
        if (colorScheme.isLight) {
            colorScheme.surface
        } else {
            colorScheme.surfaceContainerHigh.copy(alpha = DARK_CONTAINER_ALPHA)
        }
    Box(modifier.size(VerticalTwinControlDefaults.Size)) {
        Box(
            Modifier
                .matchParentSize()
                .padding(CapsuleInset)
                .background(container, CircleShape)
                .border(HairlineWidth, colorScheme.outlineVariant, CircleShape),
        )
        Column(Modifier.fillMaxSize()) {
            val halfModifier = Modifier.weight(1f)
            TwinControlHalf(TwinHalf.Top, topIcon, topContentDescription, topEnabled, onTopClick, halfModifier)
            TwinControlHalf(TwinHalf.Bottom, bottomIcon, bottomContentDescription, bottomEnabled, onBottomClick, halfModifier)
        }
    }
}

/** A touch target that presses and focuses only the visible part of the capsule inside it. */
@Composable
private fun TwinControlHalf(
    half: TwinHalf,
    icon: ImageVector,
    contentDescription: String,
    enabled: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val interactionSource = remember { MutableInteractionSource() }
    val onSurface = MaterialTheme.colorScheme.onSurface
    LongPressTooltip(contentDescription, modifier) {
        Box(
            Modifier
                .fillMaxSize()
                .semantics(mergeDescendants = true) {
                    this.contentDescription = contentDescription
                    this.role = Role.Button
                }.clickable(
                    interactionSource = interactionSource,
                    indication = null,
                    enabled = enabled,
                    role = Role.Button,
                    onClick = onClick,
                ),
        ) {
            Box(
                modifier =
                    Modifier
                        .matchParentSize()
                        .padding(half.inset)
                        .clip(half.shape)
                        .indication(interactionSource, ripple(color = onSurface)),
                contentAlignment = Alignment.Center,
            ) {
                SimtIcon(
                    icon = icon,
                    contentDescription = null,
                    size = IconSize,
                    tint = if (enabled) onSurface else onSurface.copy(alpha = DISABLED_ICON_ALPHA),
                )
            }
        }
    }
}
