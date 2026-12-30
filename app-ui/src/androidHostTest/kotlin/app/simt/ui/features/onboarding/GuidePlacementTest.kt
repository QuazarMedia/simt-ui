package app.simt.ui.features.onboarding

import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import kotlin.math.abs

private const val EPSILON = 0.01f

class GuidePlacementTest {
    private val metrics = GuideMetrics(gap = 40f, minimum = Size(200f, 160f), corner = 16f)
    private val portrait = Size(411f, 914f)
    private val portraitArea = Rect(16f, 40f, 395f, 874f)
    private val landscape = Size(914f, 411f)
    private val landscapeArea = Rect(40f, 16f, 874f, 395f)
    private val wanted = Size(360f, 200f)

    private fun place(
        light: Rect,
        size: Size = wanted,
        overlay: Size = portrait,
        area: Rect = portraitArea,
    ) = placeGuide(overlay, area, light, size, metrics)

    @Test
    fun aPortraitCardGoesBelowCentredWithTheStarBetweenPointingUp() {
        val placement = place(Rect(150f, 100f, 250f, 160f))

        assertEquals(GuideSide.BELOW, placement.side)
        assertEquals(Rect(20f, 200f, 380f, 400f), placement.card)
        assertEquals(Offset(200f, 180f), placement.star)
        assertEquals(0f, placement.side.angle, EPSILON)
    }

    @Test
    fun aCardGoesAboveALightThatIsLowWithTheStarPointingDown() {
        val placement = place(Rect(150f, 780f, 250f, 840f))

        assertEquals(GuideSide.ABOVE, placement.side)
        assertEquals(740f, placement.card.bottom, EPSILON)
        assertEquals(Offset(200f, 760f), placement.star)
        assertEquals(180f, placement.side.angle, EPSILON)
    }

    @Test
    fun aPortraitCardGoesBesideALightThatIsTall() {
        val placement = place(Rect(16f, 100f, 120f, 850f), Size(230f, 200f))

        assertEquals(GuideSide.RIGHT, placement.side)
        assertEquals(160f, placement.card.left, EPSILON)
        assertEquals(Offset(140f, 475f), placement.star)
        assertEquals(-90f, placement.side.angle, EPSILON)
    }

    @Test
    fun aLandscapeCardGoesToTheSideWithMoreRoom() {
        val atStart = place(Rect(100f, 100f, 200f, 160f), Size(300f, 200f), landscape, landscapeArea)
        val atEnd = place(Rect(700f, 100f, 800f, 160f), Size(300f, 200f), landscape, landscapeArea)

        assertEquals(GuideSide.RIGHT, atStart.side)
        assertEquals(GuideSide.LEFT, atEnd.side)
        assertEquals(660f, atEnd.card.right, EPSILON)
        assertEquals(680f, atEnd.star.x, EPSILON)
        assertEquals(90f, atEnd.side.angle, EPSILON)
    }

    @Test
    fun theStarStaysOnTheStraightEdgeOfTheCard() {
        val placement = place(Rect(0f, 100f, 10f, 160f))

        assertEquals(placement.card.left + 16f, placement.star.x, EPSILON)
    }

    @Test
    fun aTooLargeCardIsLimitedToTheSideWithTheMostRoom() {
        val light = Rect(150f, 300f, 250f, 360f)

        val placement = place(light, Size(360f, 900f))

        assertEquals(GuideSide.BELOW, placement.side)
        assertEquals(400f, placement.card.top, EPSILON)
        assertEquals(portraitArea.bottom, placement.card.bottom, EPSILON)
    }

    @Test
    fun aLightThatLeavesNoSideIsCoveredAsLittleAsPossibleBySixtyPercentAtMost() {
        val light = Rect(16f, 40f, 395f, 800f)

        val placement = place(light, Size(360f, 900f))

        assertEquals(GuideSide.BELOW, placement.side)
        assertEquals(portraitArea.bottom, placement.card.bottom, EPSILON)
        assertEquals(portraitArea.height * 0.6f, placement.card.height, EPSILON)
        assertEquals(placement.card.top, placement.star.y, EPSILON)

        val atTop = place(Rect(16f, 110f, 395f, 874f), Size(360f, 900f))
        assertEquals(GuideSide.ABOVE, atTop.side)
        assertEquals(portraitArea.top, atTop.card.top, EPSILON)
    }

    @Test
    fun theCardStaysInTheSafeAreaAndOffALightItFitsBeside() {
        var fitted = 0
        for ((overlay, area) in listOf(portrait to portraitArea, landscape to landscapeArea)) {
            for (x in 0..10) {
                for (y in 0..10) {
                    for (size in listOf(10f, 60f, 200f)) {
                        val left = x * (overlay.width - size) / 10f
                        val top = y * (overlay.height - size) / 10f
                        val light = Rect(left, top, left + size, top + size)
                        val placement = place(light, Size(240f, 150f), overlay, area)
                        val card = placement.card
                        val message = "$overlay $light $placement"

                        assertTrue(message, card.left >= area.left - EPSILON && card.right <= area.right + EPSILON)
                        assertTrue(message, card.top >= area.top - EPSILON && card.bottom <= area.bottom + EPSILON)
                        val both = card.intersect(light)
                        if (abs(card.width - 240f) < EPSILON && abs(card.height - 150f) < EPSILON && !(both.width > 0f && both.height > 0f)) {
                            fitted++
                            val between =
                                when (placement.side) {
                                    GuideSide.BELOW -> placement.star.y > light.bottom && placement.star.y < card.top
                                    GuideSide.ABOVE -> placement.star.y < light.top && placement.star.y > card.bottom
                                    GuideSide.LEFT -> placement.star.x < light.left && placement.star.x > card.right
                                    GuideSide.RIGHT -> placement.star.x > light.right && placement.star.x < card.left
                                }
                            assertTrue(message, between)
                        } else {
                            assertTrue("fits nowhere: $message", size >= 60f)
                        }
                    }
                }
            }
        }
        assertTrue("$fitted", fitted > 600)
    }

    @Test
    fun theLightIsPaddedCutToTheOverlayAndRounded() {
        val light = guideLight(Rect(0f, 100f, 100f, 148f), portrait, isRound = false, padding = 8f, edge = 4f, corner = 20f)
        val round = guideLight(Rect(100f, 100f, 148f, 148f), portrait, isRound = true, padding = 8f, edge = 4f, corner = 20f)
        val low = guideLight(Rect(100f, 100f, 300f, 110f), portrait, isRound = false, padding = 8f, edge = 4f, corner = 20f)

        assertEquals(listOf(4f, 92f, 108f, 156f), listOf(light.left, light.top, light.right, light.bottom))
        assertEquals(20f, light.topLeftCornerRadius.x, EPSILON)
        assertEquals(32f, round.topLeftCornerRadius.x, EPSILON)
        assertEquals(13f, low.topLeftCornerRadius.x, EPSILON)
    }
}
