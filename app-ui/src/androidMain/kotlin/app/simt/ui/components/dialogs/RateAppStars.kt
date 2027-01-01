package app.simt.ui.components.dialogs

import androidx.compose.foundation.gestures.detectHorizontalDragGestures
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.selection.selectableGroup
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.ColorScheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ripple
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.input.pointer.pointerInput
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SimtIcon
import app.simt.ui.components.focusRing
import app.simt.ui.icons.SimtIcons
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_rate_app_position
import app.simt.ui.theme.SimtSpacing
import app.simt.ui.theme.goldAccent
import app.simt.ui.theme.isRed
import org.jetbrains.compose.resources.stringResource
import kotlin.math.floor

/** The highest score, and the number of stars. */
internal const val TOP_SCORE = 5

/** The score of the star under [x] in a row [width] wide, and of the nearest star outside it. */
internal fun starScoreAt(
    x: Float,
    width: Int,
    direction: LayoutDirection,
): Int {
    val fromStart = if (direction == LayoutDirection.Rtl) width - x else x
    return (floor(fromStart / width * TOP_SCORE).toInt() + 1).coerceIn(1, TOP_SCORE)
}

/**
 * One radio button for each score, named by its position and its word in [words]. The stars light
 * up to [level], and a finger slid along the row chooses the star under it.
 */
@Composable
internal fun RatingStars(
    score: Int,
    level: () -> Float,
    words: List<String>,
    onChoose: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val direction = LocalLayoutDirection.current
    val choose by rememberUpdatedState(onChoose)
    Row(
        modifier
            .fillMaxWidth()
            .selectableGroup()
            .pointerInput(direction) {
                fun chooseAt(x: Float) = choose(starScoreAt(x, size.width, direction))
                detectHorizontalDragGestures(onDragStart = { chooseAt(it.x) }) { change, _ ->
                    change.consume()
                    chooseAt(change.position.x)
                }
            },
    ) {
        for (index in 0 until TOP_SCORE) {
            val star = index + 1
            val name = "${stringResource(Res.string.simt_ui_rate_app_position, star)}, ${words[index]}"
            RatingStar(
                lit = { (level() - index).coerceIn(0f, 1f) },
                selected = score == star,
                name = name,
                onClick = { choose(star) },
                modifier = Modifier.weight(1f).offset(y = smileDrop(index)),
            )
        }
    }
}

/** How far the star at [index] hangs under the outer ones, on a curve like a smile. */
private fun smileDrop(index: Int) = ((index * 2f) / (TOP_SCORE - 1) - 1f).let { fromMiddle -> SMILE_DEPTH * (1f - fromMiddle * fromMiddle) }

@Composable
private fun RatingStar(
    lit: () -> Float,
    selected: Boolean,
    name: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val colors = MaterialTheme.colorScheme
    val interactions = remember { MutableInteractionSource() }
    val focused by interactions.collectIsFocusedAsState()
    Box(
        modifier
            .height(TOUCH_HEIGHT)
            .selectable(
                selected = selected,
                interactionSource = interactions,
                indication = ripple(bounded = false),
                role = Role.RadioButton,
                onClick = onClick,
            ).semantics { contentDescription = name },
        contentAlignment = Alignment.Center,
    ) {
        Box(Modifier.size(FOCUS_SIZE).focusRing(focused, colors.primary, CircleShape, gap = 0.dp), Alignment.Center) {
            SimtIcon(
                icon = SimtIcons.Star,
                contentDescription = null,
                modifier = Modifier.graphicsLayer { alpha = 1f - lit() },
                size = STAR_SIZE,
                tint = colors.unlit,
            )
            SimtIcon(
                icon = SolidStar,
                contentDescription = null,
                modifier =
                    Modifier.graphicsLayer {
                        val share = lit()
                        alpha = share
                        scaleX = LIT_FROM_SCALE + (1f - LIT_FROM_SCALE) * share
                        scaleY = scaleX
                    },
                size = STAR_SIZE,
                tint = colors.goldAccent,
            )
        }
    }
}

/**
 * A star or a needle that is not lit. In red light the roles for quiet content can be brighter or
 * fainter than the light itself, so the shape alone tells the state there.
 */
internal val ColorScheme.unlit: Color
    get() = if (isRed) primary else onSurfaceVariant

/** The shape of [SimtIcons.Star] filled and whole. */
private val SolidStar: ImageVector by lazy { SimtIcons.Star.solid() }

/**
 * The line of the star is open on one side. Filled and laid over its own mirror image, which is
 * open on the other, the symmetrical star is whole.
 */
private fun ImageVector.solid(): ImageVector {
    val builder = ImageVector.Builder("$name.solid", defaultWidth, defaultHeight, viewportWidth, viewportHeight)
    val lines = root.filterIsInstance<VectorPath>()
    builder.addFilled(lines)
    builder.addGroup(pivotX = viewportWidth / 2, scaleX = -1f)
    builder.addFilled(lines)
    builder.clearGroup()
    return builder.build()
}

private fun ImageVector.Builder.addFilled(lines: List<VectorPath>) {
    lines.forEach {
        addPath(
            it.pathData,
            fill = it.stroke,
            stroke = it.stroke,
            strokeLineWidth = it.strokeLineWidth,
            strokeLineCap = it.strokeLineCap,
            strokeLineJoin = it.strokeLineJoin,
        )
    }
}

private val STAR_SIZE = 40.dp
private val TOUCH_HEIGHT = 56.dp
private val FOCUS_SIZE = 44.dp
private val SMILE_DEPTH = SimtSpacing.x8
private const val LIT_FROM_SCALE = 0.8f
