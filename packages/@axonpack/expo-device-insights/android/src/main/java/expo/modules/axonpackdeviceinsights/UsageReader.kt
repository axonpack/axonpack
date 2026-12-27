package expo.modules.axonpackdeviceinsights

import android.Manifest
import android.app.AppOpsManager
import android.app.usage.UsageEvents
import android.app.usage.UsageStatsManager
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Process
import java.util.Calendar

private const val HOUR_MS = 3_600_000L
private const val MAX_APPS = 100

internal object UsageReader {
  fun hasAccess(context: Context): Boolean {
    val ops = context.getSystemService(Context.APP_OPS_SERVICE) as AppOpsManager
    val mode = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    } else {
      @Suppress("DEPRECATION")
      ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), context.packageName)
    }
    // MODE_DEFAULT leaves it to the permission, which some devices grant that way.
    if (mode == AppOpsManager.MODE_DEFAULT) {
      return context.checkSelfPermission(Manifest.permission.PACKAGE_USAGE_STATS) == PackageManager.PERMISSION_GRANTED
    }
    return mode == AppOpsManager.MODE_ALLOWED
  }

  /** Today's foreground time by hour and by app, and the last seven days' total. Null without usage access. */
  fun read(context: Context): Map<String, Any?>? {
    if (!hasAccess(context)) return null
    val usage = context.getSystemService(Context.USAGE_STATS_SERVICE) as UsageStatsManager
    val now = System.currentTimeMillis()
    val dayStart = Calendar.getInstance().apply {
      set(Calendar.HOUR_OF_DAY, 0)
      set(Calendar.MINUTE, 0)
      set(Calendar.SECOND, 0)
      set(Calendar.MILLISECOND, 0)
    }.timeInMillis
    val weekStart = now - 7 * 24 * HOUR_MS

    var weekMs = 0L
    val byHour = LongArray(24)
    val perApp = HashMap<String, Long>()
    val launches = HashMap<String, Int>()
    val resumedAt = HashMap<String, Long>()
    var lastForeground: String? = null
    // The home screen is not screen time, as in the system's own screen time view.
    val home = context.packageManager
      .resolveActivity(Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), 0)
      ?.activityInfo?.packageName

    // ponytail: hours are counted from midnight in ms, so a DST day shifts the late hours by one.
    fun add(app: String, start: Long, end: Long) {
      weekMs += end - start
      var t = maxOf(start, dayStart)
      while (t < end) {
        val hour = ((t - dayStart) / HOUR_MS).toInt().coerceIn(0, 23)
        val next = minOf(end, dayStart + (hour + 1) * HOUR_MS).coerceAtLeast(t + 1)
        byHour[hour] += next - t
        perApp[app] = (perApp[app] ?: 0L) + (next - t)
        t = next
      }
    }

    // One pass over the week, so today and the week are counted the same way.
    val events = usage.queryEvents(weekStart, now)
    val event = UsageEvents.Event()
    while (events.hasNextEvent()) {
      events.getNextEvent(event)
      val app = event.packageName ?: continue
      if (app == home) {
        lastForeground = app
        continue
      }
      @Suppress("DEPRECATION")
      when (event.eventType) {
        UsageEvents.Event.MOVE_TO_FOREGROUND -> {
          if (app != lastForeground && event.timeStamp >= dayStart) {
            launches[app] = (launches[app] ?: 0) + 1
          }
          lastForeground = app
          resumedAt.putIfAbsent(app, event.timeStamp)
        }
        UsageEvents.Event.MOVE_TO_BACKGROUND -> resumedAt.remove(app)?.let { add(app, it, event.timeStamp) }
      }
    }
    resumedAt.forEach { (app, start) -> add(app, start, now) }

    val pm = context.packageManager
    val apps = perApp.entries.sortedByDescending { it.value }.take(MAX_APPS).map { (app, ms) ->
      mapOf("app" to app, "label" to label(pm, app), "foregroundMs" to ms.toDouble(), "launches" to (launches[app] ?: 0))
    }

    return mapOf(
      "todayMs" to byHour.sum().toDouble(),
      "weekMs" to weekMs.toDouble(),
      "byHour" to byHour.map { it.toDouble() },
      "apps" to apps,
    )
  }

  fun label(pm: PackageManager, app: String): String =
    try {
      pm.getApplicationLabel(pm.getApplicationInfo(app, 0)).toString()
    } catch (e: PackageManager.NameNotFoundException) {
      app
    }
}
