import AVFoundation
import ExpoModulesCore
import Network
import UIKit

public final class AxonpackDeviceInsightsModule: Module {
  private let monitor = NWPathMonitor()
  private var observers: [NSObjectProtocol] = []
  private var lastStatus: NSDictionary?
  // UIScreen is main-thread only and readStatus runs on the JS thread, so the main queue keeps a copy.
  // ponytail: reads 0 in the first moment after start, before the main queue sets it.
  private var brightness = 0.0
  private var brightnessObserver: NSObjectProtocol?

  public func definition() -> ModuleDefinition {
    Name("AxonpackDeviceInsights")

    OnCreate {
      UIDevice.current.isBatteryMonitoringEnabled = true
      // ponytail: a read in the first moment after start may still say "none".
      self.monitor.start(queue: DispatchQueue(label: "expo.modules.axonpackdeviceinsights.network"))
      DispatchQueue.main.async {
        self.brightness = Double(UIScreen.main.brightness)
        self.brightnessObserver = NotificationCenter.default.addObserver(
          forName: UIScreen.brightnessDidChangeNotification, object: nil, queue: .main
        ) { [weak self] _ in
          guard let self else { return }
          self.brightness = Double(UIScreen.main.brightness)
          if !self.observers.isEmpty { self.statusChanged() }
        }
      }
    }

    OnDestroy {
      DispatchQueue.main.async {
        self.stopWatching()
        if let observer = self.brightnessObserver { NotificationCenter.default.removeObserver(observer) }
      }
      self.monitor.cancel()
    }

    /// The status, each time it changes, while JS has a listener.
    Events("onStatusChange")

    // Watching and `lastStatus` live on the main queue only, so they need no lock.
    OnStartObserving {
      DispatchQueue.main.async { self.startWatching() }
    }

    OnStopObserving {
      DispatchQueue.main.async { self.stopWatching() }
    }

    Function("readStatus") {
      self.readStatus()
    }

    /// Free space as iOS counts it for important data (purgeable caches count as free), and the total.
    Function("readStorage") { () -> [String: Any]? in
      let values = try? URL(fileURLWithPath: NSHomeDirectory()).resourceValues(forKeys: [
        .volumeAvailableCapacityForImportantUsageKey, .volumeTotalCapacityKey
      ])
      guard let free = values?.volumeAvailableCapacityForImportantUsage,
            let total = values?.volumeTotalCapacity else { return nil }
      return ["freeBytes": Double(free), "totalBytes": Double(total)]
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

  /// iOS has no public API for the other volumes or the ringer switch.
  private func readStatus() -> [String: Any] {
    let device = UIDevice.current
    return [
      // -1 when the level is unknown, as on the simulator.
      "battery": max(Double(device.batteryLevel), 0),
      "charging": device.batteryState == .charging || device.batteryState == .full,
      "lowPowerMode": ProcessInfo.processInfo.isLowPowerModeEnabled,
      "thermalState": Self.thermal(ProcessInfo.processInfo.thermalState),
      "brightness": brightness,
      "volume": [
        "media": Double(AVAudioSession.sharedInstance().outputVolume),
        "ring": NSNull(),
        "alarm": NSNull(),
        "notification": NSNull()
      ],
      "ringer": NSNull(),
      "network": networkType()
    ]
  }

  /// Volume has no notification without an active audio session, so it rides along with the next change.
  private func startWatching() {
    lastStatus = readStatus() as NSDictionary
    let names: [Notification.Name] = [
      UIDevice.batteryLevelDidChangeNotification,
      UIDevice.batteryStateDidChangeNotification,
      .NSProcessInfoPowerStateDidChange,
      ProcessInfo.thermalStateDidChangeNotification
    ]
    observers = names.map { name in
      NotificationCenter.default.addObserver(forName: name, object: nil, queue: .main) { [weak self] _ in
        self?.statusChanged()
      }
    }
    monitor.pathUpdateHandler = { [weak self] _ in
      DispatchQueue.main.async { self?.statusChanged() }
    }
  }

  private func stopWatching() {
    observers.forEach { NotificationCenter.default.removeObserver($0) }
    observers = []
    monitor.pathUpdateHandler = nil
  }

  private func statusChanged() {
    let status = readStatus()
    guard !(status as NSDictionary).isEqual(lastStatus) else { return }
    lastStatus = status as NSDictionary
    sendEvent("onStatusChange", status)
  }

  private static func thermal(_ state: ProcessInfo.ThermalState) -> String {
    switch state {
    case .nominal: return "nominal"
    case .fair: return "fair"
    case .serious: return "serious"
    default: return "critical"
    }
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
