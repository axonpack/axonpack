package expo.modules.axonpackdeviceinsights

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.media.AudioManager
import android.net.ConnectivityManager
import android.net.Network
import android.net.NetworkCapabilities
import android.os.Build
import android.os.PowerManager
import androidx.core.content.ContextCompat

/**
 * Sends the status when the battery, ringer, power saver, thermal state or network changes, while
 * JS listens. Android has no public broadcast for volume or brightness, so those ride along with
 * the next change.
 */
internal class StatusWatcher(
  private val context: Context,
  private val send: (Map<String, Any?>) -> Unit,
) {
  private val connectivity = context.getSystemService(Context.CONNECTIVITY_SERVICE) as ConnectivityManager
  private val power = context.getSystemService(Context.POWER_SERVICE) as PowerManager
  private var last: Map<String, Any?>? = null
  private var thermal: Any? = null

  // Battery broadcasts come often (temperature, voltage), so only a status that differs is sent.
  @Synchronized
  private fun changed() {
    val status = DeviceStatus.read(context)
    if (status == last) return
    last = status
    send(status)
  }

  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) = changed()
  }

  private val network = object : ConnectivityManager.NetworkCallback() {
    override fun onCapabilitiesChanged(network: Network, capabilities: NetworkCapabilities) = changed()

    override fun onLost(network: Network) = changed()
  }

  fun start() {
    last = DeviceStatus.read(context)
    val filter = IntentFilter().apply {
      addAction(Intent.ACTION_BATTERY_CHANGED)
      addAction(AudioManager.RINGER_MODE_CHANGED_ACTION)
      addAction(PowerManager.ACTION_POWER_SAVE_MODE_CHANGED)
    }
    ContextCompat.registerReceiver(context, receiver, filter, ContextCompat.RECEIVER_NOT_EXPORTED)
    connectivity.registerDefaultNetworkCallback(network)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      val listener = PowerManager.OnThermalStatusChangedListener { changed() }
      power.addThermalStatusListener(listener)
      thermal = listener
    }
  }

  fun stop() {
    context.unregisterReceiver(receiver)
    connectivity.unregisterNetworkCallback(network)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
      (thermal as? PowerManager.OnThermalStatusChangedListener)
        ?.let { power.removeThermalStatusListener(it) }
    }
    thermal = null
  }
}
