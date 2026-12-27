package expo.modules.axonpackdeviceinsights

import android.content.Context
import android.content.Intent
import android.provider.Settings
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class AxonpackDeviceInsightsModule : Module() {
  private val context: Context
    get() = requireNotNull(appContext.reactContext) { "React Application Context is null" }

  override fun definition() = ModuleDefinition {
    Name("AxonpackDeviceInsights")

    /** Battery, volume, ringer and network. */
    Function("readStatus") { DeviceStatus.read(context) }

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
