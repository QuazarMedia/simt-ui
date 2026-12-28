package app.simt.ui.icons

import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.drawable.Drawable
import android.view.View
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.draw.paint
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.asAndroidBitmap
import androidx.compose.ui.graphics.vector.rememberVectorPainter
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.Layout
import androidx.compose.ui.platform.LocalLayoutDirection
import androidx.compose.ui.platform.testTag
import androidx.compose.ui.test.ExperimentalTestApi
import androidx.compose.ui.test.captureToImage
import androidx.compose.ui.test.junit4.v2.createComposeRule
import androidx.compose.ui.test.onNodeWithTag
import androidx.compose.ui.unit.LayoutDirection
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import kotlin.math.abs
import android.graphics.Color as AndroidColor

private const val SIDE = 96

// Edge pixels differ by less than half between the two renderers. A wrong line,
// dot or mirror differs by more than half on far more pixels than these.
private const val STRAY_PIXELS = 8

/** Every drawable, by the name of the property that holds the same icon. */
private fun drawableIds(): Map<String, Int> =
    R.drawable::class.java.fields.associate { field ->
        val words = field.name.removePrefix("simt_").split('_')
        words.joinToString("") { it.replaceFirstChar(Char::uppercase) } to field.getInt(null)
    }

private fun drawable(id: Int): Drawable = RuntimeEnvironment.getApplication().getDrawable(id)!!

private fun Drawable.render(direction: LayoutDirection): Bitmap {
    val bitmap = Bitmap.createBitmap(SIDE, SIDE, Bitmap.Config.ARGB_8888)
    val canvas = Canvas(bitmap)
    canvas.drawColor(AndroidColor.WHITE)
    layoutDirection = if (direction == LayoutDirection.Rtl) View.LAYOUT_DIRECTION_RTL else View.LAYOUT_DIRECTION_LTR
    setBounds(0, 0, SIDE, SIDE)
    draw(canvas)
    return bitmap
}

private fun differingPixels(
    one: Bitmap,
    other: Bitmap,
): Int =
    (0 until SIDE).sumOf { x ->
        (0 until SIDE).count { y -> abs(AndroidColor.red(one.getPixel(x, y)) - AndroidColor.red(other.getPixel(x, y))) > 128 }
    }

@OptIn(ExperimentalTestApi::class)
@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36], qualifiers = "xhdpi")
@GraphicsMode(GraphicsMode.Mode.NATIVE)
class SimtDrawablesTest {
    @get:Rule
    val compose = createComposeRule()

    @Test
    fun thereIsOneDrawableOf24DpForEveryIcon() {
        val drawables = drawableIds()
        assertEquals(drawings(SimtIcons).keys, drawables.keys)
        val side = (24 * RuntimeEnvironment.getApplication().resources.displayMetrics.density).toInt()
        assertEquals(48, side)
        drawables.forEach { (name, id) ->
            val drawable = drawable(id)
            assertEquals(name, side to side, drawable.intrinsicWidth to drawable.intrinsicHeight)
        }
    }

    @Test
    fun eachDrawableDrawsWhatItsVectorDraws() {
        val vectors = drawings(SimtIcons)
        var name by mutableStateOf(vectors.keys.first())
        var direction by mutableStateOf(LayoutDirection.Ltr)
        compose.setContent {
            CompositionLocalProvider(LocalLayoutDirection provides direction) {
                val painter = rememberVectorPainter(vectors.getValue(name))
                Layout(
                    modifier =
                        Modifier
                            .testTag("icon")
                            .drawBehind { drawRect(Color.White) }
                            .paint(painter, contentScale = ContentScale.Fit),
                ) { _, _ -> layout(SIDE, SIDE) {} }
            }
        }
        val drawables = drawableIds()
        val differing = mutableListOf<String>()
        LayoutDirection.entries.forEach { next ->
            vectors.keys.forEach { icon ->
                name = icon
                direction = next
                val vector = compose.onNodeWithTag("icon").captureToImage().asAndroidBitmap()
                val pixels = differingPixels(vector, drawable(drawables.getValue(icon)).render(next))
                if (pixels > STRAY_PIXELS) differing += "$icon $next $pixels"
            }
        }
        assertTrue(differing.toString(), differing.isEmpty())
    }
}
