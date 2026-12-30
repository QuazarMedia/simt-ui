package app.simt.ui.features.onboarding

import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.snapshotFlow
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.CompositingStrategy
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.layout.layoutId
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionInWindow
import androidx.compose.ui.relocation.bringIntoView
import androidx.compose.ui.semantics.LiveRegionMode
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.semantics.liveRegion
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import app.simt.ui.components.SurfaceMotion
import app.simt.ui.components.rememberSurfaceMotion
import app.simt.ui.internal.platform.InterceptBack
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_guide_step_fmt
import app.simt.ui.theme.isRed
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.collectLatest
import kotlinx.coroutines.flow.filterNotNull
import kotlinx.coroutines.flow.first
import org.jetbrains.compose.resources.stringResource

/** How long the part of a step may be without a place before the step is passed. */
private const val PART_WAIT_MILLIS = 500L

/**
 * Leads a new user across a screen: the star of the app icon flies to a part, the light opens there
 * and a card beside it says one thing. A tap goes to the next step. Where the star stands, nothing
 * moves.
 *
 * Put it over the whole window, after the content it explains, without insets: it keeps its card
 * clear of the system bars itself. Parts are given to [anchors] with [guideAnchor]; a step without
 * a part is passed and not counted. Until a part appears, nothing is drawn and nothing is caught.
 *
 * The end fades the whole guide out; while it does, taps and Back are still caught and do nothing.
 *
 * The step and the end survive a configuration change. The overlay never removes itself from its
 * caller: stop composing it in [onEnd].
 *
 * @param steps What to show, in this order.
 * @param anchors Where the parts are.
 * @param onEnd Called once, when the guide has faded out: after the last step, on "Skip", on Back
 *   from the first step, or when no further part appears after the guide has shown. Without motion
 *   it is called at once. A caller that removes the guide while it fades is not called.
 * @param modifier Modifier for the overlay.
 */
@Composable
public fun GuideOverlay(
    steps: List<GuideStep>,
    anchors: GuideAnchors,
    onEnd: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val progress = rememberSaveable(saver = GuideProgress.Saver) { GuideProgress() }
    val stage = remember(anchors) { GuideStage() }
    val motion = rememberSurfaceMotion()
    FollowPart(steps, anchors, progress, stage, motion)
    LaunchedEffect(stage, stage.flight, motion) { stage.fly(motion) }
    ReportEnd(progress, stage, motion, onEnd)

    val target = stage.target?.takeIf { !progress.isReported && it in steps.indices }
    val words = stage.words.takeIf { it in steps.indices } ?: target
    val present = anchors.present(steps)
    val onNext = { progress.next(anchors.present(steps)) }
    InterceptBack(enabled = target != null) { progress.back(anchors.present(steps)) }

    var overlay = modifier.fillMaxSize().onGloballyPositioned { stage.origin = it.positionInWindow() }
    if (target != null && words != null) {
        val number = present.count { it < words } + 1
        val count = present.count { it != words } + 1
        val stepOfCount = stringResource(Res.string.simt_ui_guide_step_fmt, number, count)
        val colors = MaterialTheme.colorScheme
        overlay =
            overlay
                .clickable(
                    interactionSource = null,
                    indication = null,
                    onClickLabel = guideAction(isLast = number == count),
                    onClick = onNext,
                ).semantics {
                    liveRegion = LiveRegionMode.Polite
                    if (count > 1) stateDescription = stepOfCount
                }
                // A layer of its own: a frame of a flight then records the guide alone, not the screen below it.
                // Modulating the alpha fades the guide without an offscreen buffer.
                .graphicsLayer {
                    compositingStrategy = CompositingStrategy.ModulateAlpha
                    alpha = stage.presence.value
                }
                .drawGuide(stage, motion, GuideColors(colors.background, colors.primary, colors.onPrimary, hasGlow = !colors.isRed))
    }
    GuideLayout(stage, motion, steps, anchors, overlay) {
        if (target != null && words != null) {
            for (index in listOf(words, target).distinct()) {
                key(index) {
                    GuideCard(
                        step = steps[index],
                        number = present.count { it < index } + 1,
                        count = present.count { it != index } + 1,
                        onSkip = progress::end,
                        onNext = onNext,
                        // The card of the step being flown to is only measured until the half.
                        modifier = Modifier.layoutId(index).then(if (index == words) Modifier else Modifier.clearAndSetSemantics {}),
                    )
                }
            }
        }
    }
}

/**
 * Tells the caller of the end, after the guide has faded out. One that shows nothing, as after a
 * configuration change, or that has no motion tells at once.
 */
@Composable
private fun ReportEnd(
    progress: GuideProgress,
    stage: GuideStage,
    motion: SurfaceMotion,
    onEnd: () -> Unit,
) {
    val latestOnEnd by rememberUpdatedState(onEnd)
    val latestMotion by rememberUpdatedState(motion)
    LaunchedEffect(progress, stage) {
        snapshotFlow { progress.isEnded }.first { it }
        if (progress.isReported) return@LaunchedEffect
        if (stage.target != null && latestMotion != SurfaceMotion.NONE) stage.leave(latestMotion)
        progress.report(latestOnEnd)
    }
}

/**
 * Brings the part of the current step into view and sets out for it. A step whose part has no place
 * is passed; a guide that has shown nothing yet waits for a part instead of ending.
 */
@Composable
private fun FollowPart(
    steps: List<GuideStep>,
    anchors: GuideAnchors,
    progress: GuideProgress,
    stage: GuideStage,
    motion: SurfaceMotion,
) {
    val latestSteps by rememberUpdatedState(steps)
    val latestMotion by rememberUpdatedState(motion)
    val index = progress.current
    val part = steps.getOrNull(index)?.part ?: return
    if (progress.isEnded) return

    fun hasPlace(step: Int): Boolean = anchors.node(latestSteps[step].part)?.bounds?.isEmpty == false

    suspend fun passOn() {
        fun next(): Int? = anchors.present(latestSteps).firstOrNull { it > index }
        val step = next()
        if (step != null) {
            progress.current = step
        } else if (progress.hasShown) {
            progress.end()
        } else {
            progress.current = snapshotFlow { next() ?: latestSteps.indices.firstOrNull(::hasPlace) }.filterNotNull().first()
        }
    }

    LaunchedEffect(index, part, anchors, progress, stage) {
        snapshotFlow { anchors.node(part)?.takeIf { it.bounds != null } }.collectLatest { node ->
            node?.bringIntoView()
            snapshotFlow { node?.bounds?.isEmpty == false }.collectLatest { isPlaced ->
                if (isPlaced) {
                    progress.hasShown = true
                    stage.aim(index, latestMotion)
                } else {
                    delay(PART_WAIT_MILLIS)
                    passOn()
                }
            }
        }
    }
}
