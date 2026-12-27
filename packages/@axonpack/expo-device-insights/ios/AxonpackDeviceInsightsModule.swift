import AVFoundation
import ExpoModulesCore
import Network
import UIKit

public final class AxonpackDeviceInsightsModule: Module {
  private let monitor = NWPathMonitor()

  public func definition() -> ModuleDefinition {
    Name("AxonpackDeviceInsights")

    OnCreate {
      UIDevice.current.isBatteryMonitoringEnabled = true
      // ponytail: a read in the first moment after start may still say "none".
      self.monitor.start(queue: DispatchQueue(label: "expo.modules.axonpackdeviceinsights.network"))
    }

    OnDestroy {
      self.monitor.cancel()
    }

    /// Battery, media volume and network. iOS has no public API for the other volumes or the ringer switch.
    Function("readStatus") { () -> [String: Any] in
      let device = UIDevice.current
      return [
        // -1 when the level is unknown, as on the simulator.
        "battery": max(Double(device.batteryLevel), 0),
        "charging": device.batteryState == .charging || device.batteryState == .full,
        "volume": [
          "media": Double(AVAudioSession.sharedInstance().outputVolume),
          "ring": NSNull(),
          "alarm": NSNull(),
          "notification": NSNull()
        ],
        "ringer": NSNull(),
        "network": self.networkType()
      ]
    }

    /// Other apps' screen time needs the FamilyControls entitlement on iOS, so there is none to read.
    AsyncFunction("readUsage") { () -> [String: Any]? in
      nil
    }

    /// iOS has no usage access setting.
    Function("hasUsageAccess") { false }

    /// No usage access screen exists on iOS.
    Function("openUsageAccessSettings") {}
  }

  private func networkType() -> String {
    let path = monitor.currentPath
    guard path.status == .satisfied else { return "none" }
    if path.usesInterfaceType(.wifi) { return "wifi" }
    if path.usesInterfaceType(.cellular) { return "cellular" }
    if path.usesInterfaceType(.wiredEthernet) { return "ethernet" }
    return "other"
  }
}
