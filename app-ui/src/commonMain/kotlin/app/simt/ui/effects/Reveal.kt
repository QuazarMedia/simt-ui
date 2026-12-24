package app.simt.ui.effects

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.EnterTransition
import androidx.compose.animation.ExitTransition
import androidx.compose.animation.animateContentSize
import androidx.compose.animation.core.tween
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier

/**
 * A part of a form or a page that comes and goes. It opens and closes, where a plain `if` would
 * push what is below it away at once.
 *
 * Space around the part belongs inside [content], so that it opens and closes with it. A parent
 * that spaces its children apart adds its own space in one step.
 */
@Composable
public fun Reveal(
    visible: Boolean,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.() -> Unit,
) {
    val motionEnabled = LocalUiMotionEnabled.current
    AnimatedVisibility(
        visible = visible,
        modifier = modifier,
        enter =
            if (motionEnabled) {
                expandVertically(tween(SimtMotion.MEDIUM, easing = SimtMotion.TransformEasing), expandFrom = Alignment.Top) +
                    fadeIn(SimtMotion.enterSpec())
            } else {
                EnterTransition.None
            },
        exit =
            if (motionEnabled) {
                shrinkVertically(tween(SimtMotion.MEDIUM, easing = SimtMotion.TransformEasing), shrinkTowards = Alignment.Top) +
                    fadeOut(SimtMotion.exitSpec())
            } else {
                ExitTransition.None
            },
    ) {
        Column(modifier = Modifier.fillMaxWidth(), content = content)
    }
}

/** Shows [value] while there is one, and the last one while closing. */
@Composable
public fun <T : Any> Reveal(
    value: T?,
    modifier: Modifier = Modifier,
    content: @Composable ColumnScope.(T) -> Unit,
) {
    var last by remember { mutableStateOf(value) }
    if (value != null) last = value
    Reveal(visible = value != null, modifier = modifier) { last?.let { content(it) } }
}

/** For a part whose content is swapped or grows: what is below it follows gradually. */
@Composable
public fun Modifier.gradualSize(): Modifier =
    if (LocalUiMotionEnabled.current) {
        animateContentSize(tween(SimtMotion.MEDIUM, easing = SimtMotion.TransformEasing))
    } else {
        this
    }
