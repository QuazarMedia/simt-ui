package app.simt.ui.components.feedback

import androidx.compose.animation.core.Animatable
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.size
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithCache
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import app.simt.ui.effects.SimtMotion
import app.simt.ui.effects.SimtSprings
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin

/**
 * A check mark that says a task the person worked toward is done: the published `completionMark`
 * with the motif `successBloom`. Not for a routine save.
 *
 * It plays once when it appears and once for each new [playKey]. In full motion sparks leave it,
 * travel at most one and a half times [size] and fade, while the mark lands on the bouncy spring.
 * There are as many sparks as the particle budget of the window allows: none under 240 dp, 8 on a
 * phone, 12 up to 1200 dp and 16 above. They are drawn outside [size], so leave them room or let them
 * overlap. On [CosmosTier.REDUCED] the mark only fades in, in 150 ms. On [CosmosTier.STATIC] or with
 * [LocalUiMotionEnabled] off it is there at once. Nothing runs afterwards.
 *
 * It plays no haptic and no sound: the caller plays `SimtHaptic.CONFIRM` once, when the task
 * completes. It says nothing to screen readers without [contentDescription], so say it in words.
 */
@Composable
public fun SimtCompletionMark(
    modifier: Modifier = Modifier,
    playKey: Any? = Unit,
    size: Dp = 48.dp,
    color: Color = MaterialTheme.colorScheme.primary,
    checkColor: Color = MaterialTheme.colorScheme.onPrimary,
    sparkColors: List<Color> =
        listOf(
            MaterialTheme.colorScheme.primary,
            MaterialTheme.colorScheme.secondary,
            MaterialTheme.colorScheme.tertiary,
        ),
    contentDescription: String? = null,
) {
    val tier = LocalCosmosTier.current
    val motion = LocalUiMotionEnabled.current
    val play =
        when {
            !motion || tier == CosmosTier.STATIC -> Play.NONE
            tier == CosmosTier.REDUCED -> Play.FADE
            else -> Play.BLOOM
        }
    val bloom = remember(playKey) { Bloom(play) }
    LaunchedEffect(bloom, play) { bloom.run(play) }

    val windowWidth = with(LocalDensity.current) { LocalWindowInfo.current.containerSize.width.toDp() }
    val sparks = if (play == Play.BLOOM) particleBudget(windowWidth) else 0
    val spoken =
        if (contentDescription == null) {
            Modifier
        } else {
            Modifier.semantics {
                this.contentDescription = contentDescription
                role = Role.Image
            }
        }

    Spacer(
        modifier
            .size(size)
            .then(spoken)
            .drawWithCache {
                val side = this.size.minDimension
                val centre = Offset(this.size.width / 2f, this.size.height / 2f)
                val check =
                    Path().apply {
                        moveTo(centre.x - side * 0.22f, centre.y + side * 0.01f)
                        lineTo(centre.x - side * 0.06f, centre.y + side * 0.17f)
                        lineTo(centre.x + side * 0.23f, centre.y - side * 0.14f)
                    }
                val stroke = Stroke(side * 0.09f, cap = StrokeCap.Round, join = StrokeJoin.Round)
                val directions =
                    List(sparks) {
                        val angle = 2.0 * PI * it / sparks
                        Offset(sin(angle).toFloat(), -cos(angle).toFloat())
                    }
                onDrawBehind {
                    val flight = bloom.flight.value
                    if (flight < 1f && sparkColors.isNotEmpty()) {
                        val distance = side * (SPARK_START + (SPARK_END - SPARK_START) * flight)
                        for (index in directions.indices) {
                            drawCircle(
                                color = sparkColors[index % sparkColors.size],
                                radius = side * SPARK_RADIUS * (1f - flight / 2f),
                                center = centre + directions[index] * distance,
                                alpha = 1f - flight,
                            )
                        }
                    }
                    val landed = bloom.landing.value
                    val alpha = landed.coerceIn(0f, 1f)
                    if (alpha > 0f) {
                        scale(if (play == Play.BLOOM) FROM_SCALE + (1f - FROM_SCALE) * landed else 1f, centre) {
                            drawCircle(color, side / 2f, centre, alpha = alpha)
                            drawPath(check, checkColor, alpha = alpha, style = stroke)
                        }
                    }
                }
            },
    )
}

private enum class Play { NONE, FADE, BLOOM }

private class Bloom(
    first: Play,
) {
    val flight = Animatable(if (first == Play.BLOOM) 0f else 1f)
    val landing = Animatable(if (first == Play.NONE) 1f else 0f)

    suspend fun run(play: Play) {
        when (play) {
            Play.NONE -> {
                flight.snapTo(1f)
                landing.snapTo(1f)
            }
            Play.FADE -> {
                flight.snapTo(1f)
                if (landing.value < 1f) landing.animateTo(1f, SimtMotion.standardSpec(SimtMotion.FAST))
            }
            Play.BLOOM ->
                coroutineScope {
                    if (flight.value < 1f) launch { flight.animateTo(1f, SimtMotion.exitSpec(SimtMotion.SLOW)) }
                    if (landing.value < 1f) {
                        // The mark lands as the sparks fade.
                        if (landing.value == 0f) delay(SimtMotion.FAST.toLong())
                        landing.animateTo(1f, SimtSprings.bouncy(LANDING_THRESHOLD))
                    }
                }
        }
    }
}

/** The particle budget of the form factor that is [width] wide. */
internal fun particleBudget(width: Dp): Int =
    when {
        width < 240.dp -> 0
        width < 600.dp -> 8
        width < 1200.dp -> 12
        else -> 16
    }

private const val SPARK_START = 0.55f
private const val SPARK_END = 1.4f
private const val SPARK_RADIUS = 0.07f
private const val FROM_SCALE = 0.5f
private const val LANDING_THRESHOLD = 0.001f
