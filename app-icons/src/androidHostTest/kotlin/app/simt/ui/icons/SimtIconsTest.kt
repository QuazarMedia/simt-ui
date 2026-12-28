package app.simt.ui.icons

import androidx.compose.ui.graphics.PathFillType
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.graphics.vector.VectorPath
import androidx.compose.ui.unit.dp
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotSame
import org.junit.Assert.assertSame
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode

private val ImageVector.paths get() = root.map { it as VectorPath }
private val ImageVector.strokes get() = paths.filter { it.stroke != null }

internal fun drawings(holder: Any): Map<String, ImageVector> =
    holder.javaClass.declaredMethods
        .filter { it.returnType == ImageVector::class.java }
        .associate { it.name.removePrefix("get") to it.invoke(holder) as ImageVector }

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtIconsTest {
    private val states = listOf(SimtIcons, SimtIcons.Selected, SimtIcons.Status, SimtIcons.StatusSelected).map(::drawings)

    @Test
    fun everyStateHoldsTheSameIconsAndEachOneBuildsInsideTheGrid() {
        val names = states.first().keys
        assertTrue(names.size > 200)
        states.forEach { state ->
            assertEquals(names, state.keys)
            state.forEach { (name, icon) ->
                assertEquals(24.dp, icon.defaultWidth)
                assertEquals(24.dp, icon.defaultHeight)
                assertEquals(24f, icon.viewportWidth)
                assertEquals(24f, icon.viewportHeight)
                assertTrue(icon.name, icon.name.startsWith("SimtIcons.") && icon.name.endsWith(".$name"))
                assertTrue(name, icon.paths.isNotEmpty())
                icon.paths.forEach { path ->
                    val bounds = PathParser().addPathNodes(path.pathData).toPath().getBounds()
                    assertTrue("$name $bounds", bounds.left >= 0.8f && bounds.top >= 0.8f && bounds.right <= 23.2f && bounds.bottom <= 23.2f)
                }
            }
        }
    }

    @Test
    fun aLineIsRoundLightAndUnfilled() {
        val line = SimtIcons.ArrowLeft.strokes.single()
        assertEquals(1.25f, line.strokeLineWidth)
        assertEquals(StrokeCap.Round, line.strokeLineCap)
        assertEquals(StrokeJoin.Round, line.strokeLineJoin)
        assertEquals(null, line.fill)
        assertEquals("SimtIcons.ArrowLeft", SimtIcons.ArrowLeft.name)
    }

    @Test
    fun theSelectedDrawingAddsATintWithoutALine() {
        assertTrue(SimtIcons.Star.paths.none { it.fill != null })
        val tint = SimtIcons.Selected.Star.paths.first()
        assertEquals(0.18f, tint.fillAlpha)
        assertEquals(null, tint.stroke)
        assertEquals(PathFillType.NonZero, tint.pathFillType)
    }

    @Test
    fun aDotIsSolid() {
        val dot = SimtIcons.Alert.paths.single { it.fill != null }
        assertEquals(1f, dot.fillAlpha)
        assertEquals(null, dot.stroke)
    }

    @Test
    fun onlyAnIconThatPointsSomewhereMirrors() {
        states.forEach { state ->
            assertTrue(state.getValue("Send").autoMirror)
            assertFalse(state.getValue("Bell").autoMirror)
        }
    }

    @Test
    fun anIconIsBuiltOnceAndASelectionThatLooksTheSameIsTheIconItself() {
        assertSame(SimtIcons.Bell, SimtIcons.Bell)
        assertSame(SimtIcons.Status.Bell, SimtIcons.Status.Bell)
        assertNotSame(SimtIcons.Bell, SimtIcons.Selected.Bell)
        assertSame(SimtIcons.ArrowLeft, SimtIcons.Selected.ArrowLeft)
    }

    @Test
    fun belowTwentyOnlyTheLineOfASimtIconGrows() {
        val icon = SimtIcons.Selected.Send
        assertSame(icon, icon.forIconSize(20.dp))
        assertSame(icon, icon.forIconSize(24.dp))
        val small = icon.forIconSize(19.dp)
        assertEquals(listOf(1.65f), small.strokes.map { it.strokeLineWidth })
        assertEquals(icon.paths.map { it.pathData }, small.paths.map { it.pathData })
        assertEquals(icon.paths.map { it.fillAlpha }, small.paths.map { it.fillAlpha })
        assertEquals(icon.paths.map { it.strokeLineCap to it.strokeLineJoin }, small.paths.map { it.strokeLineCap to it.strokeLineJoin })
        assertEquals(icon.name, small.name)
        assertEquals(icon.autoMirror, small.autoMirror)
        assertSame(small, icon.forIconSize(16.dp))
        assertSame(small, small.forIconSize(16.dp))
        assertSame(small, icon.forIconSize(16.dp))
    }

    @Test
    fun aForeignVectorStaysAsItIs() {
        val foreign =
            ImageVector
                .Builder("Outlined.Send", 24.dp, 24.dp, 24f, 24f)
                .apply { addPath(SimtIcons.Send.paths.first().pathData, stroke = SimtIcons.Send.strokes.single().stroke, strokeLineWidth = 1.25f) }
                .build()
        assertSame(foreign, foreign.forIconSize(12.dp))
    }
}
