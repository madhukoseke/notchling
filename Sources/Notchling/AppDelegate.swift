import AppKit

final class AppDelegate: NSObject, NSApplicationDelegate {
    private let sensor = LidSensor()
    private var overlay: NotchOverlay?
    private var statusItem: NSStatusItem?
    private var angleItem = NSMenuItem(title: "", action: nil, keyEquivalent: "")
    private let trustItem = NSMenuItem(title: "", action: nil, keyEquivalent: "")
    private let historyItem = NSMenuItem(title: "", action: nil, keyEquivalent: "")
    private let characterMenu = NSMenu()
    private var timer: Timer?
    private var nextPowerCheck = Date.distantPast
    private var lastAngle = 110.0
    private var demoStart: Date?

    /// Seconds and degrees for the "Fake a lid close" menu item.
    private let demo: [(time: Double, angle: Double)] = [
        (0, 110), (2, 80), (3, 80), (6, 46), (7, 46), (8, 26), (9.6, 26), (10.6, 110), (15.5, 110),
    ]

    func applicationDidFinishLaunching(_ notification: Notification) {
        overlay = NotchOverlay()
        overlay?.onMemory = { [weak self] in self?.show($0) }
        setUpMenu()
        show(Memory.load())
        let timer = Timer(timeInterval: 1.0 / 30.0, repeats: true) { [weak self] _ in self?.tick() }
        RunLoop.main.add(timer, forMode: .common)
        self.timer = timer
        NotificationCenter.default.addObserver(
            self, selector: #selector(screensChanged),
            name: NSApplication.didChangeScreenParametersNotification, object: nil)
    }

    func applicationWillTerminate(_ notification: Notification) {
        timer?.invalidate()
        if let statusItem { NSStatusBar.system.removeStatusItem(statusItem) }
    }

    /// Opening the app while it is running offers to quit, in case the menu bar icon is hidden.
    func applicationShouldHandleReopen(_ sender: NSApplication, hasVisibleWindows flag: Bool) -> Bool {
        if let open = sender.modalWindow {
            open.orderFrontRegardless()
            return false
        }
        let alert = NSAlert()
        alert.messageText = "Notchling is already running"
        alert.informativeText = "You can also quit from the eyes icon in the menu bar."
        alert.addButton(withTitle: "Quit Notchling")
        alert.addButton(withTitle: "Keep Running").keyEquivalent = "\u{1b}"
        // Without this the dialog can open on another Space, out of sight.
        alert.window.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary]
        sender.activate(ignoringOtherApps: true)
        if alert.runModal() == .alertFirstButtonReturn { sender.terminate(nil) }
        return false
    }

    private func setUpMenu() {
        let item = NSStatusBar.system.statusItem(withLength: NSStatusItem.squareLength)
        item.button?.image = NSImage(systemSymbolName: "eyes", accessibilityDescription: "Notchling")
        let menu = NSMenu()
        angleItem.isEnabled = false
        menu.addItem(angleItem)
        for item in [trustItem, historyItem] {
            item.isEnabled = false
            menu.addItem(item)
        }
        menu.addItem(.separator())
        for creature in Creature.allCases {
            let choice = NSMenuItem(title: creature.title, action: #selector(chooseCharacter(_:)), keyEquivalent: "")
            choice.target = self
            choice.representedObject = creature.rawValue
            choice.state = creature == overlay?.creature ? .on : .off
            characterMenu.addItem(choice)
        }
        let characters = NSMenuItem(title: "Character", action: nil, keyEquivalent: "")
        characters.submenu = characterMenu
        menu.addItem(characters)
        let fake = NSMenuItem(title: "Fake a Lid Close", action: #selector(startDemo), keyEquivalent: "")
        fake.target = self
        menu.addItem(fake)
        let snack = NSMenuItem(title: "Give It a Snack", action: #selector(giveSnack), keyEquivalent: "")
        snack.target = self
        menu.addItem(snack)
        let reset = NSMenuItem(title: "Make It Forget Everything", action: #selector(forget), keyEquivalent: "")
        reset.target = self
        menu.addItem(reset)
        menu.addItem(.separator())
        menu.addItem(NSMenuItem(title: "Quit Notchling", action: #selector(NSApplication.terminate(_:)), keyEquivalent: "q"))
        item.menu = menu
        statusItem = item
    }

    @objc private func chooseCharacter(_ sender: NSMenuItem) {
        guard let name = sender.representedObject as? String, let creature = Creature(rawValue: name) else { return }
        overlay?.setCreature(creature)
        for item in characterMenu.items { item.state = item == sender ? .on : .off }
    }

    @objc private func startDemo() { demoStart = Date() }
    @objc private func giveSnack() { overlay?.giveSnack() }

    @objc private func forget() {
        let blank = Memory()
        blank.save()
        overlay?.remember(blank)
        show(blank)
    }

    private func show(_ memory: Memory) {
        trustItem.title = memory.trustLine
        historyItem.title = memory.historyLine
    }

    @objc private func screensChanged() { overlay?.place() }

    private func tick() {
        if let real = sensor.angle() { lastAngle = real }
        var angle = lastAngle
        if let start = demoStart {
            if let fake = demoAngle(at: Date().timeIntervalSince(start)) { angle = fake } else { demoStart = nil }
        }
        let title = sensor.isAvailable ? "Lid: \(Int(lastAngle))°" : "No lid sensor on \(macModel())"
        if angleItem.title != title { angleItem.title = title }
        overlay?.feed(lid: angle, fake: demoStart != nil)
        if Date() >= nextPowerCheck {
            nextPowerCheck = Date().addingTimeInterval(2)
            if let power = Power.current() { overlay?.setPower(power) }
        }
    }

    private func demoAngle(at time: Double) -> Double? {
        guard let next = demo.firstIndex(where: { $0.time > time }), next > 0 else { return nil }
        let from = demo[next - 1], to = demo[next]
        let u = (time - from.time) / (to.time - from.time)
        return from.angle + (to.angle - from.angle) * u * u * (3 - 2 * u)
    }
}
