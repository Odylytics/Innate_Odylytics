import Foundation

/// The touch part of Innate: when each key of the password pad is pressed and released, and where the finger lands relative to the
/// key. Same fields as web/src/capture.ts (ms since the start, positions in points), without what would give the password away: the
/// key label is always "*", and positions start at the middle of the key, not at the corner of the screen. The models only use times
/// and offsets.
final class Recorder {
    private let start: TimeInterval
    private(set) var taps: [Tap] = []

    /// `start` and every press are on the system-uptime clock, the one UITouch.timestamp uses.
    init(start: TimeInterval = ProcessInfo.processInfo.systemUptime) { self.start = start }

    /// ms since the start, to 0.1 ms
    private func ms(_ at: TimeInterval) -> Double { max(0, ((at - start) * 10_000).rounded() / 10) }

    func add(_ press: KeyPress) {
        func r(_ v: CGFloat) -> Double { (Double(v) * 10).rounded() / 10 }
        let down = ms(press.down)
        // key centre 0/0: where the key is on the screen would tell which digit it is
        taps.append(Tap(key: "*", tDown: down, tUp: max(down, ms(press.up)),
                        x: r(press.point.x - press.frame.midX), y: r(press.point.y - press.frame.midY), w: r(press.radius * 2), h: r(press.radius * 2),
                        keyCx: 0, keyCy: 0, keyW: r(press.frame.width), keyH: r(press.frame.height)))
    }
    func removeLast() { _ = taps.popLast() }
}

/// One finished key press, positions in window coordinates. It stays on the phone: only what Recorder makes of it is sent.
struct KeyPress {
    var key: String
    var down, up: TimeInterval
    var point: CGPoint
    var radius: CGFloat
    var frame: CGRect
}
