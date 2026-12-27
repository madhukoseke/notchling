import Foundation

/// Who lives in the notch. The raw value is the name creature.html knows it by.
enum Creature: String, CaseIterable {
    case notchling, ronin, lintel, sanba

    private static let key = "creature"

    static var saved: Creature {
        UserDefaults.standard.string(forKey: key).flatMap(Creature.init) ?? .notchling
    }

    func save() { UserDefaults.standard.set(rawValue, forKey: Self.key) }

    var title: String { rawValue.capitalized }
}
