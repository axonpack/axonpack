package expo.modules.axonpackdeviceinsights

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

private const val KEY = "pending-notifications"
private const val MAX = 200

/**
 * Notifications waiting for JS to encrypt and send them, in SharedPreferences so they outlive the
 * process. Capped: the oldest go first when nothing has drained it for a long time.
 */
internal object NotificationQueue {
  @Synchronized
  fun add(context: Context, event: Map<String, Any?>) {
    val prefs = Prefs.of(context)
    val queue = JSONArray(prefs.getString(KEY, "[]"))
    queue.put(JSONObject(event))
    val kept = JSONArray()
    for (i in maxOf(0, queue.length() - MAX) until queue.length()) kept.put(queue.get(i))
    prefs.edit().putString(KEY, kept.toString()).apply()
  }

  @Synchronized
  fun drain(context: Context): List<Map<String, Any?>> {
    val prefs = Prefs.of(context)
    val queue = JSONArray(prefs.getString(KEY, "[]"))
    prefs.edit().remove(KEY).apply()
    return (0 until queue.length()).map { i ->
      val item = queue.getJSONObject(i)
      mapOf(
        "app" to item.optString("app"),
        "label" to item.optString("label"),
        "title" to item.optString("title"),
        "text" to item.optString("text"),
        "postedAt" to item.optDouble("postedAt"),
      )
    }
  }

  @Synchronized
  fun clear(context: Context) {
    Prefs.of(context).edit().remove(KEY).apply()
  }
}
