package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.content.SharedPreferences

/** Survives the app being killed, so the worker can bring sharing back with the same wording. */
internal object Prefs {
  fun of(context: Context): SharedPreferences =
    context.getSharedPreferences("expo-device-insights", Context.MODE_PRIVATE)

  fun isSharing(context: Context) = of(context).getBoolean("sharing", false)
}
