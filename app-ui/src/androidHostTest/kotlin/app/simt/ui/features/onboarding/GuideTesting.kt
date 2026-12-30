package app.simt.ui.features.onboarding

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp

/** A part of a test page: its key and where its 80×48 dp are. */
internal data class TestPart(
    val key: String,
    val x: Dp,
    val y: Dp,
)

internal val TOP = TestPart("top", 40.dp, 80.dp)
internal val MIDDLE = TestPart("middle", 200.dp, 250.dp)
internal val BOTTOM = TestPart("bottom", 100.dp, 560.dp)

internal val PAGE = Color(0xFF808080)

internal fun step(
    part: String,
    title: String = "About $part",
    text: String = "What $part does",
) = GuideStep(part, title, text)

/** A grey page with parts on it, and the guide over it. */
@Composable
internal fun GuidePage(
    parts: List<TestPart>,
    anchors: GuideAnchors,
    steps: List<GuideStep>?,
    onEnd: () -> Unit = {},
    page: Color = PAGE,
    onPage: () -> Unit = {},
) {
    Box(Modifier.fillMaxSize().background(page).clickable(onClick = onPage)) {
        parts.forEach { part ->
            Box(Modifier.offset(part.x, part.y).size(80.dp, 48.dp).guideAnchor(anchors, part.key))
        }
        if (steps != null) GuideOverlay(steps, anchors, onEnd)
    }
}
