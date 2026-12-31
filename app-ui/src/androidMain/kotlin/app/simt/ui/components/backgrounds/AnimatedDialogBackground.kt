package app.simt.ui.components.backgrounds

import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.material3.MaterialTheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import app.simt.ui.components.permissions.AnimatedDialogBackgroundStyle
import app.simt.ui.components.permissions.accent

/**
 * Cosmos gate background for dialogs and feature headers, with the caller's accent policy.
 *
 * [style] picks [primaryColor] or [secondaryColor] as the accent. Ambient animation,
 * heading parallax and performance tiering are resolved by [CosmosBackground]. The accent colours
 * stars, so a light theme does not show it.
 */
@Composable
public fun AnimatedDialogBackground(
    style: AnimatedDialogBackgroundStyle,
    modifier: Modifier = Modifier,
    primaryColor: Color = MaterialTheme.colorScheme.primary,
    secondaryColor: Color = MaterialTheme.colorScheme.tertiary,
    frozen: Boolean = false,
) {
    CosmosBackground(
        modifier = modifier,
        variant = CosmosVariant.Gate,
        accentColor = style.accent(primaryColor, secondaryColor),
        frozen = frozen,
    )
}

/** Full-size Cosmos renderer for permission dialog and feature header slots. */
@Composable
public fun gateHeaderBackground(
    accentColor: Color,
    frozen: Boolean = false,
) {
    CosmosBackground(
        modifier = Modifier.fillMaxSize(),
        variant = CosmosVariant.Gate,
        accentColor = accentColor,
        frozen = frozen,
    )
}
