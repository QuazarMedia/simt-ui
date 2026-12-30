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

/** Which step a guide is at, and whether it has been shown and has ended. */
@Stable
internal class GuideProgress(
    current: Int = 0,
    hasShown: Boolean = false,
    isEnded: Boolean = false,
) {
    var current by mutableIntStateOf(current)

    /** A guide that was never seen must not end by itself. */
    var hasShown by mutableStateOf(hasShown)

    var isEnded by mutableStateOf(isEnded)
        private set

    fun next(
        present: List<Int>,
        onEnd: () -> Unit,
    ) = goTo(present.firstOrNull { it > current }, onEnd)

    fun back(
        present: List<Int>,
        onEnd: () -> Unit,
    ) = goTo(present.lastOrNull { it < current }, onEnd)

    fun end(onEnd: () -> Unit) {
        if (isEnded) return
        isEnded = true
        onEnd()
    }

    private fun goTo(
        step: Int?,
        onEnd: () -> Unit,
    ) {
        if (step == null) end(onEnd) else current = step
    }

    companion object {
        val Saver: Saver<GuideProgress, Any> =
            listSaver(
                save = { listOf(it.current, it.hasShown, it.isEnded) },
                restore = { GuideProgress(it[0] as Int, it[1] as Boolean, it[2] as Boolean) },
            )
    }
}
