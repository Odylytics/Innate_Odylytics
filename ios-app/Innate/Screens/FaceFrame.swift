import SwiftUI

/// A drawn face in the scan oval. The simulation opens no camera: nobody's real face goes into the demo database.
struct FaceFrame: View {
    var scanning = false
    var color = Color.innateMint
    @Environment(\.accessibilityReduceMotion) private var reduceMotion

    var body: some View {
        GeometryReader { g in
            let w = g.size.width, h = g.size.height
            ZStack {
                Ellipse().fill(color.opacity(0.1))
                Person().stroke(color.opacity(0.85), style: StrokeStyle(lineWidth: 2.5, lineCap: .round)).clipShape(.ellipse)
                Ellipse().strokeBorder(color, lineWidth: 2.5)
                if scanning, !reduceMotion {
                    Capsule().fill(color).frame(width: w * 0.8, height: 3).phaseAnimator([-0.36, 0.36]) { bar, y in bar.offset(y: h * y) } animation: { _ in .easeInOut(duration: 0.6) }
                }
            }
        }
        .accessibilityHidden(true)
    }

    private struct Person: Shape {
        func path(in r: CGRect) -> Path { // drawn on 120 x 150, as in web/src/Check.tsx
            func p(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: r.width * x / 120, y: r.height * y / 150) }
            var s = Path()
            s.move(to: p(28, 146))
            s.addCurve(to: p(60, 116), control1: p(32, 124), control2: p(45, 116))
            s.addCurve(to: p(92, 146), control1: p(75, 116), control2: p(88, 124))
            s.addEllipse(in: CGRect(origin: p(35, 36), size: CGSize(width: r.width * 50 / 120, height: r.height * 68 / 150)))
            return s
        }
    }

    /// The same drawing as a JPEG: what the app sends where a real one would send a photo.
    @MainActor static var sample: Data {
        let r = ImageRenderer(content: FaceFrame(color: .innateTeal).frame(width: 240, height: 300).background(.white))
        return r.uiImage?.jpegData(compressionQuality: 0.8) ?? Data()
    }
}
