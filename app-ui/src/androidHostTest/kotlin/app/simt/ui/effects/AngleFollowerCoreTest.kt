package app.simt.ui.effects

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

class AngleFollowerCoreTest {
    private fun core(initial: Float = 0f) = AngleFollowerCore(initial, maxLagMillis = 50)

    private fun AngleFollowerCore.run(
        seconds: Double,
        hz: Int = 120,
    ) {
        repeat((seconds * hz).toInt()) { advance(1.0 / hz) }
    }

    @Test
    fun crossesNorthTheShortWayBothWays() {
        val core = core(359f)
        core.follow(0f)
        assertEquals(360.0, core.target, 1e-9)
        core.run(1.0)
        assertEquals(360.0, core.position, 0.0)

        core.follow(359f)
        assertEquals(359.0, core.target, 1e-9)
        core.run(1.0)
        assertEquals(359.0, core.position, 0.0)
    }

    @Test
    fun stepsLandWithoutPassing() {
        for ((sample, expected) in listOf(90f to 90.0, 180f to 180.0, 270f to -90.0, -180f to 180.0)) {
            val core = core()
            core.follow(sample)
            var previous = 0.0
            repeat(120) {
                core.advance(1.0 / 120)
                assertTrue(abs(core.position) >= abs(previous))
                assertTrue(abs(core.position) <= abs(expected))
                previous = core.position
            }
            assertEquals("step to $sample", expected, core.position, 0.0)
            assertTrue(core.isAsleep)
        }
    }

    @Test
    fun aSteadyTurnStaysWithinTheLagAndMovesEveryFrame() {
        for (sampleMs in listOf(33, 16, 5)) {
            for (hz in listOf(60, 120)) {
                val core = core()
                val frameMs = 1000.0 / hz
                var frame = 1
                var sample = 1
                var previous = 0.0
                while (frame * frameMs < 3000) {
                    val now = frame * frameMs
                    while (sample * sampleMs <= now) {
                        core.follow((0.09 * sample * sampleMs % 360).toFloat())
                        sample++
                    }
                    core.advance(frameMs / 1000)
                    if (now > 500) {
                        val lagMs = now - core.position / 0.09
                        assertTrue("$sampleMs ms at $hz Hz lags $lagMs ms", lagMs <= 50 + sampleMs + 0.01)
                        assertTrue("$sampleMs ms at $hz Hz stands still", core.position > previous)
                        assertTrue(core.position <= core.target)
                    }
                    previous = core.position
                    frame++
                }
                core.run(1.0, hz)
                assertEquals(core.target, core.position, 0.0)
            }
        }
    }

    @Test
    fun noOvershootAfterAFastTurnStops() {
        val core = core()
        for (sample in 1..100) {
            core.follow((sample * 12 % 360).toFloat())
            core.advance(1.0 / 60)
        }
        repeat(120) {
            core.advance(1.0 / 120)
            assertTrue(core.position <= core.target)
        }
        assertEquals(1200.0, core.position, 1e-9)
        assertTrue(core.isAsleep)
    }

    @Test
    fun theTargetTurningBackDoesNotKick() {
        val core = core()
        for (millis in 1..500) {
            core.follow(0.09f * millis)
            core.advance(0.001)
        }
        val speed = core.velocity
        // Back, to just ahead of where the follower is.
        core.follow((core.position + 0.5).toFloat())
        core.advance(0.001)
        assertTrue("speed $speed became ${core.velocity}", abs(core.velocity - speed) < 25)

        var previous = core.velocity
        repeat(1000) {
            core.advance(0.001)
            if (!core.isAsleep) {
                assertTrue(abs(core.velocity - previous) < 25)
                previous = core.velocity
            }
        }
        assertEquals(core.target, core.position, 0.0)
    }

    @Test
    fun thePathDoesNotDependOnTheFrameRate() {
        val positions =
            listOf(1, 6, 9, 12).map { frames ->
                val core = core()
                core.follow(90f)
                repeat(frames) { core.advance(0.1 / frames) }
                core.position
            }
        positions.forEach { assertEquals(positions.first(), it, 1e-9) }
        assertTrue(positions.first() in 45.0..89.0)
    }

    @Test
    fun aLongGapBetweenFramesLands() {
        val core = core()
        core.follow(90f)
        core.advance(0.3)
        assertEquals(90.0, core.position, 0.0)
        assertTrue(core.isAsleep)
    }

    @Test
    fun badSamplesAreIgnored() {
        val core = core(10f)
        listOf(Float.NaN, Float.POSITIVE_INFINITY, Float.NEGATIVE_INFINITY).forEach {
            core.follow(it)
            core.snapTo(it)
        }
        assertEquals(10.0, core.target, 0.0)
        assertEquals(10.0, core.position, 0.0)
        assertTrue(core.isAsleep)
        assertEquals(0.0, AngleFollowerCore(Float.NaN, 50).position, 0.0)
    }

    @Test
    fun smallNoiseAtRestDoesNotWakeButIsKept() {
        val core = core()
        core.follow(0.08f)
        assertTrue(core.isAsleep)
        assertEquals(0.08, core.target, 1e-6)
        assertEquals(0.0, core.position, 0.0)

        core.follow(0.12f)
        assertFalse(core.isAsleep)
        core.run(1.0)
        assertEquals(core.target, core.position, 0.0)
    }

    @Test
    fun aShakingSampleComesToRestAndASlowTurnDoesNot() {
        val shaking = core()
        shaking.follow(20f)
        repeat(240) { frame ->
            shaking.follow(if (frame % 2 == 0) 20.06f else 19.94f)
            shaking.advance(1.0 / 120)
        }
        assertTrue(shaking.isAsleep)
        assertEquals(20.0, shaking.position, 0.1)
        assertEquals(0.0, shaking.velocity, 0.0)

        val turning = core()
        repeat(480) { frame ->
            turning.follow(frame / 120f)
            turning.advance(1.0 / 120)
            if (frame > 60) assertFalse("rests at frame $frame", turning.isAsleep)
        }
    }

    @Test
    fun withoutMotionNoiseDoesNotMoveItAndARealTurnLandsAtOnce() {
        val core = core(10f)
        core.snaps = true
        listOf(10.03f, 9.95f, 10.09f).forEach { sample ->
            core.follow(sample)
            assertEquals(10.0, core.position, 0.0)
            assertEquals(sample.toDouble(), core.target, 1e-5)
        }

        core.follow(10.4f)
        assertEquals(10.4, core.position, 1e-5)
        assertTrue(core.isAsleep)
    }

    @Test
    fun aThousandTurnsStayExact() {
        val core = core()
        for (step in 1..36_000) {
            core.follow((step * 10 % 360).toFloat() + 0.25f)
            core.advance(1.0 / 60)
        }
        assertEquals(360_000.25, core.target, 1e-6)

        core.run(1.0)
        // At rest the whole turns are dropped, so the drawn Float is fine again.
        assertEquals(0.25, core.position, 1e-6)
        assertEquals(core.position, core.target, 0.0)
    }

    @Test
    fun aLargeStepCanLandAtOnce() {
        val core = core()
        core.landsAboveStep = 30.0
        core.follow(30f)
        assertFalse(core.isAsleep)
        assertEquals(0.0, core.position, 0.0)
        core.follow(61f)
        assertEquals(61.0, core.position, 0.0)
        assertTrue(core.isAsleep)
    }
}
