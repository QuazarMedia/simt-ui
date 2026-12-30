package app.simt.ui.components.dialogs

import androidx.activity.compose.BackHandler
import androidx.activity.compose.LocalOnBackPressedDispatcherOwner
import androidx.compose.foundation.background
import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.systemBarsPadding
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.min
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.buttons.SimtIconButton
import app.simt.ui.components.canopyGlass
import app.simt.ui.components.leavingSemantics
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.components.rememberSurfaceTransition
import app.simt.ui.components.swallowTouches
import app.simt.ui.components.takeOverWindowDim
import app.simt.ui.effects.LocalSurfaceLeaving
import app.simt.ui.effects.ScrollEdgeEffect
import app.simt.ui.effects.steadyVerticalScroll
import app.simt.ui.icons.SimtIcons
import app.simt.ui.internal.platform.currentViewParent
import app.simt.ui.internal.platform.suppressDialogWindowAnimations
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_close
import app.simt.ui.theme.SimtSpacing
import org.jetbrains.compose.resources.stringResource

/**
 * Default properties for centered, edge-to-edge dialogs in SIMT.
 */
public object ModalDefaults {
    public val FullScreenDialogProperties: DialogProperties =
        DialogProperties(
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
        )

    public fun fullScreenDialogProperties(
        dismissOnBackPress: Boolean = true,
        dismissOnClickOutside: Boolean = true,
    ): DialogProperties =
        DialogProperties(
            dismissOnBackPress = dismissOnBackPress,
            dismissOnClickOutside = dismissOnClickOutside,
            usePlatformDefaultWidth = false,
            decorFitsSystemWindows = false,
        )
}

/** How small a centred dialog starts before it grows into place. */
internal const val CENTRED_START_SCALE = 0.92f

/**
 * A reusable dialog component that displays content in a scrollable card. The dialog sizes to
 * content height but won't exceed screen height.
 *
 * It arrives as `sheetRise` says for its tier, and leaves the same way backwards in 150 ms: Back,
 * a tap outside and the close button all play the exit and then call [onDismissRequest] once.
 * [LocalSurfaceLeaving] is `true` for the content meanwhile. A caller that removes the dialog
 * itself gets no exit, and one that keeps it after [onDismissRequest] sees it come back.
 *
 * @param onDismissRequest Callback when dialog should be dismissed
 * @param modifier Modifier for the dialog
 * @param dismissOnBackPress Whether to dismiss on back press (default: true)
 * @param dismissOnClickOutside Whether to dismiss when clicking outside (default: true)
 * @param wrapInDialog Whether to wrap in a platform Dialog window
 * @param overlay Optional content on top of the dialog, such as toasts or a guide. It lies over the
 *   whole window with its bars; content that must stay clear of them brings its own insets
 * @param header Optional header content
 * @param confirmDismiss Asked before every way of closing. `false` keeps the dialog, for example
 *   to ask the person first
 * @param content Main content
 */
@Composable
public fun ContentDialog(
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier.Companion,
    dismissOnBackPress: Boolean = true,
    dismissOnClickOutside: Boolean = true,
    wrapInDialog: Boolean = true,
    overlay: (@Composable () -> Unit)? = null,
    header: (@Composable () -> Unit)? = null,
    confirmDismiss: () -> Boolean = { true },
    content: @Composable ColumnScope.() -> Unit,
) {
    val motion = rememberSurfaceMotion()
    val transition = rememberSurfaceTransition(motion, returnsIfKept = true)
    val currentOnDismissRequest by rememberUpdatedState(onDismissRequest)

    fun requestDismiss() {
        if (!transition.isLeaving && confirmDismiss()) {
            transition.close { currentOnDismissRequest() }
        }
    }
    // For the gesture detector of the scrim, which outlives a recomposition.
    val currentRequestDismiss by rememberUpdatedState(::requestDismiss)

    @Composable
    fun DialogContentInternal() {
        val configuration = androidx.compose.ui.platform.LocalConfiguration.current
        val screenWidthDp = configuration.screenWidthDp.dp
        val screenHeightDp = configuration.screenHeightDp.dp

        // Max width = min(width, height) for better UI on wide screens (e.g. tablets landscape)
        val maxContentWidth = min(screenWidthDp, screenHeightDp) - 32.dp

        // Calculate safe height
        val safeDrawingPadding = WindowInsets.Companion.safeDrawing.asPaddingValues()
        val topInset = safeDrawingPadding.calculateTopPadding()
        val bottomInset = safeDrawingPadding.calculateBottomPadding()
        val maxCardHeight = screenHeightDp - topInset - bottomInset - 32.dp

        // Disable platform animations if we are in a Dialog window
        val viewParent = currentViewParent()
        SideEffect { suppressDialogWindowAnimations(viewParent) }
        val dim = takeOverWindowDim()
        val isLeaving = transition.isLeaving

        // A dialog hosted by the caller, such as a navigation destination, would be popped by
        // Back before it could leave.
        if (!wrapInDialog && dismissOnBackPress && LocalOnBackPressedDispatcherOwner.current != null) {
            BackHandler { requestDismiss() }
        }

        Box(
            modifier =
                modifier
                    .fillMaxSize()
                    .drawBehind { drawRect(Color.Black, alpha = dim * transition.progress.value) },
            contentAlignment = Alignment.Center,
        ) {
            Box(
                modifier =
                    Modifier
                        .fillMaxSize()
                        .systemBarsPadding()
                        // A gesture and not a click: a screen reader closes with Back or Close, and
                        // would otherwise find a control without a name behind the card.
                        .pointerInput(dismissOnClickOutside, isLeaving) {
                            if (dismissOnClickOutside && !isLeaving) detectTapGestures { currentRequestDismiss() }
                        },
                contentAlignment = Alignment.Center,
            ) {
                CompositionLocalProvider(LocalSurfaceLeaving provides isLeaving) {
                    Card(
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
                                }
                                .widthIn(max = maxContentWidth)
                                .fillMaxWidth()
                                .heightIn(max = maxCardHeight)
                                .padding(SimtSpacing.x8)
                                .canopyGlass(shape = MaterialTheme.shapes.large, surfaceAlpha = 0.96f)
                                // Keeps a tap on the card from the scrim. Not clickable, which would
                                // make a screen reader take all the text in the card for one control.
                                .pointerInput(Unit) { detectTapGestures { } },
                        shape = MaterialTheme.shapes.large,
                        // canopyGlass paints the surface itself; the Card just needs the
                        // matching content color so text doesn't fall back to black.
                        colors =
                            CardDefaults.cardColors(
                                containerColor = Color.Transparent,
                                contentColor = MaterialTheme.colorScheme.onSurface,
                            ),
                        elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                    ) {
                        Box(
                            modifier = Modifier.clip(MaterialTheme.shapes.large),
                        ) {
                            Column(
                                modifier = Modifier.fillMaxWidth(),
                            ) {
                                header?.invoke()
                                val contentScrollState = rememberScrollState()
                                ScrollEdgeEffect(
                                    state = contentScrollState,
                                    orientation = Orientation.Vertical,
                                    modifier = Modifier.fillMaxWidth(),
                                ) {
                                    Column(
                                        modifier =
                                            Modifier
                                                .fillMaxWidth()
                                                .padding(start = SimtSpacing.x12, end = SimtSpacing.x12, top = 0.dp, bottom = 0.dp)
                                                .steadyVerticalScroll(contentScrollState),
                                    ) {
                                        content()
                                    }
                                }
                            }

                            // Close button: 48 dp to touch around a circle of 32 dp.
                            SimtIconButton(
                                label = stringResource(Res.string.simt_ui_close),
                                onClick = { requestDismiss() },
                                modifier = Modifier.align(Alignment.TopEnd).size(48.dp),
                                enabled = !isLeaving,
                            ) {
                                Box(
                                    modifier =
                                        Modifier
                                            .size(32.dp)
                                            .background(
                                                color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.5f),
                                                shape = RoundedCornerShape(50.dp),
                                            ),
                                    contentAlignment = Alignment.Center,
                                ) {
                                    SimtIcon(
                                        icon = SimtIcons.Close,
                                        contentDescription = null,
                                        size = 20.dp,
                                        tint = MaterialTheme.colorScheme.onSurface,
                                    )
                                }
                            }
                        }
                    }
                }
            }

            overlay?.invoke()

            if (isLeaving) {
                Box(Modifier.matchParentSize().swallowTouches())
            }
        }
    }

    if (wrapInDialog) {
        Dialog(
            onDismissRequest = { requestDismiss() },
            properties =
                ModalDefaults.fullScreenDialogProperties(
                    dismissOnBackPress = dismissOnBackPress,
                    dismissOnClickOutside = dismissOnClickOutside,
                ),
            content = { DialogContentInternal() },
        )
    } else {
        DialogContentInternal()
    }
}
