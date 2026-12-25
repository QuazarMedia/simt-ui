package app.simt.ui.components.dialogs

import android.view.WindowManager
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.sizeIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material3.Icon
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import androidx.compose.ui.window.DialogWindowProvider
import app.simt.ui.components.GradientDivider
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.SurfaceTransition
import app.simt.ui.components.buttons.SimtIconButton
import app.simt.ui.components.canopyGlass
import app.simt.ui.components.leavingSemantics
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.components.rememberSurfaceTransition
import app.simt.ui.components.swallowTouches
import app.simt.ui.effects.LocalSurfaceLeaving
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_cancel
import app.simt.ui.theme.SimtSpacing
import org.jetbrains.compose.resources.stringResource

/**
 * The two centered-panel layouts served by [SimtDialog].
 *
 * - [Alert] — Material 3 `AlertDialog`-style panel: optional icon halo, title, styled body, a
 *   [GradientDivider] hairline, and a trailing action row (confirm/dismiss).
 * - [Glass] — a plain glass panel hosting fully custom, centered content with an optional close
 *   affordance and no imposed action row (for animated/creation flows).
 */
public enum class SimtDialogVariant {
    Alert,
    Glass,
}

/**
 * Canonical centered glass dialog surface (Layer 1) — the single source of truth for the app's
 * centered panel dialogs. It owns the modal mechanics once (platform/nav window hosting, window
 * animation suppression, tier-aware entrance/exit) and renders one of the [SimtDialogVariant]
 * panels on top. Back, a tap outside and the close button play the exit before their callback;
 * [LocalSurfaceLeaving] is `true` for the content meanwhile. The action buttons are the caller's,
 * so a caller that removes the dialog from them gets no exit.
 *
 * Prefer the Layer-2 presets ([ConfirmDialog], [PromptDialog], [ActionListDialog], …) over calling
 * this directly; reach for `SimtDialog` when you need a bespoke panel.
 *
 * @param accentColor Leading color for the glass border gradient and (Alert) icon halo. Defaults
 *   to the theme primary.
 * @param onClose Glass-variant only: renders a small circular close (X) at the top-end corner.
 * @param wrapInDialog When true (default) the panel hosts its own platform [Dialog] window. Set to
 *   false when already hosted by a Navigation Compose `dialog<>` destination to avoid a double scrim.
 * @param usePlatformDefaultWidth When false, callers can size the panel relative to the full window
 *   through [modifier].
 * @param confirmDismiss Asked before Back, a tap outside and the close button. `false` keeps the
 *   dialog, for example to ask the person first.
 */
@Composable
public fun SimtDialog(
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    variant: SimtDialogVariant = SimtDialogVariant.Alert,
    confirmButton: (@Composable () -> Unit)? = null,
    dismissButton: (@Composable () -> Unit)? = null,
    icon: (@Composable () -> Unit)? = null,
    title: (@Composable () -> Unit)? = null,
    text: (@Composable ColumnScope.() -> Unit)? = null,
    accentColor: Color? = null,
    onClose: (() -> Unit)? = null,
    wrapInDialog: Boolean = true,
    dismissOnBackPress: Boolean = true,
    dismissOnClickOutside: Boolean = true,
    usePlatformDefaultWidth: Boolean = true,
    confirmDismiss: () -> Boolean = { true },
) {
    val motion = rememberSurfaceMotion()
    val transition = rememberSurfaceTransition(motion, returnsIfKept = true)
    val currentOnDismissRequest by rememberUpdatedState(onDismissRequest)
    val currentOnClose by rememberUpdatedState(onClose)

    fun requestClose(then: () -> Unit) {
        if (!transition.isLeaving && confirmDismiss()) transition.close(then = then)
    }

    CosmosDialogWindow(
        wrapInDialog = wrapInDialog,
        onDismissRequest = { requestClose { currentOnDismissRequest() } },
        transition = transition,
        motion = motion,
        dismissOnBackPress = dismissOnBackPress,
        dismissOnClickOutside = dismissOnClickOutside,
        usePlatformDefaultWidth = usePlatformDefaultWidth,
    ) {
        when (variant) {
            SimtDialogVariant.Alert ->
                AlertPanel(
                    modifier = modifier,
                    confirmButton = confirmButton,
                    dismissButton = dismissButton,
                    icon = icon,
                    title = title,
                    text = text,
                    accentColor = accentColor,
                )

            SimtDialogVariant.Glass ->
                GlassPanel(
                    modifier = modifier,
                    accent = accentColor,
                    onClose = onClose?.let { { requestClose { currentOnClose?.invoke() } } },
                    content = text ?: {},
                )
        }
    }
}

/**
 * Shared modal mechanics for every [SimtDialog] variant: optional platform [Dialog] hosting, a
 * suppressed platform/nav window animation, and the tier-aware entrance and exit.
 */
@Composable
private fun CosmosDialogWindow(
    wrapInDialog: Boolean,
    onDismissRequest: () -> Unit,
    transition: SurfaceTransition,
    motion: SurfaceMotion,
    dismissOnBackPress: Boolean,
    dismissOnClickOutside: Boolean,
    usePlatformDefaultWidth: Boolean,
    content: @Composable () -> Unit,
) {
    if (wrapInDialog) {
        Dialog(
            onDismissRequest = onDismissRequest,
            properties =
                DialogProperties(
                    dismissOnBackPress = dismissOnBackPress,
                    dismissOnClickOutside = dismissOnClickOutside,
                    usePlatformDefaultWidth = usePlatformDefaultWidth,
                ),
        ) {
            CosmosDialogSurface(transition, motion, content)
        }
    } else {
        CosmosDialogSurface(transition, motion, content)
    }
}

@Composable
private fun CosmosDialogSurface(
    transition: SurfaceTransition,
    motion: SurfaceMotion,
    content: @Composable () -> Unit,
) {
    // This entrance replaces the platform window animation (also suppresses the host nav dialog's
    // default window animation when wrapInDialog is false).
    val window = (LocalView.current.parent as? DialogWindowProvider)?.window
    SideEffect { window?.setWindowAnimations(0) }

    // The panel does not fill the window, so the window keeps its dark layer and fades it.
    LaunchedEffect(window) {
        val attributes = window?.attributes ?: return@LaunchedEffect
        if (attributes.flags and WindowManager.LayoutParams.FLAG_DIM_BEHIND == 0) return@LaunchedEffect
        val full = attributes.dimAmount
        snapshotFlow { transition.progress.value }.collect { window.setDimAmount(full * it) }
    }

    val isLeaving = transition.isLeaving
    Box(
        modifier =
            Modifier
                .leavingSemantics(isLeaving)
                .graphicsLayer {
                    val shown = transition.progress.value
                    alpha = shown
                    if (motion == SurfaceMotion.TRAVEL) {
                        scaleX = CENTRED_START_SCALE + (1f - CENTRED_START_SCALE) * shown
                        scaleY = scaleX
                    }
                },
        propagateMinConstraints = true,
    ) {
        CompositionLocalProvider(LocalSurfaceLeaving provides isLeaving, content = content)
        if (isLeaving) {
            Box(Modifier.matchParentSize().swallowTouches())
        }
    }
}

@OptIn(ExperimentalLayoutApi::class)
@Composable
private fun AlertPanel(
    modifier: Modifier,
    confirmButton: (@Composable () -> Unit)?,
    dismissButton: (@Composable () -> Unit)?,
    icon: (@Composable () -> Unit)?,
    title: (@Composable () -> Unit)?,
    text: (@Composable ColumnScope.() -> Unit)?,
    accentColor: Color?,
) {
    val colorScheme = MaterialTheme.colorScheme
    val accent = accentColor ?: colorScheme.primary
    val haloBrush =
        remember(accent) {
            Brush.radialGradient(
                colors =
                    listOf(
                        accent.copy(alpha = 0.28f),
                        accent.copy(alpha = 0.10f),
                        Color.Transparent,
                    ),
            )
        }

    Column(
        modifier =
            modifier
                .sizeIn(minWidth = 280.dp, maxWidth = 560.dp)
                .canopyGlass(
                    shape = MaterialTheme.shapes.extraLarge,
                    surfaceAlpha = 0.96f,
                    accentColor = accent,
                )
                .padding(SimtSpacing.x24),
    ) {
        // Anchor content color explicitly: the glass panel is painted by canopyGlass,
        // so nothing here should fall back to contentColorFor(Transparent).
        CompositionLocalProvider(LocalContentColor provides colorScheme.onSurface) {
            if (icon != null) {
                Box(
                    modifier =
                        Modifier
                            .align(Alignment.CenterHorizontally)
                            .size(56.dp)
                            .background(haloBrush, CircleShape),
                    contentAlignment = Alignment.Center,
                ) {
                    CompositionLocalProvider(LocalContentColor provides accent) {
                        icon()
                    }
                }
                Spacer(modifier = Modifier.height(SimtSpacing.x12))
            }
            if (title != null) {
                Box(
                    modifier =
                        if (icon != null) {
                            Modifier.align(Alignment.CenterHorizontally)
                        } else {
                            Modifier.fillMaxWidth()
                        },
                ) {
                    ProvideTextStyle(MaterialTheme.typography.titleLarge) {
                        title()
                    }
                }
                Spacer(modifier = Modifier.height(SimtSpacing.x12))
            }
            if (text != null) {
                // Weighted (non-filling) so tall bodies compress instead of pushing
                // the actions off-screen — mirrors M3 AlertDialog behavior.
                Column(modifier = Modifier.weight(weight = 1f, fill = false)) {
                    CompositionLocalProvider(
                        LocalContentColor provides colorScheme.onSurfaceVariant,
                    ) {
                        ProvideTextStyle(MaterialTheme.typography.bodyMedium) {
                            text()
                        }
                    }
                }
            }

            GradientDivider(
                modifier = Modifier.padding(top = SimtSpacing.x16, bottom = SimtSpacing.x8),
                alpha = 0.35f,
            )
            FlowRow(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(SimtSpacing.x8, Alignment.End),
                verticalArrangement = Arrangement.spacedBy(SimtSpacing.x4),
                itemVerticalAlignment = Alignment.CenterVertically,
            ) {
                dismissButton?.invoke()
                confirmButton?.invoke()
            }
        }
    }
}

@Composable
private fun GlassPanel(
    modifier: Modifier,
    accent: Color?,
    onClose: (() -> Unit)?,
    content: @Composable ColumnScope.() -> Unit,
) {
    val resolvedAccent = accent ?: MaterialTheme.colorScheme.primary
    Box(
        modifier =
            modifier
                .sizeIn(minWidth = 300.dp, maxWidth = 420.dp)
                .canopyGlass(
                    shape = MaterialTheme.shapes.extraLarge,
                    surfaceAlpha = 0.97f,
                    accentColor = resolvedAccent,
                ),
        contentAlignment = Alignment.Center,
    ) {
        Column(
            // Fill the panel width so children actually center across the full dialog
            // (without this the wrapped column hugs the start when content is narrow).
            modifier =
                Modifier
                    .fillMaxWidth()
                    .padding(horizontal = SimtSpacing.x24, vertical = SimtSpacing.x24),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            CompositionLocalProvider(LocalContentColor provides MaterialTheme.colorScheme.onSurface) {
                content()
            }
        }
        if (onClose != null) {
            SimtIconButton(
                label = stringResource(Res.string.simt_ui_cancel),
                onClick = onClose,
                modifier = Modifier.align(Alignment.TopEnd).size(48.dp),
            ) {
                Box(
                    modifier =
                        Modifier
                            .size(32.dp)
                            .background(
                                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                                shape = CircleShape,
                            ),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Close,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(18.dp),
                    )
                }
            }
        }
    }
}
