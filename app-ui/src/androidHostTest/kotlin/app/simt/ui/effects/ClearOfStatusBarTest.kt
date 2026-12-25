package app.simt.ui.effects

import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntRect
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.LayoutDirection
import androidx.compose.ui.window.PopupPositionProvider
import kotlin.test.Test
import kotlin.test.assertEquals

class ClearOfStatusBarTest {
    private fun at(place: (IntRect, IntSize) -> Int) =
        object : PopupPositionProvider {
            override fun calculatePosition(
                anchorBounds: IntRect,
                windowSize: IntSize,
                layoutDirection: LayoutDirection,
                popupContentSize: IntSize,
            ) = IntOffset(0, place(anchorBounds, popupContentSize))
        }

    private val provider = ClearOfStatusBar(at { anchor, size -> anchor.top - size.height }, at { anchor, _ -> anchor.bottom }, statusBar = 60)

    private fun yFor(top: Int) = provider.calculatePosition(IntRect(0, top, 100, top + 100), IntSize(1000, 2000), LayoutDirection.Ltr, IntSize(200, 80)).y

    @Test
    fun `a tooltip that would lie on the status bar opens below its button`() = assertEquals(200, yFor(top = 100))

    @Test
    fun `one with room stays above`() = assertEquals(60, yFor(top = 140))
}
