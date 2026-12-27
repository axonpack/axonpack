package expo.modules.axonpackdeviceinsights

import android.app.Notification
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

private val SKIPPED_CATEGORIES = setOf(Notification.CATEGORY_CALL, Notification.CATEGORY_SYSTEM)

/** One-time codes: a code word near a run of 4 to 8 digits. ponytail: English words only. */
private val OTP = Regex(
  "(code|otp|passcode|password|pin|verification|verify)\\D{0,40}\\b\\d{4,8}\\b|\\b\\d{4,8}\\b\\D{0,40}(code|otp|passcode|verification)",
  RegexOption.IGNORE_CASE,
)

/** Runs only once the user turns on notification access for the app, and forwards only while sharing is on. */
class InsightsNotificationListener : NotificationListenerService() {
  override fun onNotificationPosted(sbn: StatusBarNotification) {
    if (!Prefs.isSharing(this) || sbn.packageName == packageName || sbn.isOngoing) return
    val notification = sbn.notification
    if (notification.flags and Notification.FLAG_GROUP_SUMMARY != 0) return
    // The poster marked it private: lock-screen secret, or a category that is never for others.
    if (notification.visibility == Notification.VISIBILITY_SECRET) return
    if (notification.category in SKIPPED_CATEGORIES) return
    val extras = notification.extras
    val title = extras.getCharSequence(Notification.EXTRA_TITLE)?.toString().orEmpty()
    val text = extras.getCharSequence(Notification.EXTRA_TEXT)?.toString().orEmpty()
    if (title.isEmpty() && text.isEmpty()) return
    if (OTP.containsMatchIn("$title $text")) return

    AxonpackDeviceInsightsModule.deliver(
      this,
      mapOf(
        "app" to sbn.packageName,
        "label" to UsageReader.label(packageManager, sbn.packageName),
        "title" to title.take(120),
        "text" to text.take(300),
        "postedAt" to sbn.postTime.toDouble(),
      ),
    )
  }
}
