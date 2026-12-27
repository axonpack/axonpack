package expo.modules.axonpackdeviceinsights

import android.content.Context
import androidx.work.ExistingPeriodicWorkPolicy
import androidx.work.PeriodicWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.Worker
import androidx.work.WorkerParameters
import java.util.concurrent.TimeUnit

private const val WORK_NAME = "expo-device-insights"

/**
 * Every 15 minutes (WorkManager's floor): brings the service back if the system stopped it, and
 * tells JS to send a snapshot. Encryption lives in JS, so a tick with no JS running is skipped.
 * ponytail: no headless JS task; add one if snapshots must go out while the app process is dead.
 */
class InsightsWorker(context: Context, params: WorkerParameters) : Worker(context, params) {
  override fun doWork(): Result {
    if (!Prefs.isSharing(applicationContext)) return Result.success()
    InsightsService.start(applicationContext)
    AxonpackDeviceInsightsModule.tick()
    return Result.success()
  }

  companion object {
    fun schedule(context: Context) {
      WorkManager.getInstance(context).enqueueUniquePeriodicWork(
        WORK_NAME,
        ExistingPeriodicWorkPolicy.KEEP,
        PeriodicWorkRequestBuilder<InsightsWorker>(15, TimeUnit.MINUTES).build(),
      )
    }

    fun cancel(context: Context) {
      WorkManager.getInstance(context).cancelUniqueWork(WORK_NAME)
    }
  }
}
