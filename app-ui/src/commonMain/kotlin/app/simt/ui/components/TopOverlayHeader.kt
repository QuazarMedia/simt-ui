package app.simt.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxWithConstraints
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.IconButton
import androidx.compose.material3.IconButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuDefaults
import androidx.compose.material3.PlainTooltip
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TooltipAnchorPosition
import androidx.compose.material3.TooltipBox
import androidx.compose.material3.TooltipDefaults
import androidx.compose.material3.rememberTooltipState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.Immutable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.IntrinsicMeasurable
import androidx.compose.ui.layout.IntrinsicMeasureScope
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.layout.Measurable
import androidx.compose.ui.layout.MeasureResult
import androidx.compose.ui.layout.MeasureScope
import androidx.compose.ui.layout.MultiContentMeasurePolicy
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.components.buttons.SimtIconButton
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.icons.SimtIcons
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_back
import app.simt.ui.resources.simt_ui_close
import app.simt.ui.resources.simt_ui_more_tools
import app.simt.ui.theme.SimtSpacing
import app.simt.ui.utils.fullScreenTopInsets
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource
import kotlin.math.max
import kotlin.math.min
import kotlin.time.Duration.Companion.milliseconds

/**
 * A tool of a [TopOverlayHeader]. A screen reader says whether it [isOn], so [contentDescription]
 * names the tool and stays the same in both states: "Markers", not "Hide markers". It is also the
 * label of the tool in the menu of the header.
 *
 * A tool that does something and has no state, such as "Share", is an [isAction]: a screen reader
 * says no state for it. [TopOverlayToolAction] makes one.
 */
@Immutable
public data class TopOverlayToolToggle(
    val isOn: Boolean,
    val iconOn: ImageVector,
    val iconOff: ImageVector? = null,
    val onClick: (isOn: Boolean) -> Unit,
    val contentDescription: String? = null,
    val iconTint: Color? = null,
    val disabled: Boolean = false,
    val isAction: Boolean = false,
)

/** A tool of a [TopOverlayHeader] that is an action and no switch; [contentDescription] names it. */
public fun TopOverlayToolAction(
    icon: ImageVector,
    contentDescription: String?,
    onClick: () -> Unit,
    iconTint: Color? = null,
    disabled: Boolean = false,
): TopOverlayToolToggle =
    TopOverlayToolToggle(
        isOn = false,
        iconOn = icon,
        onClick = { onClick() },
        contentDescription = contentDescription,
        iconTint = iconTint,
        disabled = disabled,
        isAction = true,
    )

/** What the first button of a [TopOverlayHeader] says: leave this screen or surface, or go one step back in it. */
public enum class TopOverlayNavigation {
    /** Leave this screen: an X. */
    Close,

    /** Go one step back: an arrow to the start, mirrored in a right-to-left layout. */
    Back,

    /** Close a surface that leaves downward: an arrow down. */
    CloseDown,

    /** Close a surface that leaves upward: an arrow up. */
    CloseUp,
    ;

    internal val icon: ImageVector
        get() =
            when (this) {
                Close -> SimtIcons.Close
                Back -> SimtIcons.ArrowLeft
                CloseDown -> SimtIcons.ArrowDown
                CloseUp -> SimtIcons.ArrowUp
            }
}

/** Every color of a [TopOverlayHeader], so that a screen with a palette of its own can lend it. */
@Immutable
public data class TopOverlayHeaderColors(
    /** The bar and the card under it. Over a picture it needs at least 88% opacity (C10). */
    val container: Color,
    /** Text and icons. */
    val content: Color,
    val border: Color,
    /** Behind a tool that is off, or that is an action. */
    val tool: Color,
    /** Behind a tool that is on. It must differ from [tool] by more than its hue. */
    val selectedTool: Color,
    val selectedToolContent: Color,
)

public object TopOverlayHeaderDefaults {
    /** Between the bar and the edges of its screen. The same everywhere, so the header owns it. */
    public val OuterPadding: PaddingValues = PaddingValues(horizontal = SimtSpacing.x16, vertical = SimtSpacing.x8)

    /** On a wide screen the bar stops here and stays in the middle. */
    public val MaxWidth: Dp = 480.dp

    /** The colors of the theme, or those that follow from [container] and [content]. */
    @Composable
    public fun colors(
        container: Color = MaterialTheme.colorScheme.surface.copy(alpha = CONTAINER_ALPHA),
        content: Color = MaterialTheme.colorScheme.onSurface,
        border: Color = content.copy(alpha = 0.16f),
        tool: Color = content.copy(alpha = 0.10f),
        selectedTool: Color = MaterialTheme.colorScheme.primary,
        selectedToolContent: Color = MaterialTheme.colorScheme.onPrimary,
    ): TopOverlayHeaderColors = TopOverlayHeaderColors(container, content, border, tool, selectedTool, selectedToolContent)

    /** One light color on a dark bar, for a screen that is dark in every theme, such as a camera's. */
    @Composable
    public fun darkColors(content: Color = Color.White): TopOverlayHeaderColors =
        colors(
            container = Color.Black.copy(alpha = CONTAINER_ALPHA),
            content = content,
            selectedTool = content,
            selectedToolContent = Color.Black,
        )
}

/**
 * The top bar of every screen: close or back at the start, [icon], [title] and [subtitle] right
 * after it, [tools] at the end, and [contentCard] hanging under it.
 *
 * The title starts beside the first button, whatever follows it, and the bar keeps its height
 * whatever it holds: one line of title over one of subtitle, or two lines of title alone. Where
 * little room is left, [icon] goes first: it is left out where it does not fit beside the whole
 * title on one line and would leave the title less than 144 dp.
 *
 * The bar holds as many buttons at its end as its width allows, four at most: up to four [tools]
 * where there are no more, otherwise up to three and a menu that lists the others. It measures
 * itself and the title, so it follows any screen, sheet, window and font size. A third and a fourth
 * button show only beside the whole title; where little room is left, the menu alone holds every
 * tool. A single tool is always on the bar. Put the most used tools first. With two tools or more,
 * [icon] is asked for its intrinsic width, so it cannot be a `SubcomposeLayout` or a
 * `BoxWithConstraints`.
 *
 * With [onTitleAreaClick], the title with its icon and subtitle is one button that [titleClickLabel]
 * describes; [titleTrailingIcon] shows what a tap does, such as an arrow for a list that opens.
 *
 * The space around the bar is its own, [outerPadding]: do not add any through [modifier].
 */
@Composable
public fun TopOverlayHeader(
    title: String,
    onClose: () -> Unit,
    modifier: Modifier = Modifier,
    applyTopInsets: Boolean = true,
    subtitle: String? = null,
    icon: (@Composable () -> Unit)? = null,
    tools: List<TopOverlayToolToggle> = emptyList(),
    toolsModifier: Modifier = Modifier,
    colors: TopOverlayHeaderColors = TopOverlayHeaderDefaults.colors(),
    navigation: TopOverlayNavigation = TopOverlayNavigation.Close,
    closeContentDescription: String = stringResource(if (navigation == TopOverlayNavigation.Back) Res.string.simt_ui_back else Res.string.simt_ui_close),
    contentCard: (@Composable () -> Unit)? = null,
    onTitleAreaClick: (() -> Unit)? = null,
    titleClickLabel: String? = null,
    titleTrailingIcon: ImageVector? = null,
    titleModifier: Modifier = Modifier,
    outerPadding: PaddingValues = TopOverlayHeaderDefaults.OuterPadding,
    maxWidth: Dp = TopOverlayHeaderDefaults.MaxWidth,
) {
    Column(
        modifier =
            modifier
                .fillMaxWidth()
                .then(if (applyTopInsets) Modifier.fullScreenTopInsets() else Modifier)
                .padding(outerPadding),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Surface(
            modifier = Modifier.widthIn(max = maxWidth).fillMaxWidth(),
            color = colors.container,
            contentColor = colors.content,
            shape = MaterialTheme.shapes.large,
            border = BorderStroke(1.dp, colors.border),
        ) {
            HeaderBar(
                navigation = {
                    SimtIconButton(
                        icon = navigation.icon,
                        label = closeContentDescription,
                        onClick = onClose,
                        modifier = Modifier.size(TargetSize),
                        tint = colors.content,
                        iconSize = GlyphSize,
                    )
                },
                title = {
                    HeaderTitle(
                        title = title,
                        subtitle = subtitle,
                        icon = icon,
                        colors = colors,
                        onClick = onTitleAreaClick,
                        clickLabel = titleClickLabel,
                        trailingIcon = titleTrailingIcon,
                        modifier = titleModifier,
                    )
                },
                toolCount = tools.size,
                tools = { onBar ->
                    Row(toolsModifier, verticalAlignment = Alignment.CenterVertically) {
                        tools.take(onBar).forEach { HeaderTool(it, colors) }
                        if (onBar < tools.size) HeaderToolMenu(tools.drop(onBar), colors)
                    }
                },
            )
        }
        TopOverlayHeaderContentCard(contentCard = contentCard, maxWidth = maxWidth, colors = colors)
    }
}

/**
 * The number of tools that stay on the bar, all widths in pixels. Where it is below [toolCount], the
 * menu button follows them and lists the rest.
 *
 * [titleWidth] is the width of the title on one line. [shownBefore] is the last answer for the same
 * [toolCount], or null: one tool more than that needs some room to spare, so that a title that
 * changes by a little does not make a button come and go.
 */
internal fun Density.toolsOnBar(
    barWidth: Int,
    closeWidth: Int,
    toolWidth: Int,
    titleWidth: Int,
    toolCount: Int,
    shownBefore: Int?,
): Int {
    if (toolCount <= 1) return toolCount
    for (buttons in min(toolCount, MAX_BUTTONS) downTo 2) {
        // Where not every tool is shown, one of the buttons is the menu's.
        val tools = if (buttons == toolCount) toolCount else buttons - 1
        val title = if (buttons >= ROOMY_BUTTONS) titleWidth else min(titleWidth, (MinTitleRoom * fontScale).roundToPx())
        val spare = if (shownBefore != null && tools > shownBefore) StabilityRoom.roundToPx() else 0
        if (titleRoom(barWidth, closeWidth, buttons * toolWidth, buttons) >= title + spare) return tools
    }
    return 0
}

private fun buttonsOnBar(
    toolsOnBar: Int,
    toolCount: Int,
): Int = if (toolsOnBar < toolCount) toolsOnBar + 1 else toolsOnBar

/**
 * The widest the title may be, between the first button and [buttons] that are [buttonsWidth] wide.
 * It may be below zero.
 */
private fun Density.titleRoom(
    barWidth: Int,
    closeWidth: Int,
    buttonsWidth: Int,
    buttons: Int,
): Int = barWidth - closeWidth - LeadingGap.roundToPx() - buttonsRoom(buttonsWidth, buttons)

/** What the buttons at the end take from the title: their own width and the gap before them. */
private fun Density.buttonsRoom(
    buttonsWidth: Int,
    buttons: Int,
): Int = if (buttons == 0) 0 else buttonsWidth + (if (buttons >= ROOMY_BUTTONS) RoomyTitleGap else TitleGap).roundToPx()

/**
 * The bar: [navigation], [title] and as many of [toolCount] tools as [toolsOnBar] finds room for.
 * [tools] is composed during layout, so no frame shows another number of them.
 */
@Composable
private fun HeaderBar(
    navigation: @Composable () -> Unit,
    title: @Composable () -> Unit,
    toolCount: Int,
    tools: @Composable (onBar: Int) -> Unit,
) {
    val policy = remember(toolCount) { HeaderBarPolicy(toolCount) }
    val toolsHost = @Composable {
        // The bar offers the width of the tools that stay on it as the least width of their group.
        BoxWithConstraints {
            val toolWidth = with(LocalDensity.current) { TargetSize.roundToPx() }
            tools(constraints.minWidth / toolWidth)
        }
    }
    Layout(
        contents = listOf(navigation, title, toolsHost),
        modifier = Modifier.fillMaxWidth().padding(SimtSpacing.x4),
        measurePolicy = policy,
    )
}

/**
 * The title starts after the first button and may be as wide as the tools at the end leave it.
 *
 * The intrinsic sizes never ask the group of tools, which is composed during layout and has none.
 */
private class HeaderBarPolicy(
    private val toolCount: Int,
) : MultiContentMeasurePolicy {
    private var shownBefore: Int? = null

    override fun MeasureScope.measure(
        measurables: List<List<Measurable>>,
        constraints: Constraints,
    ): MeasureResult {
        val (navigationParts, titleParts, toolParts) = measurables
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val width = constraints.maxWidth
        val start = navigationParts.first().measure(loose)
        val onBar = onBar(width, start.width, titleParts.first())
        if (width > 0) shownBefore = onBar

        val toolsWidth = onBar * TargetSize.roundToPx()
        val room = (width - start.width).coerceAtLeast(0)
        val end = toolParts.first().measure(loose.copy(minWidth = toolsWidth, maxWidth = max(room, toolsWidth)))
        val titleRoom = titleRoom(width, start.width, end.width, buttonsOnBar(onBar, toolCount))
        val title = titleParts.first().measure(loose.copy(maxWidth = titleRoom.coerceAtLeast(0)))
        val height = maxOf(start.height, title.height, end.height)
        return layout(width, height) {
            start.placeRelative(0, (height - start.height) / 2)
            title.placeRelative(start.width + LeadingGap.roundToPx(), (height - title.height) / 2)
            end.placeRelative(width - end.width, (height - end.height) / 2)
        }
    }

    override fun IntrinsicMeasureScope.minIntrinsicWidth(
        measurables: List<List<IntrinsicMeasurable>>,
        height: Int,
    ): Int = measurables[0].first().minIntrinsicWidth(height) + min(toolCount, 1) * TargetSize.roundToPx()

    override fun IntrinsicMeasureScope.maxIntrinsicWidth(
        measurables: List<List<IntrinsicMeasurable>>,
        height: Int,
    ): Int {
        val buttons = min(toolCount, MAX_BUTTONS)
        return measurables[0].first().maxIntrinsicWidth(height) + LeadingGap.roundToPx() + measurables[1].first().maxIntrinsicWidth(height) +
            buttonsRoom(buttons * TargetSize.roundToPx(), buttons)
    }

    override fun IntrinsicMeasureScope.minIntrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int = intrinsicHeight(measurables, width)

    override fun IntrinsicMeasureScope.maxIntrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int = intrinsicHeight(measurables, width)

    /** A tool is as high as the first button, so that button and the title give the height. */
    private fun IntrinsicMeasureScope.intrinsicHeight(
        measurables: List<List<IntrinsicMeasurable>>,
        width: Int,
    ): Int {
        val start = measurables[0].first()
        val title = measurables[1].first()
        val startWidth = start.maxIntrinsicWidth(Constraints.Infinity)
        val titleRoom =
            if (width == Constraints.Infinity) {
                width
            } else {
                val buttons = buttonsOnBar(onBar(width, startWidth, title), toolCount)
                titleRoom(width, startWidth, buttons * TargetSize.roundToPx(), buttons).coerceAtLeast(0)
            }
        return max(start.maxIntrinsicHeight(startWidth), title.maxIntrinsicHeight(titleRoom))
    }

    private fun Density.onBar(
        width: Int,
        closeWidth: Int,
        title: IntrinsicMeasurable,
    ): Int =
        toolsOnBar(
            barWidth = width,
            closeWidth = closeWidth,
            toolWidth = TargetSize.roundToPx(),
            // Asked only where it decides something.
            titleWidth = if (toolCount > 1) title.maxIntrinsicWidth(Constraints.Infinity) else 0,
            toolCount = toolCount,
            shownBefore = shownBefore,
        )
}

@Composable
private fun HeaderTitle(
    title: String,
    subtitle: String?,
    icon: (@Composable () -> Unit)?,
    colors: TopOverlayHeaderColors,
    onClick: (() -> Unit)?,
    clickLabel: String?,
    trailingIcon: ImageVector?,
    modifier: Modifier,
) {
    val hasSubtitle = !subtitle.isNullOrBlank()
    val tap =
        if (onClick == null) {
            Modifier
        } else {
            Modifier
                .widthIn(min = TargetSize)
                .clip(MaterialTheme.shapes.small)
                .clickable(onClickLabel = clickLabel, role = Role.Button, onClick = onClick)
        }
    TitleRow(
        modifier = modifier.heightIn(min = TargetSize).then(tap).padding(horizontal = SimtSpacing.x4),
        icon = icon,
        text = {
            Column {
                Text(
                    text = title,
                    modifier = Modifier.semantics { heading() },
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.content,
                    maxLines = if (hasSubtitle) 1 else 2,
                    overflow = TextOverflow.Ellipsis,
                )
                if (hasSubtitle) {
                    Text(
                        text = subtitle.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.content.copy(alpha = 0.7f),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        },
        // Without words: the button already says what a tap does.
        trailing =
            trailingIcon?.let {
                {
                    SimtIcon(
                        icon = it,
                        contentDescription = null,
                        size = GlyphSize,
                        tint = colors.content,
                    )
                }
            },
    )
}

/** [icon] is left out where the text would keep less than [IconRoom] and does not fit beside it on one line. */
@Composable
private fun TitleRow(
    icon: (@Composable () -> Unit)?,
    text: @Composable () -> Unit,
    trailing: (@Composable () -> Unit)?,
    modifier: Modifier = Modifier,
) {
    Layout(
        contents = listOf({ if (icon != null) Box { icon() } }, text, { if (trailing != null) trailing() }),
        modifier = modifier,
    ) { (iconParts, textParts, trailingParts), constraints ->
        val loose = Constraints(maxWidth = constraints.maxWidth, maxHeight = constraints.maxHeight)
        val gap = SimtSpacing.x8.roundToPx()
        val last = trailingParts.firstOrNull()?.measure(loose)
        // Unbounded while the bar asks for the width of the whole title on one line.
        val room = if (constraints.hasBoundedWidth) constraints.maxWidth - (last?.width ?: 0) else Constraints.Infinity
        // The text is asked for its width on one line only where that decides whether the icon stays.
        val first =
            iconParts.firstOrNull()?.measure(loose)?.takeIf {
                room >= IconRoom.roundToPx() || it.width + gap + textParts.first().maxIntrinsicWidth(Constraints.Infinity) <= room
            }
        val before = if (first == null) 0 else first.width + gap
        val wordsWidth = if (constraints.hasBoundedWidth) (room - before).coerceAtLeast(0) else room
        val words = textParts.first().measure(loose.copy(maxWidth = wordsWidth))
        val height = maxOf(constraints.minHeight, words.height, first?.height ?: 0)
        val width = maxOf(constraints.minWidth, before + words.width + (last?.width ?: 0))
        layout(width, height) {
            first?.placeRelative(0, (height - first.height) / 2)
            words.placeRelative(before, (height - words.height) / 2)
            last?.placeRelative(before + words.width, (height - last.height) / 2)
        }
    }
}

/** A disc on a full touch target: tinted for an action or a tool that is off, solid for one that is on. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun HeaderTool(
    tool: TopOverlayToolToggle,
    colors: TopOverlayHeaderColors,
) {
    val isLit = tool.isOn && !tool.disabled
    val content = if (isLit) colors.selectedToolContent else colors.content
    val disc =
        when {
            tool.disabled -> Modifier
            else -> Modifier.background(if (isLit) colors.selectedTool else colors.tool, CircleShape)
        }
    val button = @Composable {
        IconButton(
            onClick = { tool.onClick(tool.isOn) },
            enabled = !tool.disabled,
            modifier = Modifier.size(TargetSize).semantics { if (!tool.isAction) selected = tool.isOn },
            colors = IconButtonDefaults.iconButtonColors(containerColor = Color.Transparent, contentColor = content),
        ) {
            Box(Modifier.size(DiscSize).then(disc), contentAlignment = Alignment.Center) {
                SimtIcon(
                    icon = tool.icon,
                    contentDescription = tool.contentDescription,
                    size = GlyphSize,
                    tint = if (tool.disabled) colors.content.copy(alpha = DISABLED_ALPHA) else tool.iconTint ?: content,
                )
            }
        }
    }
    if (tool.contentDescription == null) {
        button()
    } else {
        TooltipBox(
            positionProvider = TooltipDefaults.rememberTooltipPositionProvider(TooltipAnchorPosition.Below, 2.dp),
            tooltip = { PlainTooltip { Text(tool.contentDescription) } },
            state = rememberTooltipState(),
            enableUserInput = !tool.disabled,
        ) { button() }
    }
}

/** The last button of a bar without room for every tool: it opens a list of [tools], each with its icon and name. */
@Composable
private fun HeaderToolMenu(
    tools: List<TopOverlayToolToggle>,
    colors: TopOverlayHeaderColors,
) {
    var isOpen by remember { mutableStateOf(false) }
    Box {
        HeaderTool(
            tool =
                TopOverlayToolAction(
                    icon = SimtIcons.More,
                    contentDescription = stringResource(Res.string.simt_ui_more_tools),
                    onClick = { isOpen = true },
                ),
            colors = colors,
        )
        DropdownMenu(
            expanded = isOpen,
            onDismissRequest = { isOpen = false },
            // Opaque: the menu covers the screen, not only the picture behind the bar.
            containerColor = colors.container.copy(alpha = 1f),
            border = BorderStroke(1.dp, colors.border),
        ) {
            tools.forEach { tool ->
                HeaderMenuItem(tool, colors) {
                    isOpen = false
                    tool.onClick(tool.isOn)
                }
            }
        }
    }
}

@Composable
private fun HeaderMenuItem(
    tool: TopOverlayToolToggle,
    colors: TopOverlayHeaderColors,
    onClick: () -> Unit,
) {
    val isLit = tool.isOn && !tool.disabled
    val content = if (isLit) colors.selectedToolContent else colors.content
    val disabledContent = colors.content.copy(alpha = DISABLED_ALPHA)
    DropdownMenuItem(
        text = { Text(tool.contentDescription.orEmpty()) },
        onClick = onClick,
        modifier =
            Modifier
                .semantics { if (tool.isAction) role = Role.Button else selected = tool.isOn }
                .then(if (isLit) Modifier.background(colors.selectedTool) else Modifier),
        // Without words: the text beside it names the tool.
        leadingIcon = {
            SimtIcon(
                icon = tool.icon,
                contentDescription = null,
                size = GlyphSize,
            )
        },
        enabled = !tool.disabled,
        colors =
            MenuDefaults.itemColors(
                textColor = content,
                leadingIconColor = tool.iconTint ?: content,
                disabledTextColor = disabledContent,
                disabledLeadingIconColor = disabledContent,
            ),
    )
}

private val TopOverlayToolToggle.icon: ImageVector
    get() = if (isOn) iconOn else iconOff ?: iconOn

@Composable
private fun TopOverlayHeaderContentCard(
    contentCard: (@Composable () -> Unit)?,
    maxWidth: Dp,
    colors: TopOverlayHeaderColors,
) {
    var rememberedContentCard by remember { mutableStateOf(contentCard) }
    val motionEnabled = LocalUiMotionEnabled.current
    val duration = if (motionEnabled) SimtMotion.MEDIUM else 0
    SideEffect {
        if (contentCard != null) rememberedContentCard = contentCard
    }
    LaunchedEffect(contentCard) {
        if (contentCard == null) {
            delay(duration.toLong().milliseconds)
            rememberedContentCard = null
        }
    }
    val displayedContent = contentCard ?: rememberedContentCard
    AnimatedVisibility(
        visible = contentCard != null,
        enter = expandVertically(animationSpec = tween(duration), expandFrom = Alignment.Top),
        exit = shrinkVertically(animationSpec = tween(duration), shrinkTowards = Alignment.Top),
    ) {
        displayedContent?.let { cardContent ->
            Box(Modifier.fillMaxWidth(), contentAlignment = Alignment.TopCenter) {
                Card(
                    modifier = Modifier.widthIn(max = maxWidth).fillMaxWidth().padding(horizontal = SimtSpacing.x16),
                    shape = RoundedCornerShape(topStart = 0.dp, topEnd = 0.dp, bottomStart = CardCorner, bottomEnd = CardCorner),
                    colors = CardDefaults.cardColors(containerColor = colors.container, contentColor = colors.content),
                    elevation = CardDefaults.cardElevation(defaultElevation = 0.dp),
                ) {
                    Box(Modifier.padding(SimtSpacing.x8)) { cardContent() }
                }
            }
        }
    }
}

private const val CONTAINER_ALPHA = 0.92f
private const val DISABLED_ALPHA = 0.3f

/** The most buttons at the end of the bar, that of the menu among them. */
private const val MAX_BUTTONS = 4

/** From this many buttons on, they give way to the whole title and keep [RoomyTitleGap] from it. */
private const val ROOMY_BUTTONS = 3
private val TargetSize = 48.dp
private val DiscSize = 40.dp
private val GlyphSize = 24.dp
private val CardCorner = 20.dp

/** Between the first button and the title. Its glyph is smaller than its target, so this reads as 20 dp. */
private val LeadingGap = SimtSpacing.x4

/** Between the title and the tools. */
private val TitleGap = SimtSpacing.x4
private val RoomyTitleGap = SimtSpacing.x16

/** Room the title keeps beside two buttons at the normal font size, unless it is shorter. */
private val MinTitleRoom = 96.dp

/** Room to spare that one button more needs, see [toolsOnBar]. */
private val StabilityRoom = SimtSpacing.x16

/** Room for the title from which its icon stays, however long the text is. */
private val IconRoom = 144.dp
