package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.NetworkCapabilities
import android.os.BatteryManager
import android.os.Build
import android.os.PowerManager
import android.provider.Settings
import androidx.core.content.ContextCompat

internal object DeviceStatus {
  fun read(context: Context): Map<String, Any?> {
    val battery = context.getSystemService(Context.BATTERY_SERVICE) as BatteryManager
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager

    fun level(stream: Int): Double {
      val max = audio.getStreamMaxVolume(stream)
      return if (max <= 0) 0.0 else audio.getStreamVolume(stream).toDouble() / max
    }

    // Some devices answer Integer.MIN_VALUE when they can't tell.
    val capacity = battery.getIntProperty(BatteryManager.BATTERY_PROPERTY_CAPACITY).coerceIn(0, 100)

    return mapOf(
      "battery" to capacity / 100.0,
      // Plugged in, as on iOS; isCharging is false once full or held at a charge limit.
      "charging" to (plugged(context) != 0),
      "lowPowerMode" to power.isPowerSaveMode,
      "thermalState" to
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) thermal(power.currentThermalStatus) else null,
      // ponytail: assumes the usual 0-255 scale; a device with a wider one reads 1 near the top.
      "brightness" to Settings.System.getInt(context.contentResolver, Settings.System.SCREEN_BRIGHTNESS, 0)
        .coerceIn(0, 255) / 255.0,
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

  /** The sticky battery broadcast's plug type, 0 when on battery. */
  private fun plugged(context: Context) =
    ContextCompat.registerReceiver(
      context, null, IntentFilter(Intent.ACTION_BATTERY_CHANGED), ContextCompat.RECEIVER_NOT_EXPORTED,
    )?.getIntExtra(BatteryManager.EXTRA_PLUGGED, 0) ?: 0

  /** Android's seven levels folded into the four iOS uses, so one type fits both. */
  private fun thermal(status: Int) = when (status) {
    PowerManager.THERMAL_STATUS_NONE -> "nominal"
    PowerManager.THERMAL_STATUS_LIGHT, PowerManager.THERMAL_STATUS_MODERATE -> "fair"
    PowerManager.THERMAL_STATUS_SEVERE -> "serious"
    else -> "critical"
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
