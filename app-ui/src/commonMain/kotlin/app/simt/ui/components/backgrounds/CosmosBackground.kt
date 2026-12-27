package app.simt.ui.components.backgrounds

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.rotate
import androidx.compose.ui.graphics.lerp
import androidx.compose.ui.graphics.luminance
import androidx.compose.ui.unit.dp
import app.simt.ui.effects.CosmosTier
import app.simt.ui.effects.LocalCosmosTier
import app.simt.ui.effects.LocalUiMotionEnabled
import kotlin.math.PI
import kotlin.math.abs
import kotlin.math.cos
import kotlin.math.sin
import kotlin.math.sqrt
import kotlin.random.Random

private val DefaultAccentColor = Color(0xFFFFC766)
private const val DEG_TO_RAD = (PI / 180.0).toFloat()

/** One round of the stars. Nebula and twinkle come round a whole number of times in it, so nothing jumps when it starts again. */
private const val SKY_TURN_MILLIS = 384_000
private const val NEBULA_ORBITS_PER_TURN = 4 // 96 s each
private const val TWINKLES_PER_TURN = 74 // about 2.6 s each way

/** Flavor of the shared Cosmos background. Tunes star density and nebula presence. */
public enum class CosmosVariant {
    /** Main compass home — densest sky, nebula clouds, top glow. It moves. */
    Home,

    /** Standard screens and sheets — calm sky, no nebula. It stands still. */
    Panel,

    /** Dialogs — sparse, dim sky so content stays dominant. It stands still. */
    Dialog,

    /** Launch gates / permission moments — dense hero sky with nebula. It moves. */
    Gate,
}

private val CosmosVariant.moves: Boolean
    get() = this == CosmosVariant.Home || this == CosmosVariant.Gate

/**
 * The shared warm deep-space background of the Cosmos design language.
 *
 * Only [CosmosVariant.Home] and [CosmosVariant.Gate] move: in the full tier their nebula drifts,
 * their stars turn slowly and the bright ones twinkle. [CosmosVariant.Panel] and
 * [CosmosVariant.Dialog] stand still and ask for no frames. Reduced and static tiers and disabled
 * UI motion give a still sky for every variant. Heading parallax remains for FULL and REDUCED tiers.
 *
 * @param parallaxRotationDegrees Heading-driven sky rotation, read only in the draw phase.
 * @param accentColor Optional hue override for bright accent stars.
 * @param frozen Holds a moving sky as it is; it goes on from there when `frozen` ends. A sky that
 *   is frozen from the start is the still sky.
 */
@Composable
public fun CosmosBackground(
    modifier: Modifier = Modifier,
    variant: CosmosVariant = CosmosVariant.Panel,
    parallaxRotationDegrees: () -> Float = { 0f },
    accentColor: Color? = null,
    frozen: Boolean = false,
) {
    val tier = LocalCosmosTier.current
    val motionEnabled = LocalUiMotionEnabled.current
    val colorScheme = MaterialTheme.colorScheme
    val mayMove = motionEnabled && tier.allowsInfiniteAnimations && variant.moves
    val turn = rememberSkyTurn(moves = mayMove && !frozen)

    val stars =
        remember(variant, tier) {
            generateStars(variant, sparse = tier == CosmosTier.STATIC)
        }

    val isLightSky = remember(colorScheme.background) { colorScheme.background.luminance() > 0.5f }
    val palette =
        remember(colorScheme, accentColor, isLightSky) {
            CosmosPalette(
                voidCenter = colorScheme.background,
                voidEdge = lerp(colorScheme.background, colorScheme.tertiaryContainer, if (isLightSky) 0.30f else 0.22f),
                topGlow = colorScheme.primary.copy(alpha = if (isLightSky) 0.07f else 0.05f),
                star = if (isLightSky) colorScheme.onBackground.copy(alpha = 0.55f) else Color.White,
                accentA = accentColor ?: DefaultAccentColor,
                accentB = accentColor ?: colorScheme.tertiary,
                nebulaA = colorScheme.primary,
                nebulaB = colorScheme.tertiary,
            )
        }

    val allowParallax = tier.allowsParallax

    Canvas(modifier = modifier.fillMaxSize()) {
        val centerX = size.width / 2f
        val centerY = size.height / 2f
        val center = Offset(centerX, centerY)
        val maxRadius = maxOf(size.width, size.height)

        drawRect(
            brush =
                Brush.radialGradient(
                    colors = listOf(palette.voidCenter, palette.voidEdge),
                    center = center,
                    radius = maxRadius * 1.2f,
                ),
        )
        drawRect(
            brush =
                Brush.radialGradient(
                    colors = listOf(palette.topGlow, Color.Transparent),
                    center = Offset(centerX, 0f),
                    radius = maxRadius * 0.9f,
                ),
        )

        // Alive while it turns, and still so while it is held part of the way round.
        val alive = mayMove && (turn.isRunning || turn.value != 0f)
        val phase = if (alive) turn.value % 1f else 0f

        if (alive) {
            val driftRad = phase * NEBULA_ORBITS_PER_TURN * 360f * DEG_TO_RAD
            val orbitX = cos(driftRad) * size.width * 0.06f
            val orbitY = sin(driftRad) * size.height * 0.06f
            drawCircle(
                brush =
                    Brush.radialGradient(
                        colors = listOf(palette.nebulaA.copy(alpha = 0.08f), Color.Transparent),
                        center = Offset(centerX * 0.6f + orbitX, centerY * 0.7f + orbitY),
                        radius = maxRadius * 0.55f,
                    ),
                radius = maxRadius * 0.55f,
                center = Offset(centerX * 0.6f + orbitX, centerY * 0.7f + orbitY),
            )
            drawCircle(
                brush =
                    Brush.radialGradient(
                        colors = listOf(palette.nebulaB.copy(alpha = 0.06f), Color.Transparent),
                        center = Offset(centerX * 1.4f - orbitX, centerY * 1.25f - orbitY),
                        radius = maxRadius * 0.45f,
                    ),
                radius = maxRadius * 0.45f,
                center = Offset(centerX * 1.4f - orbitX, centerY * 1.25f - orbitY),
            )
        }

        val rotation = (if (allowParallax) parallaxRotationDegrees() else 0f) + phase * 360f
        rotate(degrees = rotation, pivot = center) {
            drawStars(stars, palette, center, maxRadius, twinkleAt(phase), alive)
        }
    }
}

/** The rounds the sky has turned. Holds where it is while [moves] is false. */
@Composable
private fun rememberSkyTurn(moves: Boolean): Animatable<Float, AnimationVector1D> {
    val turn = remember { Animatable(0f) }
    LaunchedEffect(moves) {
        // From where it stands, so a sky that was frozen goes on from its place.
        if (moves) turn.animateTo(turn.value + 1f, infiniteRepeatable(tween(SKY_TURN_MILLIS, easing = LinearEasing)))
    }
    return turn
}

/** The twinkle at [phase] of a turn: from 0 to 1 and back, [TWINKLES_PER_TURN] times per turn. */
private fun twinkleAt(phase: Float): Float = 1f - abs(1f - 2f * (phase * TWINKLES_PER_TURN % 1f))

private class CosmosPalette(
    val voidCenter: Color,
    val voidEdge: Color,
    val topGlow: Color,
    val star: Color,
    val accentA: Color,
    val accentB: Color,
    val nebulaA: Color,
    val nebulaB: Color,
)

private class CosmosStar(
    val cosAngle: Float,
    val sinAngle: Float,
    val radiusFraction: Float,
    val sizeFactor: Float,
    val alpha: Float,
    val kind: Int,
    val twinkleOffset: Float,
)

private fun generateStars(
    variant: CosmosVariant,
    sparse: Boolean,
): List<CosmosStar> {
    val baseCount =
        when (variant) {
            CosmosVariant.Home -> 140
            CosmosVariant.Panel -> 90
            CosmosVariant.Dialog -> 64
            CosmosVariant.Gate -> 120
        }
    val count = if (sparse) (baseCount * 0.4f).toInt() else baseCount
    val random = Random(42 + variant.ordinal)
    return List(count) { i ->
        val angle = random.nextFloat() * 360f * DEG_TO_RAD
        val radiusFraction = sqrt(random.nextFloat()) * 0.78f
        val kind =
            when {
                i % 10 == 0 -> 2
                i % 3 == 0 -> 1
                else -> 0
            }
        CosmosStar(
            cosAngle = cos(angle),
            sinAngle = sin(angle),
            radiusFraction = radiusFraction,
            sizeFactor =
                when (kind) {
                    2 -> 1.6f + random.nextFloat() * 0.8f
                    1 -> 1.0f + random.nextFloat() * 0.5f
                    else -> 0.5f + random.nextFloat() * 0.4f
                },
            alpha =
                when (kind) {
                    2 -> 0.95f
                    1 -> 0.55f
                    else -> 0.34f
                },
            kind = kind,
            twinkleOffset = random.nextFloat(),
        )
    }
}

private fun DrawScope.drawStars(
    stars: List<CosmosStar>,
    palette: CosmosPalette,
    center: Offset,
    maxRadius: Float,
    twinklePhase: Float,
    alive: Boolean,
) {
    val dustRadius = 1.dp.toPx()
    for (index in stars.indices) {
        val star = stars[index]
        val distance = star.radiusFraction * maxRadius
        val x = center.x + distance * star.cosAngle
        val y = center.y + distance * star.sinAngle
        val color =
            when (star.kind) {
                2 -> if (index % 2 == 0) palette.accentA else palette.accentB
                else -> palette.star
            }
        val alpha =
            if (alive && star.kind == 2) {
                val phase = (twinklePhase + star.twinkleOffset) % 1f
                star.alpha * (0.55f + 0.45f * phase)
            } else {
                star.alpha
            }
        drawCircle(
            color = color.copy(alpha = alpha),
            radius = dustRadius * star.sizeFactor,
            center = Offset(x, y),
        )
    }
}
