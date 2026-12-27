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

    Function("readStatus") { DeviceStatus.read(context) }

    AsyncFunction("readUsage") { UsageReader.read(context) }

    Function("hasUsageAccess") { UsageReader.hasAccess(context) }

    Function("openUsageAccessSettings") {
      context.startActivity(
        Intent(Settings.ACTION_USAGE_ACCESS_SETTINGS).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
      )
    }
  }
}
