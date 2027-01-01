package app.simt.ui.components

import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.platform.LocalAccessibilityManager

/** [standardMillis], lengthened as the accessibility settings recommend for something with words (A16). */
@Composable
internal fun rememberRecommendedTimeoutMillis(
    standardMillis: Long,
    containsControls: Boolean = false,
): Long {
    val accessibility = LocalAccessibilityManager.current
    return remember(accessibility, standardMillis, containsControls) {
        accessibility?.calculateRecommendedTimeoutMillis(standardMillis, containsText = true, containsControls = containsControls)
            ?: standardMillis
    }
}
