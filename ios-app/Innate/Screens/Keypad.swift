import SwiftUI
import UIKit

/// Innate's number pad, drawn like the iOS one. It has to be the app's own: iOS tells an app nothing about touches on the system keyboard.
/// UIKit, because only UITouch gives the hardware time and the size of each contact. Keep it out of scroll views: they hold touches back.
final class KeypadView: UIView {
    static let delete = "⌫"
    private static let layout = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", delete]
    private static let gap: CGFloat = 7

    var onPress: (KeyPress) -> Void = { _ in }

    private let cells: [String: KeyCell] = Dictionary(uniqueKeysWithValues: layout.filter { !$0.isEmpty }.map { ($0, KeyCell(key: $0)) })
    private var held: [UITouch: (key: String, down: TimeInterval, point: CGPoint, radius: CGFloat)] = [:]

    override init(frame: CGRect) {
        super.init(frame: frame)
        isMultipleTouchEnabled = true // fast typists press the next key before letting go of the last
        cells.values.forEach(addSubview)
    }
    required init?(coder: NSCoder) { fatalError("not used from a storyboard") }

    override func layoutSubviews() {
        super.layoutSubviews()
        let w = (bounds.width - 2 * Self.gap) / 3, h = (bounds.height - 3 * Self.gap) / 4
        for (i, key) in Self.layout.enumerated() {
            cells[key]?.frame = CGRect(x: CGFloat(i % 3) * (w + Self.gap), y: CGFloat(i / 3) * (h + Self.gap), width: w, height: h)
        }
    }

    private func refresh() {
        let down = Set(held.values.map(\.key))
        for (key, cell) in cells { cell.pressed = down.contains(key) }
    }

    /// The key under a point; half of each gap belongs to the key next to it.
    private func key(at p: CGPoint) -> String? {
        cells.first { $0.value.frame.insetBy(dx: -Self.gap / 2, dy: -Self.gap / 2).contains(p) }?.key
    }

    override func touchesBegan(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches.sorted(by: { $0.timestamp < $1.timestamp }) {
            guard let key = key(at: t.location(in: self)) else { continue }
            held[t] = (key, t.timestamp, t.location(in: nil), t.majorRadius)
        }
        refresh()
    }
    override func touchesEnded(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches.sorted(by: { $0.timestamp < $1.timestamp }) {
            guard let h = held.removeValue(forKey: t), let cell = cells[h.key] else { continue }
            // a finger that slid well off the key took the press back
            guard cell.frame.insetBy(dx: -24, dy: -24).contains(t.location(in: self)) else { continue }
            onPress(KeyPress(key: h.key, down: h.down, up: t.timestamp, point: h.point, radius: h.radius, frame: convert(cell.frame, to: nil)))
        }
        refresh()
    }
    override func touchesCancelled(_ touches: Set<UITouch>, with event: UIEvent?) {
        for t in touches { held[t] = nil }
        refresh()
    }

    /// The back swipe starts anywhere on the screen since iOS 26: on the keys it would cancel a sliding tap.
    override func gestureRecognizerShouldBegin(_ g: UIGestureRecognizer) -> Bool { !(g is UIPanGestureRecognizer) }
}

/// One key as iOS draws it: white, dark digit, letters under it. While pressed it is tinted with Innate's mint, and the digit stays as it is.
private final class KeyCell: UIView {
    private static let letters = ["2": "ABC", "3": "DEF", "4": "GHI", "5": "JKL", "6": "MNO", "7": "PQRS", "8": "TUV", "9": "WXYZ"]
    private let isDelete: Bool
    private let face: UIView

    init(key: String) {
        isDelete = key == KeypadView.delete
        if isDelete {
            face = UIImageView(image: UIImage(systemName: "delete.left", withConfiguration: UIImage.SymbolConfiguration(pointSize: 21)))
            face.contentMode = .center
        } else {
            let text = NSMutableAttributedString(string: key, attributes: [.font: UIFont.systemFont(ofSize: 25)])
            text.append(NSAttributedString(string: "\n" + (Self.letters[key] ?? " "), attributes: [.font: UIFont.systemFont(ofSize: 10, weight: .semibold), .kern: 2])) // 1 and 0 stand level with the others
            let label = UILabel()
            label.numberOfLines = 2
            label.attributedText = text
            label.textAlignment = .center
            label.textColor = .black
            face = label
        }
        super.init(frame: .zero)
        isUserInteractionEnabled = false
        layer.cornerRadius = 9
        layer.cornerCurve = .continuous
        backgroundColor = fill
        face.tintColor = .black
        addSubview(face)
        isAccessibilityElement = true
        accessibilityTraits = .keyboardKey
        accessibilityLabel = isDelete ? "Xoá" : key
    }
    required init?(coder: NSCoder) { fatalError("not used from a storyboard") }

    override func layoutSubviews() {
        super.layoutSubviews()
        face.frame = bounds
    }

    private var fill: UIColor { pressed ? UIColor(rgb: 0xB9F2E0) : isDelete ? .clear : .white }
    var pressed = false {
        didSet {
            guard pressed != oldValue else { return }
            // at once on the way down; the fade on the way up is one colour, run by Core Animation
            UIView.animate(withDuration: pressed ? 0 : 0.25, delay: 0, options: [.allowUserInteraction, .beginFromCurrentState]) { self.backgroundColor = self.fill }
        }
    }
}

/// The pad on its ground: the light grey of the iOS keyboard, with a little of Innate's mint in two opposite corners, top right and
/// bottom left. The ground stands still, so it costs nothing while someone types.
struct Keypad: View {
    var onPress: (KeyPress) -> Void

    var body: some View {
        Keys(onPress: onPress)
            .frame(height: 213)
            .padding(.horizontal, 6)
            .padding(.top, 12)
            .background {
                Color.walletKeyboard
                    .overlay { Self.glow(.topTrailing, reach: 0.65) }
                    .overlay { Self.glow(.bottomLeading, reach: 0.8) }
                    .clipShape(UnevenRoundedRectangle(topLeadingRadius: 24, topTrailingRadius: 24, style: .continuous))
                    .ignoresSafeArea(edges: .bottom)
            }
    }

    /// Reach is a share of the pad's width and height. The colour holds in the corner, then fades to nothing without an edge.
    private static func glow(_ corner: UnitPoint, reach: CGFloat) -> EllipticalGradient {
        let fade = stride(from: 0.0, through: 1, by: 0.1).map { (t: Double) in
            let left = 1 - t * t
            return Gradient.Stop(color: .innateMint.opacity(left * left / 2), location: t)
        }
        return EllipticalGradient(stops: fade, center: corner, startRadiusFraction: 0, endRadiusFraction: reach)
    }

    private struct Keys: UIViewRepresentable {
        var onPress: (KeyPress) -> Void
        func makeUIView(context: Context) -> KeypadView { KeypadView() }
        func updateUIView(_ v: KeypadView, context: Context) {
            v.onPress = onPress
            v.isUserInteractionEnabled = context.environment.isEnabled
        }
    }
}
