package expo.modules.axonpackdeviceinsights

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.ServiceInfo
import android.os.BatteryManager
import android.os.Build
import android.os.IBinder
import android.util.Log
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat

internal const val CHANNEL_ID = "device-insights-service"
private const val NOTIFICATION_ID = 7301

/**
 * Keeps the process alive while sharing is on, behind a notification that comes back when swiped
 * away, so the user always knows. Also hosts the media timer.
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
    // Android 14+ lets the user swipe a foreground notification away; this runs the service again,
    // which posts it again, so sharing is never on without the notice.
    val repost = PendingIntent.getService(
      this, 1, Intent(this, InsightsService::class.java), PendingIntent.FLAG_IMMUTABLE,
    )
    val notification = NotificationCompat.Builder(this, CHANNEL_ID)
      .setSmallIcon(applicationInfo.icon)
      .setContentTitle(title)
      .setContentText(text)
      .setStyle(NotificationCompat.BigTextStyle().bigText(text))
      .setOngoing(true)
      .setPriority(NotificationCompat.PRIORITY_LOW)
      .setContentIntent(open)
      .setDeleteIntent(repost)
      .build()

    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    } catch (e: IllegalStateException) {
      // ForegroundServiceStartNotAllowedException on Android 12+ from the background.
      Log.w("AxonpackDeviceInsights", "Could not show the sharing notification", e)
      stopSelf()
      return START_NOT_STICKY
    }
    running = true
    MediaTimer.start(this)
    if (!batteryWatching) {
      registerReceiver(battery, IntentFilter(Intent.ACTION_BATTERY_CHANGED))
      batteryWatching = true
    }
    // Not sticky: a system restart would come from the background and be refused. The worker re-arms it.
    return START_NOT_STICKY
  }

  override fun onDestroy() {
    running = false
    MediaTimer.stop(this)
    if (batteryWatching) unregisterReceiver(battery)
    batteryWatching = false
    super.onDestroy()
  }

  private var batteryWatching = false
  private var lastLevel = -1
  private var lastPlugged = -1
  private var lastTickAt = 0L

  /** A snapshot when the battery moves 5 points or the charger goes in or out, at most every 5 minutes. */
  private val battery = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
      val level = intent.getIntExtra(BatteryManager.EXTRA_LEVEL, -1)
      val plugged = if (intent.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) != 0) 1 else 0
      val now = System.currentTimeMillis()
      val moved = lastLevel < 0 || kotlin.math.abs(level - lastLevel) >= 5 || plugged != lastPlugged
      if (!moved || now - lastTickAt < 5 * 60_000L) return
      lastLevel = level
      lastPlugged = plugged
      lastTickAt = now
      AxonpackDeviceInsightsModule.tick()
    }
  }

  companion object {
    /** True while the ongoing notification is up; JS posts its own notice when it isn't. */
    @Volatile
    var running = false
      private set

    /** Android 12+ refuses a foreground start from the background; the next app open starts it. */
    fun start(context: Context) {
      try {
        ContextCompat.startForegroundService(context, Intent(context, InsightsService::class.java))
      } catch (e: IllegalStateException) {
        Log.w("AxonpackDeviceInsights", "Could not start the sharing service from the background", e)
      }
    }

    fun stop(context: Context) {
      context.stopService(Intent(context, InsightsService::class.java))
    }
  }
}
