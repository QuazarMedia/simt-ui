package app.simt.ui.components.dialogs

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.onSizeChanged
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.LineBreak
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.rememberRecommendedTimeoutMillis
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.effects.SimtHaptic
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.rememberSimtHaptics
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_rate_app_feedback_message
import app.simt.ui.resources.simt_ui_rate_app_hint
import app.simt.ui.resources.simt_ui_rate_app_message
import app.simt.ui.resources.simt_ui_rate_app_not_now
import app.simt.ui.resources.simt_ui_rate_app_review_message
import app.simt.ui.resources.simt_ui_rate_app_score_1
import app.simt.ui.resources.simt_ui_rate_app_score_2
import app.simt.ui.resources.simt_ui_rate_app_score_3
import app.simt.ui.resources.simt_ui_rate_app_score_4
import app.simt.ui.resources.simt_ui_rate_app_score_5
import app.simt.ui.resources.simt_ui_rate_app_submit
import app.simt.ui.resources.simt_ui_rate_app_thank_you
import app.simt.ui.resources.simt_ui_rate_app_thank_you_top
import app.simt.ui.resources.simt_ui_rate_app_title
import app.simt.ui.theme.SimtSpacing
import kotlinx.coroutines.delay
import org.jetbrains.compose.resources.stringResource

/** How long the thanks for a top score are shown before the store review is asked for. */
private const val REVIEW_DELAY_MILLIS = 1_500L

/** How long the thanks for any other score are shown before the dialog asks to be closed. */
private const val THANKS_MILLIS = 2_500L

/** A window lower than this for its text size has no room for the emblem above the stars. */
private val EMBLEM_MIN_WINDOW_HEIGHT = 560.dp

private val BUTTON_MIN_HEIGHT = 56.dp
private val TEXT_BUTTON_MIN_HEIGHT = 48.dp

/**
 * Asks "Enjoying SIMT?" with five stars, none of them chosen. A tap on a star, or a finger slid
 * along the row, chooses a score from 1 to 5, and a button sends it. The dialog then thanks for it.
 * A window that is short for its text size leaves out the picture above the question.
 *
 * [onRate] is called exactly once for a score that is sent:
 * - 1 to 4: at once. [onDismiss] follows when the thanks have been read, after 2.5 seconds.
 * - 5: after 1.5 seconds. [onDismiss] does not follow: the caller asks for the store review and
 *   then removes the dialog. Closed before that, the dialog does not call [onRate].
 *
 * "Not now", Back and the close button call [onDismiss]; a tap outside does nothing. Both waits are
 * lengthened as the accessibility settings recommend.
 */
@Composable
public fun RateAppDialog(
    onDismiss: () -> Unit,
    onRate: (Int) -> Unit,
) {
    ContentDialog(
        onDismissRequest = onDismiss,
        dismissOnClickOutside = false,
    ) {
        RateAppContent(onDismiss, onRate)
    }
}

/** What [RateAppDialog] shows on its card. */
@Composable
internal fun RateAppContent(
    onDismiss: () -> Unit,
    onRate: (Int) -> Unit,
) {
    var score by remember { mutableIntStateOf(0) }
    var sent by remember { mutableStateOf(false) }
    var questionHeight by remember { mutableIntStateOf(0) }
    val currentOnRate by rememberUpdatedState(onRate)
    val haptics = rememberSimtHaptics()
    val animation = rememberRatingAnimation(score)
    val density = LocalDensity.current
    val windowHeight = with(density) { LocalWindowInfo.current.containerSize.height.toDp() }
    val showsEmblem = windowHeight / density.fontScale >= EMBLEM_MIN_WINDOW_HEIGHT

    Column(
        // Without the emblem the title starts under the close button.
        modifier = Modifier.fillMaxWidth().padding(top = if (showsEmblem) SimtSpacing.x24 else SimtSpacing.x48, bottom = SimtSpacing.x16),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        if (showsEmblem) {
            RateEmblem(animation)
            Spacer(Modifier.height(SimtSpacing.x16))
        }
        if (sent) {
            // As high as the question was, so that the card and the emblem stay where they are.
            RateThanks(
                score = score,
                onDismiss = onDismiss,
                onRate = onRate,
                modifier = Modifier.heightIn(min = with(density) { questionHeight.toDp() }),
            )
        } else {
            RateQuestion(
                score = score,
                level = { animation.level.value },
                onChoose = {
                    if (it != score) {
                        score = it
                        haptics.perform(SimtHaptic.TICK)
                    }
                },
                onSend = {
                    if (!sent) {
                        sent = true
                        haptics.perform(SimtHaptic.CONFIRM)
                        if (score < TOP_SCORE) currentOnRate(score)
                    }
                },
                onDismiss = onDismiss,
                modifier = Modifier.onSizeChanged { questionHeight = it.height },
            )
        }
    }
}

@Composable
private fun RateQuestion(
    score: Int,
    level: () -> Float,
    onChoose: (Int) -> Unit,
    onSend: () -> Unit,
    onDismiss: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val words =
        listOf(
            stringResource(Res.string.simt_ui_rate_app_score_1),
            stringResource(Res.string.simt_ui_rate_app_score_2),
            stringResource(Res.string.simt_ui_rate_app_score_3),
            stringResource(Res.string.simt_ui_rate_app_score_4),
            stringResource(Res.string.simt_ui_rate_app_score_5),
        )
    val textPadding = Modifier.padding(horizontal = SimtSpacing.x12)

    Column(modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
        Headline(stringResource(Res.string.simt_ui_rate_app_title), textPadding)
        Spacer(Modifier.height(SimtSpacing.x8))
        Message(stringResource(Res.string.simt_ui_rate_app_message), textPadding)
        Spacer(Modifier.height(SimtSpacing.x20))
        // Not padded at the sides: five targets of 48 dp need all the width of a narrow screen.
        RatingStars(score, level, words, onChoose)
        Spacer(Modifier.height(SimtSpacing.x8))
        ScoreWord(score, listOf(stringResource(Res.string.simt_ui_rate_app_hint)) + words, textPadding)
        Spacer(Modifier.height(SimtSpacing.x20))
        Button(
            onClick = onSend,
            enabled = score > 0,
            shape = MaterialTheme.shapes.medium,
            modifier = textPadding.fillMaxWidth().heightIn(min = BUTTON_MIN_HEIGHT),
        ) {
            Text(
                text = stringResource(Res.string.simt_ui_rate_app_submit),
                style = MaterialTheme.typography.titleMedium,
                fontWeight = FontWeight.Bold,
                textAlign = TextAlign.Center,
            )
        }
        Spacer(Modifier.height(SimtSpacing.x4))
        TextButton(
            onClick = onDismiss,
            colors = ButtonDefaults.textButtonColors(contentColor = MaterialTheme.colorScheme.onSurfaceVariant),
            modifier = Modifier.heightIn(min = TEXT_BUTTON_MIN_HEIGHT),
        ) {
            Text(stringResource(Res.string.simt_ui_rate_app_not_now))
        }
    }
}

/**
 * The word for [score], or the hint at 0. All of [texts] take their room, unseen and unread, so
 * that nothing below moves when the score changes.
 */
@Composable
private fun ScoreWord(
    score: Int,
    texts: List<String>,
    modifier: Modifier = Modifier,
) {
    val color = if (score == 0) MaterialTheme.colorScheme.onSurfaceVariant else MaterialTheme.colorScheme.onSurface
    Box(modifier, contentAlignment = Alignment.Center) {
        texts.forEachIndexed { index, text ->
            Text(
                text = text,
                style = MaterialTheme.typography.titleMedium,
                color = color,
                textAlign = TextAlign.Center,
                modifier = if (index == score) Modifier else Modifier.graphicsLayer { alpha = 0f }.clearAndSetSemantics {},
            )
        }
    }
}

@Composable
private fun RateThanks(
    score: Int,
    onDismiss: () -> Unit,
    onRate: (Int) -> Unit,
    modifier: Modifier = Modifier,
) {
    val review = score == TOP_SCORE
    val motion = rememberSurfaceMotion()
    val shown = remember { Animatable(if (motion == SurfaceMotion.NONE) 1f else 0f) }
    LaunchedEffect(shown) { shown.animateTo(1f, SimtMotion.standardSpec(SimtMotion.FAST)) }

    val wait = rememberRecommendedTimeoutMillis(if (review) REVIEW_DELAY_MILLIS else THANKS_MILLIS)
    val currentOnDismiss by rememberUpdatedState(onDismiss)
    val currentOnRate by rememberUpdatedState(onRate)
    LaunchedEffect(wait) {
        delay(wait)
        if (review) currentOnRate(score) else currentOnDismiss()
    }

    Column(
        modifier =
            modifier
                .fillMaxWidth()
                .padding(horizontal = SimtSpacing.x12)
                .graphicsLayer { alpha = shown.value }
                .semantics(mergeDescendants = true) { liveRegion = LiveRegionMode.Polite },
        horizontalAlignment = Alignment.CenterHorizontally,
        verticalArrangement = Arrangement.Center,
    ) {
        Headline(stringResource(if (review) Res.string.simt_ui_rate_app_thank_you_top else Res.string.simt_ui_rate_app_thank_you))
        Spacer(Modifier.height(SimtSpacing.x8))
        Message(stringResource(if (review) Res.string.simt_ui_rate_app_review_message else Res.string.simt_ui_rate_app_feedback_message))
    }
}

/** Lines of much the same length, so that centred text does not end on a lone word. */
private fun TextStyle.balanced(): TextStyle = copy(lineBreak = LineBreak.Heading)

@Composable
private fun Headline(
    text: String,
    modifier: Modifier = Modifier,
) {
    Text(
        text = text,
        style = MaterialTheme.typography.headlineMedium.balanced(),
        color = MaterialTheme.colorScheme.onSurface,
        fontWeight = FontWeight.Bold,
        textAlign = TextAlign.Center,
        modifier = modifier,
    )
}

@Composable
private fun Message(
    text: String,
    modifier: Modifier = Modifier,
) {
    Text(
        text = text,
        style = MaterialTheme.typography.bodyLarge.balanced(),
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center,
        modifier = modifier,
    )
}
