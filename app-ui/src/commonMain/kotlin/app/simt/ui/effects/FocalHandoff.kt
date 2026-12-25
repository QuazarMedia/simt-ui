package app.simt.ui.effects

import androidx.compose.foundation.Image
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.requiredSize
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.DisposableEffect
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.ProvidableCompositionLocal
import androidx.compose.runtime.SideEffect
import androidx.compose.runtime.Stable
import androidx.compose.runtime.State
import androidx.compose.runtime.getValue
import androidx.compose.runtime.key
import androidx.compose.runtime.mutableFloatStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.rememberUpdatedState
import androidx.compose.runtime.setValue
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.runtime.withFrameNanos
import androidx.compose.ui.AbsoluteAlignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawWithContent
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Rect
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.geometry.lerp
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.TransformOrigin
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.graphics.layer.GraphicsLayer
import androidx.compose.ui.graphics.layer.drawLayer
import androidx.compose.ui.graphics.rememberGraphicsLayer
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.layout.LayoutCoordinates
import androidx.compose.ui.layout.onGloballyPositioned
import androidx.compose.ui.layout.positionOnScreen
import androidx.compose.ui.platform.LocalDensity
import androidx.compose.ui.platform.LocalWindowInfo
import androidx.compose.ui.semantics.clearAndSetSemantics
import androidx.compose.ui.unit.IntSize
import androidx.compose.ui.unit.toSize
import app.simt.ui.internal.platform.ObserveBack
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.CoroutineStart
import kotlinx.coroutines.launch

/** One element on its way. */
internal class Flight(
    val key: Any,
    val from: Rect,
    val picture: @Composable () -> Unit,
) {
    var place by mutableStateOf(from)
    var alpha by mutableFloatStateOf(1f)
    var arrived by mutableStateOf(false)
    var cancelled by mutableStateOf(false)
}

/**
 * What a [FocalHandoffHost] is carrying. All bounds are in screen coordinates, so that the start may
 * be in another window, such as a dialog.
 *
 * [begin] does nothing without a host on screen, or with reduced, static or no motion: the element
 * at the end is then simply there.
 */
@Stable
public class FocalHandoffState {
    internal var flight by mutableStateOf<Flight?>(null)
    internal var flies = false
    internal var scope: CoroutineScope? = null
    private val targets = mutableMapOf<Any, () -> Rect?>()
    private var requests = 0

    /** True from [begin] until the copy has faded out. */
    public val isActive: Boolean get() = flight != null

    /** True while the copy for [key] is on its way. The real element stays hidden meanwhile. */
    public fun isCarrying(key: Any): Boolean = flight?.let { it.key == key && !it.arrived && !it.cancelled } == true

    /** Carries [picture] from [fromBoundsInScreen] to the end place of [key]. It replaces the one in flight. */
    public fun begin(
        key: Any,
        picture: ImageBitmap,
        fromBoundsInScreen: Rect,
    ) {
        begin(key, fromBoundsInScreen) {
            Image(picture, contentDescription = null, contentScale = ContentScale.FillBounds, modifier = Modifier.pixelSize(fromBoundsInScreen.size))
        }
    }

    /**
     * Carries [content], composed in the window of the host at the size of [fromBoundsInScreen].
     * It must take no input, so that taps reach the screen below.
     */
    public fun begin(
        key: Any,
        fromBoundsInScreen: Rect,
        content: @Composable () -> Unit,
    ) {
        requests++
        flight = if (flies && !fromBoundsInScreen.isEmpty) Flight(key, fromBoundsInScreen, content) else null
    }

    internal fun capture(
        key: Any,
        layer: GraphicsLayer,
        from: Rect,
    ) {
        val host = scope ?: return
        // An element that was never drawn has no picture.
        if (!flies || from.isEmpty || layer.size == IntSize.Zero) return
        val request = ++requests
        // Undispatched: the layer is read now, before the tap can take its screen away.
        host.launch(start = CoroutineStart.UNDISPATCHED) {
            val picture = layer.toImageBitmap()
            if (request == requests) begin(key, picture, from)
        }
    }

    internal fun addTarget(
        key: Any,
        place: () -> Rect?,
    ) {
        targets[key] = place
    }

    internal fun removeTarget(
        key: Any,
        place: () -> Rect?,
    ) {
        if (targets[key] === place) targets.remove(key)
    }

    internal fun targetOf(key: Any): Rect? = targets[key]?.invoke()?.takeUnless { it.isEmpty }
}

/** The [FocalHandoffState] of the nearest [FocalHandoffHost], or null. It also reaches dialogs. */
public val LocalFocalHandoff: ProvidableCompositionLocal<FocalHandoffState?> = staticCompositionLocalOf { null }

/** A [FocalHandoffState] for one [FocalHandoffHost]. */
@Composable
public fun rememberFocalHandoffState(): FocalHandoffState = remember { FocalHandoffState() }

/**
 * Carries one small element from one place to another above the screen (motif `apertureMorph`),
 * for example an item tapped in a list to its place on the next screen. Put it near the root.
 *
 * The copy travels and scales in one layer for 300 ms in all (longer only where frames are slow), then fades while the real element
 * shows. Taps reach the screen below from the first frame and a screen reader never sees the copy.
 * It fades where it is when no end place comes within 150 ms or goes away, on Back (which still goes
 * back), and when the window changes.
 *
 * Across windows: the start may be in a dialog or a popup, because places are screen coordinates and
 * the picture is a bitmap. The copy is drawn in the window of this host, so it is hidden behind any
 * dialog or popup still open, and an end place inside another window cannot be flown into.
 */
@Composable
public fun FocalHandoffHost(
    modifier: Modifier = Modifier,
    state: FocalHandoffState = rememberFocalHandoffState(),
    content: @Composable BoxScope.() -> Unit,
) {
    val flies = LocalUiMotionEnabled.current && LocalCosmosTier.current == CosmosTier.FULL
    val scope = rememberCoroutineScope()
    val origin = remember { mutableStateOf(Offset.Zero) }
    SideEffect {
        state.flies = flies
        state.scope = scope
        if (!flies) state.flight = null
    }
    DisposableEffect(state) {
        onDispose {
            state.flies = false
            state.scope = null
            state.flight = null
        }
    }
    Box(modifier.onGloballyPositioned { origin.value = it.positionOnScreen() }) {
        CompositionLocalProvider(LocalFocalHandoff provides state) { content() }
        state.flight?.let { flight ->
            key(flight) { Carried(state, flight, origin, Modifier.align(AbsoluteAlignment.TopLeft)) }
        }
    }
}

@Composable
private fun Carried(
    state: FocalHandoffState,
    flight: Flight,
    origin: State<Offset>,
    modifier: Modifier,
) {
    val window = LocalWindowInfo.current
    val size by rememberUpdatedState(window.containerSize)
    ObserveBack { flight.cancelled = true }
    LaunchedEffect(flight) {
        val opened = size
        val time = SeenTime(withFrameNanos { it })
        var now = 0L
        var found = 0L
        var end: Rect? = null
        while (!flight.cancelled && size == opened) {
            val target = state.targetOf(flight.key)
            if (target == null) {
                if (end != null || now >= WAIT_NANOS) break
            } else {
                if (end == null) found = now
                end = target
                // What the wait took is taken from the travel, to stay within the whole.
                val travel = maxOf(TRAVEL_NANOS - found, MIN_TRAVEL_NANOS)
                val share = ((now - found).toFloat() / travel).coerceIn(0f, 1f)
                flight.place = lerp(flight.from, target, SimtMotion.EnterEasing.transform(share))
                if (share >= 1f) {
                    flight.arrived = true
                    break
                }
            }
            now = time.advanceTo(withFrameNanos { it })
        }
        if (!flight.arrived) flight.cancelled = true
        val fadeStart = time.advanceTo(withFrameNanos { it })
        do {
            now = time.advanceTo(withFrameNanos { it })
            if (flight.arrived) state.targetOf(flight.key)?.let { flight.place = it }
            flight.alpha = 1f - ((now - fadeStart).toFloat() / FADE_NANOS).coerceIn(0f, 1f)
        } while (flight.alpha > 0f)
        if (state.flight === flight) state.flight = null
    }
    val from = flight.from
    Box(
        modifier
            .pixelSize(from.size)
            .graphicsLayer {
                val place = flight.place
                // One scale for both ways, so that the element keeps its shape.
                val scale = minOf(place.width / from.width, place.height / from.height)
                val centre = place.center - origin.value
                transformOrigin = TransformOrigin(0f, 0f)
                scaleX = scale
                scaleY = scale
                translationX = centre.x - this.size.width * scale / 2
                translationY = centre.y - this.size.height * scale / 2
                alpha = flight.alpha
            }
            .clearAndSetSemantics {},
    ) {
        flight.picture()
    }
}

@Composable
private fun Modifier.pixelSize(size: Size): Modifier {
    val density = LocalDensity.current
    return with(density) { this@pixelSize.requiredSize(size.width.toDp(), size.height.toDp()) }
}

/**
 * The time of a movement as it is seen. The first frame of a new screen is often a long one, which
 * would take the whole way with it: one frame counts for no more than [LONGEST_STEP_NANOS].
 */
internal class SeenTime(
    private var frame: Long,
) {
    private var seen = 0L

    /** The time seen so far, with the frame at [nanos]. */
    fun advanceTo(nanos: Long): Long {
        seen += (nanos - frame).coerceIn(0L, LONGEST_STEP_NANOS)
        frame = nanos
        return seen
    }
}

private class Placed {
    var coordinates: LayoutCoordinates? = null

    fun bounds(): Rect? = coordinates?.takeIf { it.isAttached }?.let { Rect(it.positionOnScreen(), it.size.toSize()) }
}

/** Makes this element the end place of [key]. It stays hidden while the copy is on its way. */
@Composable
public fun Modifier.focalHandoffTarget(key: Any): Modifier {
    val state = LocalFocalHandoff.current ?: return this
    val placed = remember { Placed() }
    Target(state, key, placed::bounds)
    return this
        .onGloballyPositioned { placed.coordinates = it }
        .graphicsLayer { alpha = if (state.isCarrying(key)) 0f else 1f }
}

/**
 * Gives the end place of [key] for something that is not an element of its own, such as a mark drawn
 * on a canvas. [boundsInScreen] is read every frame of the flight, so it may move; null means not
 * known yet. Hide the real mark while [FocalHandoffState.isCarrying].
 */
@Composable
public fun FocalHandoffTarget(
    key: Any,
    boundsInScreen: () -> Rect?,
) {
    val state = LocalFocalHandoff.current ?: return
    val latest by rememberUpdatedState(boundsInScreen)
    val place = remember { { latest() } }
    Target(state, key, place)
}

@Composable
private fun Target(
    state: FocalHandoffState,
    key: Any,
    place: () -> Rect?,
) {
    DisposableEffect(state, key, place) {
        state.addTarget(key, place)
        onDispose { state.removeTarget(key, place) }
    }
}

/** The picture and place of one element that may be carried away. */
@Stable
public class FocalHandoffSource internal constructor(
    private val state: FocalHandoffState?,
    internal val layer: GraphicsLayer,
) {
    private val placed = Placed()

    internal fun place(coordinates: LayoutCoordinates) {
        placed.coordinates = coordinates
    }

    /** Call it from the tap: it takes the picture and the place as they are now. */
    public fun begin(key: Any) {
        val from = placed.bounds() ?: return
        state?.capture(key, layer, from)
    }
}

/** A [FocalHandoffSource] for one element; give it to [focalHandoffSource]. */
@Composable
public fun rememberFocalHandoffSource(): FocalHandoffSource {
    val state = LocalFocalHandoff.current
    val layer = rememberGraphicsLayer()
    return remember(state, layer) { FocalHandoffSource(state, layer) }
}

/** Records this element so that [FocalHandoffSource.begin] can carry a picture of it. */
public fun Modifier.focalHandoffSource(source: FocalHandoffSource): Modifier =
    this
        .onGloballyPositioned { source.place(it) }
        .drawWithContent {
            source.layer.record { this@drawWithContent.drawContent() }
            drawLayer(source.layer)
        }

private const val NANOS_PER_MILLI = 1_000_000L
private const val FADE_MILLIS = 75
private const val TRAVEL_NANOS = (SimtMotion.MEDIUM - FADE_MILLIS) * NANOS_PER_MILLI
private const val MIN_TRAVEL_NANOS = 100 * NANOS_PER_MILLI
private const val FADE_NANOS = FADE_MILLIS * NANOS_PER_MILLI
private const val WAIT_NANOS = SimtMotion.FAST * NANOS_PER_MILLI

/** Three frames: what one frame may take from the way at most. */
private const val LONGEST_STEP_NANOS = 50 * NANOS_PER_MILLI
