package app.simt.ui.components.permissions

import android.view.HapticFeedbackConstants
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.platform.LocalView
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import app.simt.ui.components.banners.InformationBanner
import app.simt.ui.components.buttons.CancelLinkButton
import app.simt.ui.components.dialogs.ContentDialog
import app.simt.ui.icons.SimtIcons
import app.simt.ui.resources.Res
import app.simt.ui.resources.simt_ui_cancel
import app.simt.ui.resources.simt_ui_grant_permission
import app.simt.ui.resources.simt_ui_open_app_settings
import app.simt.ui.resources.simt_ui_permission_request_blocked_hint
import app.simt.ui.theme.SimtSpacing
import org.jetbrains.compose.resources.stringResource
import androidx.compose.ui.res.stringResource as androidStringResource

/**
 * The single, feature-agnostic rationale dialog for one runtime permission.
 *
 * All copy and styling come from the [PermissionPresentation]. Applications own the mapping from
 * their permission model onto it, so no per-feature copy or icons are duplicated.
 *
 * @param presentation Theme/icon/copy for the permission being requested.
 * @param onDismiss Called when the dialog is dismissed without granting.
 * @param onGrantPermission Called when the user taps the grant button (host should launch the
 *   system prompt).
 * @param isGrantPermissionBlocked True when the OS won't show a prompt anymore ("Don't ask
 *   again"); the dialog then offers an "Open app settings" action instead.
 * @param onOpenAppSettings Called to deep-link into the app's system settings when blocked.
 * @param wrapInDialog Pass false when already hosted by a Navigation Compose `dialog<>`
 *   destination (single window / single scrim).
 * @param optionalContent Optional extra content rendered under the title (e.g. an active-links
 *   card). Kept generic via a slot so callers add context without a bespoke dialog.
 * @param headerBackground Renderer for the animated header background. It receives the accent
 *   that [PermissionPresentation.backgroundStyle] picks and whether to freeze its animation, and
 *   defaults to a flat tinted wash.
 */
@Composable
public fun PermissionRequestDialog(
    presentation: PermissionPresentation,
    onDismiss: () -> Unit,
    onGrantPermission: () -> Unit,
    modifier: Modifier = Modifier,
    isGrantPermissionBlocked: Boolean = false,
    onOpenAppSettings: (() -> Unit)? = null,
    wrapInDialog: Boolean = true,
    optionalContent: (@Composable () -> Unit)? = null,
    headerBackground: @Composable (accentColor: Color, frozen: Boolean) -> Unit = { color, _ ->
        Box(
            modifier =
                Modifier
                    .fillMaxSize()
                    .background(color.copy(alpha = 0.12f)),
        )
    },
) {
    val view = LocalView.current
    val explanation = androidStringResource(presentation.explanationRes)
    var showExplanation by rememberSaveable(explanation) { mutableStateOf(true) }

    ContentDialog(
        onDismissRequest = onDismiss,
        modifier = modifier,
        dismissOnBackPress = true,
        dismissOnClickOutside = true,
        wrapInDialog = wrapInDialog,
        header = { PermissionHeader(presentation, headerBackground) },
    ) {
        Column(
            modifier =
                Modifier
                    .fillMaxWidth()
                    .padding(SimtSpacing.x16),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(SimtSpacing.x20),
        ) {
            Text(
                text = androidStringResource(presentation.titleRes),
                style = MaterialTheme.typography.headlineSmall,
                fontWeight = FontWeight.Black,
                textAlign = TextAlign.Center,
            )

            optionalContent?.invoke()

            if (isGrantPermissionBlocked) {
                BlockedHint()
                if (onOpenAppSettings != null) {
                    PermissionActionButton(
                        text = stringResource(Res.string.simt_ui_open_app_settings),
                        onClick = onOpenAppSettings,
                        presentation = presentation,
                    )
                }
            } else {
                if (explanation.isNotBlank() && showExplanation) {
                    PermissionReason(explanation, presentation.tint, onClose = { showExplanation = false })
                }
                PermissionActionButton(
                    text = stringResource(Res.string.simt_ui_grant_permission),
                    onClick = {
                        view.performHapticFeedback(HapticFeedbackConstants.VIRTUAL_KEY)
                        onGrantPermission()
                    },
                    presentation = presentation,
                )
            }

            CancelLinkButton(
                onClick = onDismiss,
                modifier = Modifier.fillMaxWidth(),
                label = stringResource(Res.string.simt_ui_cancel),
            )
        }
    }
}

@Composable
private fun PermissionHeader(
    presentation: PermissionPresentation,
    background: @Composable (accentColor: Color, frozen: Boolean) -> Unit,
) {
    Box(
        modifier =
            Modifier
                .fillMaxWidth()
                .height(140.dp),
    ) {
        val accent = presentation.backgroundStyle.accent(presentation.tint, MaterialTheme.colorScheme.tertiary)
        Box(modifier = Modifier.fillMaxSize()) { background(accent, false) }

        Box(
            modifier = Modifier.fillMaxSize(),
            contentAlignment = Alignment.Center,
        ) {
            Surface(
                modifier = Modifier.size(80.dp),
                shape = CircleShape,
                color = Color.Black.copy(alpha = 0.2f),
                border = BorderStroke(2.dp, Color.White.copy(alpha = 0.5f)),
            ) {
                Icon(
                    imageVector = presentation.icon,
                    contentDescription = null,
                    modifier =
                        Modifier
                            .padding(SimtSpacing.x16)
                            .fillMaxSize(),
                    tint = presentation.tint,
                )
            }
        }
    }
}

@Composable
private fun PermissionReason(
    text: String,
    tint: Color,
    onClose: () -> Unit,
) {
    InformationBanner(
        text = text,
        icon = SimtIcons.Lock,
        tintColor = tint,
        backgroundColor = tint.copy(alpha = 0.1f),
        onClose = onClose,
    )
}

@Composable
private fun BlockedHint() {
    Text(
        text = stringResource(Res.string.simt_ui_permission_request_blocked_hint),
        style = MaterialTheme.typography.bodyMedium,
        color = MaterialTheme.colorScheme.onSurfaceVariant,
        textAlign = TextAlign.Center,
        modifier = Modifier.fillMaxWidth(),
    )
}

@Composable
private fun PermissionActionButton(
    text: String,
    onClick: () -> Unit,
    presentation: PermissionPresentation,
) {
    Button(
        onClick = onClick,
        modifier = Modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        colors =
            ButtonDefaults.buttonColors(
                containerColor = presentation.buttonContainerColor,
                contentColor = presentation.buttonContentColor,
            ),
        contentPadding = PaddingValues(vertical = SimtSpacing.x16),
    ) {
        Text(
            text = text.uppercase(),
            fontWeight = FontWeight.Bold,
            letterSpacing = 1.sp,
        )
    }
}
