import Foundation
import IOKit.ps

struct Power: Equatable {
    let level: Int
    let isPluggedIn: Bool

    /// Nil on a Mac without a battery.
    static func current() -> Power? {
        guard let info = IOPSCopyPowerSourcesInfo()?.takeRetainedValue(),
              let sources = IOPSCopyPowerSourcesList(info)?.takeRetainedValue() as? [CFTypeRef] else { return nil }
        for source in sources {
            guard let battery = IOPSGetPowerSourceDescription(info, source)?.takeUnretainedValue() as? [String: Any],
                  battery[kIOPSTypeKey] as? String == kIOPSInternalBatteryType,
                  let now = battery[kIOPSCurrentCapacityKey] as? Int,
                  let full = battery[kIOPSMaxCapacityKey] as? Int, full > 0 else { continue }
            return Power(level: now * 100 / full,
                         isPluggedIn: battery[kIOPSPowerSourceStateKey] as? String == kIOPSACPowerValue)
        }
        return nil
    }
}
