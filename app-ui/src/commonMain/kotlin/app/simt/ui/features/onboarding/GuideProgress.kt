package app.simt.ui.features.onboarding

import androidx.compose.runtime.Stable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableIntStateOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.Saver
import androidx.compose.runtime.saveable.listSaver
import androidx.compose.runtime.setValue

/** The steps whose part is registered: only these are shown and counted. */
internal fun GuideAnchors.present(steps: List<GuideStep>): List<Int> = steps.indices.filter { node(steps[it].part) != null }

/** Which step a guide is at, and whether it has been shown, has ended and has told its caller. */
@Stable
internal class GuideProgress(
    current: Int = 0,
    hasShown: Boolean = false,
    isEnded: Boolean = false,
    isReported: Boolean = false,
) {
    var current by mutableIntStateOf(current)

    /** A guide that was never seen must not end by itself. */
    var hasShown by mutableStateOf(hasShown)

    var isEnded by mutableStateOf(isEnded)
        private set

    /** Whether the caller has been told of the end, so that a rebuilt guide does not tell it again. */
    var isReported by mutableStateOf(isReported)
        private set

    fun next(present: List<Int>) = goTo(present.firstOrNull { it > current })

    fun back(present: List<Int>) = goTo(present.lastOrNull { it < current })

    fun end() {
        isEnded = true
    }

    fun report(onEnd: () -> Unit) {
        isReported = true
        onEnd()
    }

    private fun goTo(step: Int?) {
        if (step == null) end() else current = step
    }

    companion object {
        val Saver: Saver<GuideProgress, Any> =
            listSaver(
                save = { listOf(it.current, it.hasShown, it.isEnded, it.isReported) },
                restore = { GuideProgress(it[0] as Int, it[1] as Boolean, it[2] as Boolean, it[3] as Boolean) },
            )
    }
}
