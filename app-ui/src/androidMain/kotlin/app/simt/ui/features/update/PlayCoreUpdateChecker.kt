package app.simt.ui.features.update

import android.app.Activity
import android.content.Context
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.AppUpdateManagerFactory
import com.google.android.play.core.appupdate.AppUpdateOptions
import com.google.android.play.core.install.model.AppUpdateType
import com.google.android.play.core.install.model.UpdateAvailability
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.tasks.await
import kotlinx.coroutines.withContext

/**
 * [UpdateChecker] backed by Google Play in-app updates.
 *
 * Construct with the application context; the underlying [AppUpdateManager]
 * is reused for the lifetime of this checker. [checkForUpdate] reports
 * failures as results: when the Play service is unavailable (sideloaded
 * installation, store outage) it returns [UpdateCheckResult.Unavailable].
 * Only immediate updates are offered, so a newer version that Play does not
 * allow as an immediate update is [UpdateCheckResult.NoUpdate].
 */
public class PlayCoreUpdateChecker internal constructor(
    private val appUpdateManager: AppUpdateManager,
) : UpdateChecker {
    public constructor(context: Context) : this(AppUpdateManagerFactory.create(context.applicationContext))

    public override suspend fun checkForUpdate(): UpdateCheckResult =
        withContext(Dispatchers.IO) {
            runCatching { appUpdateManager.appUpdateInfo.await() }.fold(
                onSuccess = { info ->
                    when (info.updateAvailability()) {
                        UpdateAvailability.UPDATE_AVAILABLE ->
                            if (info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)) {
                                UpdateCheckResult.Available
                            } else {
                                UpdateCheckResult.NoUpdate
                            }

                        UpdateAvailability.UPDATE_NOT_AVAILABLE -> UpdateCheckResult.NoUpdate
                        else -> UpdateCheckResult.Unavailable
                    }
                },
                onFailure = { UpdateCheckResult.Unavailable },
            )
        }

    public override fun startUpdateFlow(activityProvider: () -> Any?) {
        val activity = activityProvider() as? Activity ?: return
        runCatching {
            appUpdateManager.appUpdateInfo.addOnSuccessListener { info ->
                if (info.updateAvailability() == UpdateAvailability.UPDATE_AVAILABLE &&
                    info.isUpdateTypeAllowed(AppUpdateType.IMMEDIATE)
                ) {
                    appUpdateManager.startUpdateFlowForResult(
                        info,
                        activity,
                        AppUpdateOptions.newBuilder(AppUpdateType.IMMEDIATE).build(),
                        UPDATE_REQUEST_CODE,
                    )
                }
            }
        }
    }

    private companion object {
        const val UPDATE_REQUEST_CODE = 0x0220A
    }
}
