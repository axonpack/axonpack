package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AxonpackDeviceInsightsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React Application Context is null" }

  override fun definition() = ModuleDefinition {
    Name("AxonpackDeviceInsights")

    Events("onNotification", "onTick")

    OnCreate { instance = this@AxonpackDeviceInsightsModule }

    OnDestroy { if (instance === this@AxonpackDeviceInsightsModule) instance = null }

    Function("readStatus") { DeviceStatus.read(context) }

    AsyncFunction("readUsage") { UsageReader.read(context) }

    Function("readMediaTodayMs") { MediaTimer.todayMs(context).toDouble() }

    Function("getPermissions") {
      mapOf(
        "usageAccess" to UsageReader.hasAccess(context),
        "notificationAccess" to
          NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName),
      )
    }

    Function("openUsageAccessSettings") { openSettings(Settings.ACTION_USAGE_ACCESS_SETTINGS) }

    Function("openNotificationAccessSettings") {
      openSettings(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
    }

    Function("isSharing") { Prefs.isSharing(context) }

    /** False too when the user turned off the app's notifications or the sharing channel. */
    Function("isServiceRunning") {
      val notifications = NotificationManagerCompat.from(context)
      val channel = notifications.getNotificationChannelCompat(CHANNEL_ID)
      InsightsService.running &&
        notifications.areNotificationsEnabled() &&
        channel?.importance != NotificationManagerCompat.IMPORTANCE_NONE
    }

    /** The wording comes from JS so it is translated and humanized with the rest of the app. */
    Function("startSharing") { title: String, text: String ->
      Prefs.of(context).edit()
        .putBoolean("sharing", true)
        .putString("title", title)
        .putString("text", text)
        .apply()
      InsightsService.start(context)
      InsightsWorker.schedule(context)
    }

    Function("stopSharing") {
      Prefs.of(context).edit().putBoolean("sharing", false).apply()
      InsightsWorker.cancel(context)
      InsightsService.stop(context)
      NotificationQueue.clear(context)
    }

    /** Every queued notification, oldest first, and empties the queue. */
    Function("drainNotifications") { NotificationQueue.drain(context) }
  }

  private fun openSettings(action: String) {
    context.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  companion object {
    @Volatile
    private var instance: AxonpackDeviceInsightsModule? = null

    private fun live() = instance?.takeIf { it.appContext.hasActiveReactInstance }

    /**
     * Queued on disk first, so a notification survives the process dying before JS sends it (the
     * background task drains the queue then). A live JS runtime only gets a nudge to drain.
     */
    internal fun deliver(context: Context, event: Map<String, Any?>) {
      NotificationQueue.add(context, event)
      live()?.sendEvent("onNotification", emptyMap<String, Any?>())
    }

    internal fun tick() {
      live()?.sendEvent("onTick", emptyMap<String, Any?>())
    }
  }
}
