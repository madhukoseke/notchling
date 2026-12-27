import AppKit
import WebKit

/// A transparent, click-through strip down the middle of the built-in display.
/// It never takes focus and never blocks clicks.
final class NotchOverlay: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
    private let panel: NSPanel
    private let web: WKWebView
    private var ready = false
    private var sentPower: Power?
    /// Called when the creature's opinion of you changes.
    var onMemory: ((Memory) -> Void)?
    private var notch = CGSize(width: 185, height: 32)
    private(set) var creature = Creature.saved

    override init() {
        panel = NSPanel(contentRect: .zero, styleMask: [.borderless, .nonactivatingPanel],
                        backing: .buffered, defer: false)
        web = WKWebView(frame: .zero, configuration: WKWebViewConfiguration())
        super.init()

        panel.isOpaque = false
        panel.backgroundColor = .clear
        panel.hasShadow = false
        panel.hidesOnDeactivate = false
        panel.ignoresMouseEvents = true
        panel.isReleasedWhenClosed = false
        panel.level = NSWindow.Level(rawValue: NSWindow.Level.mainMenu.rawValue + 3)
        panel.collectionBehavior = [.canJoinAllSpaces, .fullScreenAuxiliary, .stationary, .ignoresCycle]

        web.setValue(false, forKey: "drawsBackground")
        web.navigationDelegate = self
        web.configuration.userContentController.add(self, name: "memory")
        panel.contentView = web

        place()
        if let page = Bundle.main.url(forResource: "creature", withExtension: "html") {
            web.loadFileURL(page, allowingReadAccessTo: page.deletingLastPathComponent())
        } else {
            NSLog("Notchling: creature.html is missing. Build with build.sh, not swift run.")
        }
    }

    /// Prefers the display that has a real notch.
    private var screen: NSScreen? {
        NSScreen.screens.first { $0.safeAreaInsets.top > 0 } ?? NSScreen.main
    }

    func place() {
        guard let screen else { return }
        let full = screen.frame
        if screen.safeAreaInsets.top > 0,
           let left = screen.auxiliaryTopLeftArea, let right = screen.auxiliaryTopRightArea {
            notch = CGSize(width: full.width - left.width - right.width + 4, height: screen.safeAreaInsets.top)
        } else {
            notch = CGSize(width: 185, height: 32)
        }
        let width = min(960, full.width)
        panel.setFrame(NSRect(x: full.midX - width / 2, y: full.minY, width: width, height: full.height), display: true)
        panel.orderFrontRegardless()
        sendGeometry()
    }

    func feed(lid: Double, fake: Bool) {
        guard ready else { return }
        let mouse = NSEvent.mouseLocation
        let x = mouse.x - panel.frame.minX
        let y = panel.frame.maxY - mouse.y
        web.evaluateJavaScript("feed(\(lid),\(x),\(y),\(fake))", completionHandler: nil)
    }

    func setPower(_ power: Power) {
        guard ready, power != sentPower else { return }
        sentPower = power
        web.evaluateJavaScript("power(\(power.level),\(power.isPluggedIn))", completionHandler: nil)
    }

    func setCreature(_ new: Creature) {
        new.save()
        creature = new
        sendCreature()
    }

    private func sendCreature() {
        guard ready else { return }
        web.evaluateJavaScript("character('\(creature.rawValue)')", completionHandler: nil)
    }

    func giveSnack() {
        web.evaluateJavaScript("n.feedSnack()", completionHandler: nil)
    }

    func remember(_ memory: Memory) {
        web.evaluateJavaScript("n.remember(\(memory.json))", completionHandler: nil)
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let values = message.body as? [String: Double] else { return }
        let memory = Memory(values)
        memory.save()
        onMemory?(memory)
    }

    func webView(_ webView: WKWebView, didFinish navigation: WKNavigation!) {
        ready = true
        sentPower = nil
        sendGeometry()
        remember(Memory.load())
        if creature != .notchling { sendCreature() }
    }

    func webViewWebContentProcessDidTerminate(_ webView: WKWebView) {
        ready = false
        webView.reload()
    }

    private func sendGeometry() {
        guard ready else { return }
        web.evaluateJavaScript("geometry(\(notch.width),\(notch.height))", completionHandler: nil)
    }
}
