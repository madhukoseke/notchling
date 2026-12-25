import AppKit

if CommandLine.arguments.contains("--check") {
    // Sensor test: prints the live lid angle for 10 seconds.
    let sensor = LidSensor()
    guard sensor.isAvailable else {
        print("No readable lid sensor on this Mac (\(macModel())).")
        print("The app still works through the menu bar: Fake a Lid Close.")
        exit(1)
    }
    print("Lid sensor found on \(macModel()). Move the lid now:")
    for _ in 0..<50 {
        if let angle = sensor.angle() { print("  \(Int(angle)) degrees") }
        Thread.sleep(forTimeInterval: 0.2)
    }
    exit(0)
}

let app = NSApplication.shared
let delegate = AppDelegate()
app.delegate = delegate
app.setActivationPolicy(.accessory)
app.run()
