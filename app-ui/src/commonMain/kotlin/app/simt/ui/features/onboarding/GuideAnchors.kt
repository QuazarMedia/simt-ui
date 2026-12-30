package app.simt.ui.features.onboarding

import androidx.compose.runtime.Immutable
import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateMapOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.Modifier
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.boundsInWindow
import androidx.compose.ui.node.GlobalPositionAwareModifierNode
import androidx.compose.ui.node.ModifierNodeElement
import androidx.compose.ui.platform.InspectorInfo

/**
 * One step of a guide: the part it shows, and what the card says about it.
 *
 * @param part The key the part was given with [guideAnchor].
 * @param title The short headline of the card.
 * @param text The one thing the card says about the part.
 * @param isRound Whether the light on the part is round, as for a round button.
 */
@Immutable
public class GuideStep(
    public val part: Any,
    public val title: String,
    public val text: String,
    public val isRound: Boolean = false,
)

/** Where the parts of a screen are that a guide can show. Fill it with [guideAnchor]. */
@Stable
public class GuideAnchors {
    private val nodes = mutableStateMapOf<Any, GuideAnchorNode>()

    internal fun node(part: Any): GuideAnchorNode? = nodes[part]

    internal fun add(node: GuideAnchorNode) {
        nodes[node.part] = node
    }

    internal fun remove(node: GuideAnchorNode) {
        if (nodes[node.part] === node) nodes.remove(node.part)
    }
}

/** Tells [anchors] where this [part] is. */
public fun Modifier.guideAnchor(
    anchors: GuideAnchors,
    part: Any,
): Modifier = then(GuideAnchorElement(anchors, part))

private data class GuideAnchorElement(
    private val anchors: GuideAnchors,
    private val part: Any,
) : ModifierNodeElement<GuideAnchorNode>() {
    override fun create() = GuideAnchorNode(anchors, part)

    override fun update(node: GuideAnchorNode) = node.moveTo(anchors, part)

    override fun InspectorInfo.inspectableProperties() {
        name = "guideAnchor"
        properties["part"] = part
    }
}

internal class GuideAnchorNode(
    private var anchors: GuideAnchors,
    var part: Any,
) : Modifier.Node(),
    GlobalPositionAwareModifierNode {
    /** In the window, empty while the part is not on the screen, null until it has been placed. */
    var bounds by mutableStateOf<Rect?>(null)
        private set

    override fun onAttach() = anchors.add(this)

    override fun onDetach() {
        anchors.remove(this)
        bounds = null
    }

    fun moveTo(
        nextAnchors: GuideAnchors,
        nextPart: Any,
    ) {
        anchors.remove(this)
        anchors = nextAnchors
        part = nextPart
        anchors.add(this)
    }

    override fun onGloballyPositioned(coordinates: LayoutCoordinates) {
        bounds = coordinates.boundsInWindow()
    }
}
