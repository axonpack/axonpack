package expo.modules.deviceinsights

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

private const val CHANNEL_ID = "device-insights-service"
private const val NOTIFICATION_ID = 7301

/**
 * Keeps the process alive while sharing is on, behind a notification that can't be swiped away, so
 * the user always knows. Also hosts the media timer.
 */
class InsightsService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val prefs = Prefs.of(this)
    val title = prefs.getString("title", null) ?: "Sharing this phone's status"
    val text = prefs.getString("text", null) ?: ""

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(CHANNEL_ID, title, NotificationManager.IMPORTANCE_LOW)
      getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }
    val open = packageManager.getLaunchIntentForPackage(packageName)?.let {
      PendingIntent.getActivity(this, 0, it, PendingIntent.FLAG_IMMUTABLE)
    }
    val notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(android.R.drawable.ic_menu_share)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setOngoing(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(open)
      .build()

    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
      startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(NOTIFICATION_ID, notification)
    }
    MediaTimer.start(this)
    return START_STICKY
  }

  override fun onDestroy() {
    MediaTimer.stop(this)
    super.onDestroy()
  }

  companion object {
    /** Android 12+ refuses a foreground start from the background; the next app open starts it. */
    fun start(context: Context) {
      try {
        ContextCompat.startForegroundService(context, Intent(context, InsightsService::class.java))
      } catch (e: IllegalStateException) {
        Log.w("ExpoDeviceInsights", "Could not start the sharing service from the background", e)
      }
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, InsightsService::class.java))
    }
  }
}
