import Foundation

/// An answer or a sentence being typed: the text, and when each key changed it. Suggestions, swipes and pastes put several letters in at once:
/// they have no rhythm, so they leave no event, and the server cannot read it when too few are left.
struct Typed: Equatable {
    private(set) var text = ""
    private(set) var events: [KeyEvent] = []
    private var start: TimeInterval?
    private var last = -TimeInterval.infinity
    private var key: (at: TimeInterval, text: String, events: Int) = (0, "", 0) // the current key: when, and what was there before it

    mutating func change(to new: String, at now: TimeInterval) {
        // One key of a Vietnamese keyboard may change the text twice (letters out, accented ones in): same moment, same key
        if now - last > 0.005 { key = (now, text, events.count) }
        (text, last) = (new, now)
        events.removeLast(events.count - key.events)
        guard new != key.text, new.count <= key.text.count + 1 else { return }
        let first = start ?? key.at
        start = first
        events.append(KeyEvent(t: ((key.at - first) * 10_000).rounded() / 10, kind: new.count < key.text.count ? .delete : .key))
    }

    static func == (a: Typed, b: Typed) -> Bool { a.text == b.text && a.events == b.events }
}
