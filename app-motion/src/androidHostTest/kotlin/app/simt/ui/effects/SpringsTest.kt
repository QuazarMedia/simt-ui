package app.simt.ui.effects

import androidx.compose.animation.core.AnimationVector1D
import androidx.compose.animation.core.SpringSpec
import androidx.compose.animation.core.VectorConverter
import androidx.compose.animation.core.VectorizedFiniteAnimationSpec
import org.junit.Assert.assertEquals
import org.junit.Test
import kotlin.math.floor

class SpringsTest {
    private class Published(
        val spec: SpringSpec<Float>,
        val dampingRatio: Float,
        val stiffness: Float,
        val settleMs: Int,
        val samples: DoubleArray,
    )

    // The seven springs and `springFixture` of living.json.
    private val published =
        listOf(
            Published(
                SimtSprings.snap(),
                0.86f,
                986.96f,
                279,
                doubleArrayOf(
                    0.0,
                    0.0747,
                    0.232704,
                    0.408932,
                    0.570337,
                    0.703337,
                    0.805312,
                    0.879148,
                    0.929939,
                    0.963142,
                    0.983661,
                    0.995485,
                    1.001649,
                    1.004331,
                    1.005018,
                    1.004675,
                    1.003893,
                    1.003008,
                    1.002192,
                    1.001517,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.smooth(),
                1f,
                438.65f,
                441,
                doubleArrayOf(
                    0.0,
                    0.078853,
                    0.236174,
                    0.403131,
                    0.551076,
                    0.671232,
                    0.763918,
                    0.833016,
                    0.883296,
                    0.919226,
                    0.944543,
                    0.962182,
                    0.974359,
                    0.982702,
                    0.988381,
                    0.992226,
                    0.994816,
                    0.996553,
                    0.997715,
                    0.998489,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.lift(),
                0.75f,
                322.27f,
                446,
                doubleArrayOf(
                    0.0,
                    0.065394,
                    0.212387,
                    0.386664,
                    0.555185,
                    0.700513,
                    0.81584,
                    0.900997,
                    0.959481,
                    0.996379,
                    1.01705,
                    1.026361,
                    1.028335,
                    1.026048,
                    1.021697,
                    1.016731,
                    1.012017,
                    1.008003,
                    1.004849,
                    1.002543,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.bouncy(),
                0.62f,
                194.96f,
                735,
                doubleArrayOf(
                    0.0,
                    0.105421,
                    0.331713,
                    0.578849,
                    0.789915,
                    0.941663,
                    1.033096,
                    1.07518,
                    1.083125,
                    1.071487,
                    1.051703,
                    1.031378,
                    1.01464,
                    1.002992,
                    0.996256,
                    0.993405,
                    0.993153,
                    0.994324,
                    0.996026,
                    0.997684,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.gentle(),
                1f,
                109.66f,
                882,
                doubleArrayOf(
                    0.0,
                    0.078853,
                    0.236174,
                    0.403131,
                    0.551076,
                    0.671232,
                    0.763918,
                    0.833016,
                    0.883296,
                    0.919226,
                    0.944543,
                    0.962182,
                    0.974359,
                    0.982702,
                    0.988381,
                    0.992226,
                    0.994816,
                    0.996553,
                    0.997715,
                    0.998489,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.crown(),
                0.8f,
                1218.47f,
                243,
                doubleArrayOf(
                    0.0,
                    0.071594,
                    0.227365,
                    0.405801,
                    0.572778,
                    0.712457,
                    0.820317,
                    0.898156,
                    0.95075,
                    0.983769,
                    1.002609,
                    1.011832,
                    1.014988,
                    1.014661,
                    1.012609,
                    1.009946,
                    1.007315,
                    1.005039,
                    1.003236,
                    1.001905,
                    1.0,
                ),
            ),
            Published(
                SimtSprings.aperture(),
                0.7f,
                157.91f,
                819,
                doubleArrayOf(
                    0.0,
                    0.103405,
                    0.31926,
                    0.549972,
                    0.745315,
                    0.887382,
                    0.977297,
                    1.025236,
                    1.043901,
                    1.044877,
                    1.037066,
                    1.026421,
                    1.016364,
                    1.00845,
                    1.003039,
                    0.999845,
                    0.99832,
                    0.997888,
                    0.998068,
                    0.998512,
                    1.0,
                ),
            ),
        )

    @Test
    fun springsCarryThePublishedValues() {
        published.forEach {
            assertEquals(it.dampingRatio, it.spec.dampingRatio, 0f)
            assertEquals(it.stiffness, it.spec.stiffness, 0f)
        }
        assertEquals(0.5f, SimtSprings.snap(0.5f).visibilityThreshold)
    }

    @Test
    fun springCurvesMatchThePublishedFixture() {
        published.forEach { spring ->
            val vectorized = spring.spec.vectorize(Float.VectorConverter)
            // The last sample is set to 1 in the fixture, not computed.
            for (index in 0 until spring.samples.lastIndex) {
                val millis = spring.settleMs * index / 20.0
                // Compose evaluates a spring at whole milliseconds.
                val before = vectorized.valueAt(floor(millis).toLong())
                val after = vectorized.valueAt(floor(millis).toLong() + 1)
                val value = before + (after - before) * (millis - floor(millis))
                assertEquals("stiffness ${spring.stiffness}, sample $index", spring.samples[index], value, 3e-4)
            }
        }
    }

    @Test
    fun motionTokensCarryThePublishedValues() {
        assertEquals(500, SimtMotion.SLOW)
        // cubic-bezier(0.2, 0, 0.2, 1) at half its time.
        assertEquals(0.8f, SimtMotion.StandardEasing.transform(0.5f), 0.1f)
        assertEquals(0f, SimtMotion.StandardEasing.transform(0f), 0f)
        assertEquals(1f, SimtMotion.StandardEasing.transform(1f), 0f)
    }

    private fun VectorizedFiniteAnimationSpec<AnimationVector1D>.valueAt(millis: Long): Double = getValueFromNanos(millis * 1_000_000, AnimationVector1D(0f), AnimationVector1D(1f), AnimationVector1D(0f)).value.toDouble()
}
