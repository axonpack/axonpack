package expo.modules.deviceinsights

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/** Runs only once the user turns on notification access for the app, and forwards only while sharing is on. */
class InsightsNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (!Prefs.isSharing(this) || sbn.packageName == packageName || sbn.isOngoing) return
    val notification = sbn.notification
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
    val extras = notification.extras
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
    if (title.isEmpty() && text.isEmpty()) return

    ExpoDeviceInsightsModule.deliver(
      mapOf(
        "app" to sbn.packageName,
        "label" to UsageReader.label(packageManager, sbn.packageName),
        "title" to title.take(500),
        "text" to text.take(4000),
        "postedAt" to sbn.postTime.toDouble(),
      ),
    )
  }
}
