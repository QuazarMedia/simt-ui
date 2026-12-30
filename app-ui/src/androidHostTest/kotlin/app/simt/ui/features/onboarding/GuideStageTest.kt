package app.simt.ui.features.onboarding

import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.RoundRect
import androidx.compose.ui.geometry.Size
import app.simt.ui.components.SurfaceMotion
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Test

class GuideStageTest {
    private val stage = GuideStage().apply { overlay = Size(400f, 800f) }

    private fun rest(y: Float) =
        GuidePose(
            light = RoundRect(Rect(100f, y, 200f, y + 50f), CornerRadius(20f)),
            veil = 1f,
            cover = 0f,
            star = Offset(150f, y + 70f),
            angle = 0f,
            card = Rect(20f, y + 90f, 380f, y + 250f),
            cardAlpha = 1f,
        )

    private fun pose(motion: SurfaceMotion = SurfaceMotion.TRAVEL) = checkNotNull(stage.pose(motion))

    private suspend fun arriveAt(
        step: Int,
        y: Float,
        motion: SurfaceMotion = SurfaceMotion.TRAVEL,
    ) {
        stage.aim(step, motion)
        stage.rest = rest(y)
        stage.progress.snapTo(1f)
    }

    @Test
    fun anInterruptedFlightGoesOnFromWhereItIs() =
        runTest {
            arriveAt(0, 100f)
            arriveAt(1, 500f)
            stage.progress.snapTo(0.3f)
            val before = pose()
            assertNotEquals(rest(500f).light, before.light)

            stage.aim(2, SurfaceMotion.TRAVEL)
            stage.rest = rest(300f)

            val after = pose()
            assertEquals(before.light, after.light)
            assertEquals(before.star, after.star)
            assertEquals(before.angle, after.angle, 0.01f)
            assertEquals(before.card, after.card)
            assertEquals(before.cardAlpha, after.cardAlpha, 0.01f)
        }

    @Test
    fun theCardChangesPlaceAtTheHalfAndTheStarFliesAnArc() =
        runTest {
            arriveAt(0, 100f)
            arriveAt(1, 500f)

            stage.progress.snapTo(0.49f)
            assertEquals(rest(100f).card, pose().card)
            stage.progress.snapTo(0.5f)
            assertEquals(rest(500f).card, pose().card)
            assertEquals(0f, pose().cardAlpha, 0.01f)
            // 12 % of the way, at right angles to it.
            assertEquals(150f + 48f, pose().star.x, 0.1f)
            assertEquals(370f, pose().star.y, 0.1f)
        }

    @Test
    fun withoutTravelEverythingJumpsAtTheHalfUnderTheVeil() =
        runTest {
            arriveAt(0, 100f, SurfaceMotion.FADE)
            arriveAt(1, 500f, SurfaceMotion.FADE)

            stage.progress.snapTo(0.25f)
            assertEquals(rest(100f).light, pose(SurfaceMotion.FADE).light)
            assertEquals(0.5f, pose(SurfaceMotion.FADE).cover, 0.01f)
            stage.progress.snapTo(0.5f)
            assertEquals(rest(500f).light, pose(SurfaceMotion.FADE).light)
            assertEquals(1f, pose(SurfaceMotion.FADE).cover, 0.01f)
        }

    @Test
    fun withoutMotionAStepIsThereAtOnce() =
        runTest {
            arriveAt(0, 100f, SurfaceMotion.NONE)

            stage.aim(1, SurfaceMotion.NONE)
            stage.rest = rest(500f)

            assertEquals(rest(500f), pose(SurfaceMotion.NONE))
            assertEquals(1, stage.words)
            assertEquals(0, stage.flight)
        }
}
