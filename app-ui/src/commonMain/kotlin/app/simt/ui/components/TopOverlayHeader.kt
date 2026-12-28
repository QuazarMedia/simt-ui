package app.simt.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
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
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Constraints
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.components.buttons.SimtIconButton
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_back
import app.simt.ui.resources.simt_ui_close
import app.simt.ui.resources.simt_ui_more_tools
import app.simt.ui.theme.SimtSpacing
import app.simt.ui.utils.fullScreenTopInsets
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource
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

/** What the first button of a [TopOverlayHeader] says: leave this screen, or go one step back in it. */
public enum class TopOverlayNavigation {
    Close,
    Back,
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
 * The top bar of every screen: close or back at the start, [icon], [title] and [subtitle] in the
 * middle, [tools] at the end, and [contentCard] hanging under it.
 *
 * The title stays in the middle of the bar until the tools need the room, and the bar keeps its
 * height whatever it holds: one line of title over one of subtitle, or two lines of title alone.
 * Where little room is left, [icon] goes first.
 *
 * The bar holds two buttons at its end. With more [tools] than that, the first one stays and a menu
 * lists the others, so put the most used tool first.
 *
 * With [onTitleAreaClick], the middle is one button that [titleClickLabel] describes;
 * [titleTrailingIcon] shows what a tap does, such as an arrow for a list that opens.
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
                        icon = if (navigation == TopOverlayNavigation.Back) Icons.AutoMirrored.Filled.ArrowBack else Icons.Default.Close,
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
                tools = {
                    Row(toolsModifier, verticalAlignment = Alignment.CenterVertically) {
                        val shown = if (tools.size > MAX_TOOLS) MAX_TOOLS - 1 else tools.size
                        tools.take(shown).forEach { HeaderTool(it, colors) }
                        if (shown < tools.size) HeaderToolMenu(tools.drop(shown), colors)
                    }
                },
            )
        }
        TopOverlayHeaderContentCard(contentCard = contentCard, maxWidth = maxWidth, colors = colors)
    }
}

/** The title is placed after both ends are known: in the middle, or as close to it as they allow. */
@Composable
private fun HeaderBar(
    navigation: @Composable () -> Unit,
    title: @Composable () -> Unit,
    tools: @Composable () -> Unit,
) {
    Layout(
        contents = listOf(navigation, title, tools),
        modifier = Modifier.fillMaxWidth().padding(SimtSpacing.x4),
    ) { (navigationParts, titleParts, toolParts), constraints ->
        val loose = constraints.copy(minWidth = 0, minHeight = 0)
        val width = constraints.maxWidth
        val gap = SimtSpacing.x4.roundToPx()
        val start = navigationParts.first().measure(loose)
        val end = toolParts.first().measure(loose.copy(maxWidth = (width - start.width).coerceAtLeast(0)))
        val from = start.width + gap
        val until = width - end.width - if (end.width > 0) gap else 0
        val middle = titleParts.first().measure(loose.copy(maxWidth = (until - from).coerceAtLeast(0)))
        val height = maxOf(start.height, middle.height, end.height)
        layout(width, height) {
            start.placeRelative(0, (height - start.height) / 2)
            val x = ((width - middle.width) / 2).coerceAtMost(until - middle.width).coerceAtLeast(from)
            middle.placeRelative(x, (height - middle.height) / 2)
            end.placeRelative(width - end.width, (height - end.height) / 2)
        }
    }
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
    val align = if (icon == null) TextAlign.Center else TextAlign.Start
    val tap =
        if (onClick == null) {
            Modifier
        } else {
            Modifier.clip(MaterialTheme.shapes.small).clickable(onClickLabel = clickLabel, role = Role.Button, onClick = onClick)
        }
    TitleRow(
        modifier = modifier.heightIn(min = TargetSize).then(tap).padding(horizontal = SimtSpacing.x4),
        icon = icon,
        text = {
            Column(horizontalAlignment = if (icon == null) Alignment.CenterHorizontally else Alignment.Start) {
                Text(
                    text = title,
                    modifier = Modifier.semantics { heading() },
                    style = MaterialTheme.typography.titleMedium,
                    color = colors.content,
                    textAlign = align,
                    maxLines = if (hasSubtitle) 1 else 2,
                    overflow = TextOverflow.Ellipsis,
                )
                if (hasSubtitle) {
                    Text(
                        text = subtitle.orEmpty(),
                        style = MaterialTheme.typography.bodySmall,
                        color = colors.content.copy(alpha = 0.7f),
                        textAlign = align,
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis,
                    )
                }
            }
        },
        // Without words: the button already says what a tap does.
        trailing = trailingIcon?.let { { Icon(it, contentDescription = null, tint = colors.content, modifier = Modifier.size(GlyphSize)) } },
    )
}

/** [icon] is left out where the text would keep less than [IconRoom] beside it. */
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
        val room = constraints.maxWidth - (last?.width ?: 0)
        val first = iconParts.firstOrNull()?.takeIf { room >= IconRoom.roundToPx() }?.measure(loose)
        val before = if (first == null) 0 else first.width + gap
        val words = textParts.first().measure(loose.copy(maxWidth = (room - before).coerceAtLeast(0)))
        val height = maxOf(constraints.minHeight, words.height, first?.height ?: 0)
        layout(before + words.width + (last?.width ?: 0), height) {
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
                Icon(
                    imageVector = tool.icon,
                    contentDescription = tool.contentDescription,
                    tint = if (tool.disabled) colors.content.copy(alpha = DISABLED_ALPHA) else tool.iconTint ?: content,
                    modifier = Modifier.size(GlyphSize),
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

/** The last button of a bar with too many tools: it opens a list of [tools], each with its icon and name. */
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
                    icon = Icons.Default.MoreVert,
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
        leadingIcon = { Icon(tool.icon, contentDescription = null, modifier = Modifier.size(GlyphSize)) },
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

/** The most buttons at the end of the bar, the one of the menu included. */
private const val MAX_TOOLS = 2
private val TargetSize = 48.dp
private val DiscSize = 40.dp
private val GlyphSize = 24.dp
private val CardCorner = 20.dp

/** Room for the title below which its icon is left out. */
private val IconRoom = 144.dp
