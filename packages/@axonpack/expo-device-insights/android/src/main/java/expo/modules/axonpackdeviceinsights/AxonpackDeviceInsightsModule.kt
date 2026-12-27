package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.content.Intent
import android.os.Environment
import android.os.StatFs
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AxonpackDeviceInsightsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React Application Context is null" }

  private var watcher: StatusWatcher? = null

  override fun definition() = ModuleDefinition {
    Name("AxonpackDeviceInsights")

    /** The status, each time it changes, while JS has a listener. */
    Events("onStatusChange")

    OnStartObserving {
      watcher = StatusWatcher(context) { sendEvent("onStatusChange", it) }.also { it.start() }
    }

    OnStopObserving {
      watcher?.stop()
      watcher = null
    }

    // A reload can drop the module while JS still listens; the receivers must not outlive it.
    OnDestroy {
      watcher?.stop()
      watcher = null
    }

    /** Battery, volume, ringer and network. */
    Function("readStatus") { DeviceStatus.read(context) }

    /** Free and total bytes of the app data volume. */
    Function("readStorage") {
      val stat = StatFs(Environment.getDataDirectory().path)
      mapOf("freeBytes" to stat.availableBytes.toDouble(), "totalBytes" to stat.totalBytes.toDouble())
    }

    /** Today's and the week's screen time; null without usage access. */
    AsyncFunction("readUsage") { UsageReader.read(context) }

    /** Whether the user turned on usage access in Settings. */
    Function("hasUsageAccess") { UsageReader.hasAccess(context) }

    /** Opens the system's usage access screen; there is no runtime prompt for it. */
    Function("openUsageAccessSettings") {
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }
}
