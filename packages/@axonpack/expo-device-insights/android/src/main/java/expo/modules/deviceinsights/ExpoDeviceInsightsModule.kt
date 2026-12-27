package expo.modules.deviceinsights

import android.content.Context
import android.content.Intent
import android.provider.Settings
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class ExpoDeviceInsightsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React Application Context is null" }

  override fun definition() = ModuleDefinition {
    Name("ExpoDeviceInsights")

    Events("onNotification", "onTick")

    OnCreate { instance = this@ExpoDeviceInsightsModule }

    OnDestroy { if (instance === this@ExpoDeviceInsightsModule) instance = null }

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
      synchronized(pending) { pending.clear() }
    }

    /** Notifications that arrived while JS wasn't running, oldest first. */
    Function("drainNotifications") {
      synchronized(pending) { pending.toList().also { pending.clear() } }
    }
  }

  private fun openSettings(action: String) {
    context.startActivity(Intent(action).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
  }

  companion object {
    @Volatile
    private var instance: ExpoDeviceInsightsModule? = null
    private val pending = ArrayDeque<Map<String, Any?>>()
    private const val MAX_PENDING = 50

    private fun live() = instance?.takeIf { it.appContext.hasActiveReactInstance }

    internal fun deliver(event: Map<String, Any?>) {
      val module = live()
      if (module != null) return module.sendEvent("onNotification", event)
      synchronized(pending) {
        pending.addLast(event)
        while (pending.size > MAX_PENDING) pending.removeFirst()
      }
    }

    internal fun tick() {
      live()?.sendEvent("onTick", emptyMap<String, Any?>())
    }
  }
}
