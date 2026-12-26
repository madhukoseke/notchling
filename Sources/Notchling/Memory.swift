import Foundation

/// What the creature remembers about you. Kept in this Mac's user defaults and nowhere else.
struct Memory {
    private static let key = "memory"
    private var values: [String: Double]

    init(_ values: [String: Double] = [:]) {
        self.values = ["trust": 50, "squashes": 0, "slams": 0, "pets": 0].merging(values) { $1 }
    }

    static func load() -> Memory {
        Memory(UserDefaults.standard.dictionary(forKey: key) as? [String: Double] ?? [:])
    }

    func save() { UserDefaults.standard.set(values, forKey: Self.key) }

    var json: String {
        let data = try? JSONSerialization.data(withJSONObject: values)
        return data.map { String(decoding: $0, as: UTF8.self) } ?? "{}"
    }

    /// For example "Trust ♥♥♥♡♡".
    var trustLine: String {
        let hearts = Int(((values["trust"] ?? 50) / 20).rounded())
        return "Trust " + String(repeating: "♥", count: hearts) + String(repeating: "♡", count: 5 - hearts)
    }

    var historyLine: String {
        func count(_ key: String) -> Int { Int(values[key] ?? 0) }
        return "Squashed \(count("squashes")) · Slammed \(count("slams")) · Petted \(count("pets"))"
    }
}
