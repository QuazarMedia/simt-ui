package app.simt.ui.effects

import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.MonotonicFrameClock
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.junit4.v2.createComposeRule
import kotlinx.coroutines.ExperimentalCoroutinesApi
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runCurrent
import kotlinx.coroutines.test.runTest
import kotlinx.coroutines.withContext
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import kotlin.coroutines.Continuation
import kotlin.coroutines.resume
import kotlin.coroutines.suspendCoroutine

@OptIn(ExperimentalTestApi::class, ExperimentalCoroutinesApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class AngleFollowerTest {
    @get:Rule
    val compose = createComposeRule()

    /** A display that only gives a frame when asked to, so that frame requests can be counted. */
    private class ManualFrames : MonotonicFrameClock {
        private var waiting: Pair<Continuation<Any?>, (Long) -> Any?>? = null
        private var nanos = 0L
        val isAskedFor: Boolean get() = waiting != null

        @Suppress("UNCHECKED_CAST")
        override suspend fun <R> withFrameNanos(onFrame: (Long) -> R): R = suspendCoroutine<Any?> { waiting = it to onFrame } as R

        fun frame() {
            val (continuation, onFrame) = checkNotNull(waiting)
            waiting = null
            nanos += 16_000_000
            continuation.resume(onFrame(nanos))
        }
    }

    @Test
    fun framesAreTakenOnlyWhileThereIsAWayToGo() =
        runTest {
            val frames = ManualFrames()
            val follower = AngleFollower(AngleFollowerCore(0f, 50))
            val job = launch { withContext(frames) { follower.run() } }

            fun settle(): Int {
                var count = 0
                runCurrent()
                while (frames.isAskedFor && count < 200) {
                    frames.frame()
                    runCurrent()
                    count++
                }
                return count
            }

            assertEquals(0, settle())
            follower.follow(0.05f)
            assertEquals(0, settle())
            follower.follow(90f)
            assertTrue(settle() in 2..60)
            assertEquals(90f, follower.degrees, 0f)
            follower.follow(45f)
            assertTrue(settle() in 2..60)
            assertEquals(45f, follower.degrees, 0f)

            follower.follow(135f)
            runCurrent()
            frames.frame()
            runCurrent()
            frames.frame()
            runCurrent()
            assertTrue(follower.degrees > 45f && follower.degrees < 135f)
            follower.snapTo(200f)
            assertEquals(200f, follower.degrees, 0f)
            assertEquals(200f, follower.targetDegrees, 0f)
            assertEquals(1, settle())
            assertEquals(200f, follower.degrees, 0f)
            job.cancel()
        }

    @Test
    fun followsOnTheDisplayClockThenRests() {
        lateinit var follower: AngleFollower
        compose.mainClock.autoAdvance = false
        compose.setContent { follower = rememberAngleFollower(initialDegrees = 350f) }
        compose.mainClock.advanceTimeByFrame()

        compose.runOnUiThread { follower.follow(80f) }
        compose.mainClock.advanceTimeBy(48)
        assertTrue("at ${follower.degrees}", follower.degrees > 350f && follower.degrees < 440f)
        assertEquals(440f, follower.targetDegrees, 0f)
        compose.mainClock.advanceTimeBy(1_000)
        assertEquals(440f, follower.degrees, 0f)

        // A loop that kept taking frames would never let this return.
        compose.mainClock.autoAdvance = true
        compose.waitForIdle()
    }

    @Test
    fun goesAtOnceWithMotionOffAndWhenItIsTurnedOffMidWay() {
        var motion by mutableStateOf(true)
        lateinit var follower: AngleFollower
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalUiMotionEnabled provides motion) {
                follower = rememberAngleFollower(initialDegrees = 0f)
            }
        }
        compose.mainClock.advanceTimeByFrame()
        compose.runOnUiThread { follower.follow(90f) }
        compose.mainClock.advanceTimeBy(48)

        compose.runOnUiThread { motion = false }
        compose.mainClock.advanceTimeBy(48)
        assertEquals(90f, follower.degrees, 0f)
        compose.runOnUiThread { follower.follow(180f) }
        assertEquals(180f, follower.degrees, 0f)
    }

    @Test
    fun goesAtOnceOnTheStaticTier() {
        lateinit var follower: AngleFollower
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides CosmosTier.STATIC) {
                follower = rememberAngleFollower(initialDegrees = 0f)
            }
        }
        compose.runOnIdle {
            follower.follow(90f)
            assertEquals(90f, follower.degrees, 0f)
        }
    }

    @Test
    fun theReducedTierFollowsSmallStepsAndLandsLargeOnes() {
        lateinit var follower: AngleFollower
        compose.mainClock.autoAdvance = false
        compose.setContent {
            CompositionLocalProvider(LocalCosmosTier provides CosmosTier.REDUCED) {
                follower = rememberAngleFollower(initialDegrees = 0f)
            }
        }
        compose.mainClock.advanceTimeByFrame()

        compose.runOnUiThread { follower.follow(20f) }
        assertEquals(0f, follower.degrees, 0f)
        compose.mainClock.advanceTimeBy(1_000)
        assertEquals(20f, follower.degrees, 0f)
        compose.runOnUiThread { follower.follow(90f) }
        assertEquals(90f, follower.degrees, 0f)
    }
}
