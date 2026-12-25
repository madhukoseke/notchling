import Foundation
import IOKit
import IOKit.hid

/// Reads the MacBook hinge angle in whole degrees.
/// Apple has no public API for this. The device IDs and report layout come from
/// Sam Henri Gold's LidAngleSensor: https://github.com/samhenrigold/LidAngleSensor
final class LidSensor {
    private let manager: IOHIDManager
    private var device: IOHIDDevice?

    init() {
        manager = IOHIDManagerCreate(kCFAllocatorDefault, IOOptionBits(kIOHIDOptionsTypeNone))
        let match: [String: Any] = [
            kIOHIDVendorIDKey as String: 0x05AC,
            kIOHIDProductIDKey as String: 0x8104,
            "UsagePage": 0x0020,
            "Usage": 0x008A,
        ]
        IOHIDManagerSetDeviceMatching(manager, match as CFDictionary)
        guard IOHIDManagerOpen(manager, IOOptionBits(kIOHIDOptionsTypeNone)) == kIOReturnSuccess,
              let found = IOHIDManagerCopyDevices(manager) as? Set<IOHIDDevice> else { return }
        for candidate in found {
            guard IOHIDDeviceOpen(candidate, IOOptionBits(kIOHIDOptionsTypeNone)) == kIOReturnSuccess else { continue }
            if Self.readAngle(candidate) != nil {
                device = candidate
                return
            }
            IOHIDDeviceClose(candidate, IOOptionBits(kIOHIDOptionsTypeNone))
        }
    }

    var isAvailable: Bool { device != nil }

    func angle() -> Double? {
        guard let device else { return nil }
        return Self.readAngle(device)
    }

    private static func readAngle(_ device: IOHIDDevice) -> Double? {
        var report = [UInt8](repeating: 0, count: 8)
        var length = CFIndex(report.count)
        let result = IOHIDDeviceGetReport(device, kIOHIDReportTypeFeature, 1, &report, &length)
        guard result == kIOReturnSuccess, length >= 3 else { return nil }
        let degrees = Double(UInt16(report[2]) << 8 | UInt16(report[1]))
        return degrees <= 360 ? degrees : nil
    }
}

func macModel() -> String {
    var size = 0
    sysctlbyname("hw.model", nil, &size, nil, 0)
    guard size > 0 else { return "unknown" }
    var bytes = [UInt8](repeating: 0, count: size)
    sysctlbyname("hw.model", &bytes, &size, nil, 0)
    return String(decoding: bytes.prefix(while: { $0 != 0 }), as: UTF8.self)
}
