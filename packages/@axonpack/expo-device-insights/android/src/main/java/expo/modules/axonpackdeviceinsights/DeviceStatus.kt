package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager

internal object DeviceStatus {
  fun read(context: Context): Map<String, Any?> {
    val battery = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager

    fun level(stream: Int): Double {
      val max = audio.getStreamMaxVolume(stream)
      return if (max <= 0) 0.0 else audio.getStreamVolume(stream).toDouble() / max
    }

    // Some devices answer Integer.MIN_VALUE when they can't tell.
    val capacity = battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)

    return mapOf(
      "battery" to capacity / 100.0,
      "charging" to battery.isCharging,
      "volume" to mapOf(
        "media" to level(AudioManager.STREAM_MUSIC),
        "ring" to level(AudioManager.STREAM_RING),
        "alarm" to level(AudioManager.STREAM_ALARM),
        "notification" to level(AudioManager.STREAM_NOTIFICATION),
      ),
      "ringer" to when (audio.ringerMode) {
        AudioManager.RINGER_MODE_SILENT -> "silent"
        AudioManager.RINGER_MODE_VIBRATE -> "vibrate"
        else -> "normal"
      },
      "network" to network(context),
    )
  }

  private fun network(context: Context): String {
    val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
    val caps = connectivity.getNetworkCapabilities(connectivity.activeNetwork) ?: return "none"
    return when {
      caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
      caps.hasTransport(NetworkCapabilities.TRANSPORT_CELLULAR) -> "cellular"
      caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET) -> "ethernet"
      else -> "other"
    }
  }
}
