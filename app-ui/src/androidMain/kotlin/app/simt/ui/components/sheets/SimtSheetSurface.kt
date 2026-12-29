package app.simt.ui.components.sheets

import androidx.compose.foundation.gestures.Orientation
import androidx.compose.foundation.gestures.detectTapGestures
import androidx.compose.foundation.gestures.draggable
import androidx.compose.foundation.gestures.rememberDraggableState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.WindowInsetsSides
import androidx.compose.foundation.layout.asPaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.only
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.safeDrawing
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.input.nestedscroll.nestedScroll
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalConfiguration
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.TopOverlayHeader
import app.simt.ui.components.TopOverlayNavigation
import app.simt.ui.components.TopOverlayToolToggle
import app.simt.ui.components.backgrounds.GradientBackground
import app.simt.ui.components.buttons.DialogActionButtons
import app.simt.ui.components.canopyGlass
import app.simt.ui.components.dialogs.ModalDefaults
import app.simt.ui.components.leavingSemantics
import app.simt.ui.components.loader.BlockingLoaderHandle
import app.simt.ui.components.loader.LocalBlockingLoaderState
import app.simt.ui.components.loader.showHandle
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.components.rememberSurfaceTransition
import app.simt.ui.components.swallowTouches
import app.simt.ui.components.takeOverWindowDim
import app.simt.ui.effects.LocalSurfaceLeaving
import app.simt.ui.effects.ScrollEdgeEffect
import app.simt.ui.effects.steadyVerticalScroll
import app.simt.ui.theme.SimtSpacing

private const val SCRIM_ALPHA = 0.32f

/** Which screen edge a [SimtSheetSurface] anchors to and slides in from. */
public enum class SheetEdge {
    Bottom,
    Top,
}

/**
 * Canonical edge-sheet surface (Layer 1). Renders a glass sheet anchored to the top or bottom
 * edge with a [TopOverlayHeader], a body, and an optional action row — the single source of truth
 * for both bottom and top sheets. With [isScrollable] the body scrolls and the sheet takes 90 % of
 * the window; without it the sheet is as tall as what it holds, up to that limit.
 *
 * The sheet rises from [edge] with its dark layer, as `sheetRise` says for its tier, and leaves the
 * same way backwards before [onDismissRequest] is called once. [LocalSurfaceLeaving] is `true` for
 * the content meanwhile. The close button of the header is an arrow that points to [edge].
 *
 * It can be pulled back to its edge by its header, and by its content once that cannot scroll
 * further that way. Letting go past a third of its height, or with a clear fling, closes it. It
 * cannot be closed while [isBlocking]. [confirmDismiss] is asked before every way of closing but
 * Save: `false` keeps the sheet, for example to ask the person first.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
public fun SimtSheetSurface(
    title: String,
    onDismissRequest: () -> Unit,
    modifier: Modifier = Modifier,
    edge: SheetEdge = SheetEdge.Bottom,
    subtitle: String? = null,
    headerIcon: (@Composable () -> Unit)? = null,
    headerTools: List<TopOverlayToolToggle> = emptyList(),
    onSave: (() -> Unit)? = null,
    onCancel: (() -> Unit)? = null,
    onClose: (() -> Unit)? = null,
    isSaveEnabled: Boolean = true,
    saveLabel: String? = null,
    cancelLabel: String? = null,
    /**
     * When true, a full-screen blocking overlay is shown above the dialog content.
     * This is used for operations that must not be interrupted (e.g. GPS reset).
     */
    isBlocking: Boolean = false,
    /** Optional message displayed in the blocking overlay. */
    blockingMessage: String? = null,
    customActions: (@Composable RowScope.() -> Unit)? = null,
    isScrollable: Boolean = true,
    headerToolsModifier: Modifier = Modifier,
    overlayContent: (@Composable () -> Unit)? = null,
    confirmDismiss: () -> Boolean = { true },
    content: @Composable ColumnScope.() -> Unit,
) {
    val configuration = LocalConfiguration.current
    val motion = rememberSurfaceMotion()
    val transition = rememberSurfaceTransition(motion, returnsIfKept = false)
    val currentOnDismissRequest by rememberUpdatedState(onDismissRequest)
    val contentScrollState = rememberScrollState()

    val blockingLoaderController = LocalBlockingLoaderState.current
    var blockingHandle: BlockingLoaderHandle? by remember { mutableStateOf(null) }

    LaunchedEffect(isBlocking) {
        if (blockingLoaderController == null) return@LaunchedEffect

        if (isBlocking && blockingHandle == null) {
            blockingHandle = blockingLoaderController.showHandle(blockingMessage)
        } else if (!isBlocking && blockingHandle != null) {
            blockingHandle?.close()
            blockingHandle = null
        }
    }

    LaunchedEffect(blockingMessage) {
        blockingHandle?.update(blockingMessage)
    }

    DisposableEffect(Unit) {
        onDispose {
            blockingHandle?.close()
            blockingHandle = null
        }
    }

    fun close() {
        // Prevent accidental dismissal (tap outside / close) while a blocking
        // operation is running.
        if (isBlocking) return
        transition.close { currentOnDismissRequest() }
    }

    fun mayClose(): Boolean = !isBlocking && !transition.isLeaving && confirmDismiss()

    fun requestDismiss() {
        if (mayClose()) close()
    }

    val pull =
        rememberSheetPull(
            edge = edge,
            motion = motion,
            enabled = !isBlocking && !transition.isLeaving,
            onPulledAway = { exit ->
                val closes = mayClose()
                if (closes) transition.close(exit = exit) { currentOnDismissRequest() }
                closes
            },
        )

    val currentTap by rememberUpdatedState<() -> Unit>({ requestDismiss() })

    if (transition.isGone) return

    // Per-edge geometry: anchor alignment, slide offset sign, safe-inset side, and corner rounding.
    val alignment = if (edge == SheetEdge.Bottom) Alignment.BottomCenter else Alignment.TopCenter
    val insetSide = if (edge == SheetEdge.Bottom) WindowInsetsSides.Bottom else WindowInsetsSides.Top
    val farSide = if (edge == SheetEdge.Bottom) WindowInsetsSides.Top else WindowInsetsSides.Bottom
    val sheetShape =
        if (edge == SheetEdge.Bottom) {
            RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp, bottomStart = 0.dp, bottomEnd = 0.dp)
        } else {
            RoundedCornerShape(topStart = 0.dp, topEnd = 0.dp, bottomStart = 28.dp, bottomEnd = 28.dp)
        }

    Dialog(
        onDismissRequest = { requestDismiss() },
        properties = ModalDefaults.FullScreenDialogProperties,
    ) {
        val dim = takeOverWindowDim()
        val scrimAlpha = 1f - (1f - dim) * (1f - SCRIM_ALPHA)
        val isLeaving = transition.isLeaving
        Box(modifier = Modifier.fillMaxSize()) {
            // Scrim
            Box(
                modifier =
                    Modifier
                        .fillMaxSize()
                        .drawBehind {
                            drawRect(Color.Black, alpha = scrimAlpha * transition.progress.value * (1f - pull.fraction))
                        }
                        .pointerInput(Unit) {
                            detectTapGestures(onTap = { currentTap() })
                        },
            )

            // The drag is read by a box that stays where it is and only what is inside moves: a
            // node that moved under the finger would follow it at half the speed.
            Box(
                modifier =
                    Modifier
                        .align(alignment)
                        // The keyboard pushes a tall sheet to the far edge: it stops at the bars there.
                        .windowInsetsPadding(WindowInsets.safeDrawing.only(farSide))
                        .nestedScroll(pull.nestedScroll)
                        .draggable(
                            state = rememberDraggableState { pull.dragBy(it) },
                            orientation = Orientation.Vertical,
                            enabled = pull.enabled,
                            onDragStarted = { pull.start() },
                            onDragStopped = { pull.release(it) },
                        ),
            ) {
                Box(
                    modifier =
                        Modifier
                            .leavingSemantics(isLeaving)
                            .onSizeChanged { pull.height = it.height.toFloat() }
                            .graphicsLayer {
                                val shown = transition.progress.value
                                val hidden = if (motion == SurfaceMotion.TRAVEL) (1f - shown) * size.height else 0f
                                if (motion == SurfaceMotion.FADE) alpha = shown
                                translationY = pull.direction * (pull.offset + hidden)
                            },
                ) {
                    val safeSheetPadding =
                        WindowInsets.safeDrawing
                            .only(insetSide + WindowInsetsSides.Horizontal)
                            .asPaddingValues()
                    Surface(
                        contentColor = MaterialTheme.colorScheme.onSurface,
                        modifier =
                            Modifier
                                .widthIn(max = 640.dp)
                                .fillMaxWidth()
                                .padding(safeSheetPadding)
                                .heightIn(max = configuration.screenHeightDp.dp * 0.9f)
                                .canopyGlass(shape = sheetShape, surfaceAlpha = 0.97f),
                        color = Color.Transparent,
                        shape = sheetShape,
                    ) {
                        CompositionLocalProvider(LocalSurfaceLeaving provides isLeaving) {
                            Column(modifier = Modifier.fillMaxWidth()) {
                                TopOverlayHeader(
                                    applyTopInsets = false,
                                    title = title,
                                    subtitle = subtitle,
                                    onClose = { requestDismiss() },
                                    navigation = if (edge == SheetEdge.Bottom) TopOverlayNavigation.CloseDown else TopOverlayNavigation.CloseUp,
                                    icon = headerIcon,
                                    tools = headerTools,
                                    toolsModifier = headerToolsModifier,
                                    outerPadding = PaddingValues(SimtSpacing.x16),
                                    maxWidth = Dp.Unspecified,
                                )

                                HorizontalDivider(
                                    color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.3f),
                                )

                                // Content area (scrollable)
                                Box(
                                    modifier =
                                        Modifier
                                            .fillMaxWidth()
                                            // When scrollable, the content must be height-constrained for
                                            // verticalScroll() to engage. For non-scrollable sheets we keep
                                            // the previous "wrap content" behavior.
                                            .weight(1f, fill = isScrollable),
                                ) {
                                    // Covers the content box without deciding its height.
                                    GradientBackground(
                                        modifier = Modifier.matchParentSize(),
                                    )

                                    if (isScrollable) {
                                        ScrollEdgeEffect(
                                            state = contentScrollState,
                                            orientation = Orientation.Vertical,
                                            modifier = Modifier.fillMaxSize(),
                                        ) {
                                            Column(
                                                modifier =
                                                    modifier
                                                        .fillMaxWidth()
                                                        .steadyVerticalScroll(contentScrollState)
                                                        .padding(horizontal = SimtSpacing.x16)
                                                        .padding(top = SimtSpacing.x16, bottom = SimtSpacing.x8),
                                            ) {
                                                content()
                                            }
                                        }
                                    } else {
                                        Column(
                                            modifier =
                                                modifier
                                                    .fillMaxWidth()
                                                    .padding(horizontal = SimtSpacing.x16)
                                                    .padding(top = SimtSpacing.x16, bottom = SimtSpacing.x8),
                                        ) {
                                            content()
                                        }
                                    }
                                }

                                // Divider and Actions
                                if (onSave != null || onClose != null || customActions != null) {
                                    HorizontalDivider(
                                        color = MaterialTheme.colorScheme.outlineVariant.copy(alpha = 0.5f),
                                    )

                                    DialogActionButtons(
                                        onCancel = onCancel?.let { { requestDismiss() } },
                                        onSave =
                                            onSave?.let {
                                                {
                                                    it()
                                                    close()
                                                }
                                            },
                                        onClose =
                                            onClose?.let {
                                                {
                                                    if (mayClose()) {
                                                        it()
                                                        close()
                                                    }
                                                }
                                            },
                                        isSaveEnabled = isSaveEnabled,
                                        cancelLabel = cancelLabel,
                                        saveLabel = saveLabel,
                                        modifier =
                                            Modifier
                                                .fillMaxWidth()
                                                .padding(SimtSpacing.x16),
                                        customActions = customActions,
                                    )
                                }
                            }
                        }
                    }
                    if (isLeaving) {
                        Box(Modifier.matchParentSize().swallowTouches())
                    }
                }
            }

            overlayContent?.invoke()
        }
    }
}
