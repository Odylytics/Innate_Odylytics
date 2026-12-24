import SwiftUI

extension UIColor {
    convenience init(rgb: UInt32) {
        self.init(red: CGFloat(rgb >> 16 & 0xff) / 255, green: CGFloat(rgb >> 8 & 0xff) / 255, blue: CGFloat(rgb & 0xff) / 255, alpha: 1)
    }
}

extension Color {
    init(rgb: UInt32) { self.init(uiColor: UIColor(rgb: rgb)) }

    // the wallet: read off screenshots of the real app
    static let walletBlue = Color(rgb: 0x3880FF)
    static let walletText = Color(rgb: 0x30334A)
    static let walletSecondary = Color(rgb: 0x4D526C)
    static let walletLine = Color(rgb: 0xDADCE3)
    static let walletYellow = Color(rgb: 0xFBB01B)
    static let walletRed = Color(rgb: 0xC62828)
    static let walletSurface = Color(rgb: 0xF4F4F7)
    static let walletKeyboard = Color(rgb: 0xE4E6EB) // iOS's own keyboard grey

    // the Innate layer: docs/brand/asset-pack/colour-palette
    static let innateInk = Color(rgb: 0x071A1C)
    static let innateTeal = Color(rgb: 0x0F4F4C)
    static let innateJade = Color(rgb: 0x11B88F) // the signal colour on light surfaces
    static let innateMint = Color(rgb: 0x63E6BE)
    static let innateCoral = Color(rgb: 0xFF7A6B)
    static let innateAmber = Color(rgb: 0xF5B941)
}

/// Manrope stands in for the wallet's own font and is Innate's body font, so both layers use it. Sizes follow Dynamic Type.
extension Font {
    static func app(_ size: CGFloat, _ style: Font.TextStyle = .body) -> Font { .custom("Manrope-Regular", size: size, relativeTo: style) }
    static func appBold(_ size: CGFloat, _ style: Font.TextStyle = .body) -> Font { .custom("Manrope-Bold", size: size, relativeTo: style) }
}

/// Full-width pill button. The wallet draws its disabled state in grey with white text.
struct PillButton: ButtonStyle {
    var fill = Color.walletBlue
    var text = Color.white
    @Environment(\.isEnabled) private var isEnabled

    func makeBody(configuration: Configuration) -> some View {
        configuration.label
            .font(.appBold(16))
            .foregroundStyle(text)
            .frame(maxWidth: .infinity, minHeight: 46)
            .background(isEnabled ? fill : Color(rgb: 0xC9C8CE), in: .capsule)
            .opacity(configuration.isPressed ? 0.75 : 1)
    }
}

/// The spinner of a button at work. It has a name, or VoiceOver reads only "1".
struct Busy: View {
    var body: some View { ProgressView().accessibilityLabel("Đang xử lý") }
}

/// Under every screen with an OTP, eKYC or SmartBot step (rule of the team's video brief).
struct MockNote: View {
    var body: some View { Text("Bản mẫu, dịch vụ VNPT được mô phỏng").font(.app(13, .footnote)).opacity(0.75).frame(maxWidth: .infinity) }
}
