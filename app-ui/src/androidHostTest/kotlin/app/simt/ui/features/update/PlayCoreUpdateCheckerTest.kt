package app.simt.ui.features.update

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import com.google.android.gms.tasks.Tasks
import com.google.android.play.core.appupdate.AppUpdateInfo
import com.google.android.play.core.appupdate.AppUpdateManager
import com.google.android.play.core.appupdate.testing.FakeAppUpdateManager
import com.google.android.play.core.install.model.AppUpdateType
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config

@RunWith(RobolectricTestRunner::class)
@Config(sdk = [36])
class PlayCoreUpdateCheckerTest {
    private val store = FakeAppUpdateManager(ApplicationProvider.getApplicationContext<Context>())

    @Test
    fun `an immediate update is available`() {
        store.setUpdateAvailable(NEWER_VERSION, AppUpdateType.IMMEDIATE)

        assertEquals(UpdateCheckResult.Available, check(store))
    }

    @Test
    fun `no newer version is no update`() {
        store.setUpdateNotAvailable()

        assertEquals(UpdateCheckResult.NoUpdate, check(store))
    }

    @Test
    fun `a newer version that cannot be installed immediately is no update`() {
        store.setUpdateAvailable(NEWER_VERSION, AppUpdateType.FLEXIBLE)

        assertEquals(UpdateCheckResult.NoUpdate, check(store))
    }

    @Test
    fun `a failed check is unavailable`() {
        val failing =
            object : AppUpdateManager by store {
                override fun getAppUpdateInfo() = Tasks.forException<AppUpdateInfo>(RuntimeException())
            }

        assertEquals(UpdateCheckResult.Unavailable, check(failing))
    }

    private fun check(manager: AppUpdateManager): UpdateCheckResult = runBlocking { PlayCoreUpdateChecker(manager).checkForUpdate() }

    private companion object {
        const val NEWER_VERSION = 2
    }
}
