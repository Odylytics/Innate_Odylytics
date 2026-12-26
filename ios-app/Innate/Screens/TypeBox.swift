import SwiftUI
import UIKit

/// A question or a sentence, and the box to type into. In the product VNPT SmartBot shows it; the box has to be Innate's, because
/// SmartBot does not tell when each key was pressed. An answer is never sent to SmartBot.
struct TypeBox: View {
    let ask: String
    var label: String // what VoiceOver reads for the box
    var note: String?
    var busy: Bool
    var onSend: (Typed) -> Void
    @State private var typed = Typed()

    var body: some View {
        VStack(alignment: .leading, spacing: 14) {
            Text(ask).font(.appBold(20, .title3)).fixedSize(horizontal: false, vertical: true)
                .padding(16).frame(maxWidth: .infinity, alignment: .leading)
                .background(.white.opacity(0.1), in: .rect(cornerRadius: 14))
            TypeField(typed: $typed, label: label, onReturn: send)
                .frame(height: 52)
                .padding(.horizontal, 16)
                .overlay { RoundedRectangle(cornerRadius: 14).strokeBorder(Color.innateMint, lineWidth: 1.5) }
            Text(note ?? "Gõ từng phím như bạn vẫn gõ, không dùng gợi ý hay dán.").font(.app(14, .subheadline))
                .foregroundStyle(note == nil ? .white.opacity(0.78) : Color.innateAmber)
            Button(action: send) { if busy { Busy().tint(Color.innateInk) } else { Text("Gửi") } }
                .buttonStyle(PillButton(fill: .innateMint, text: .innateInk))
                .disabled(typed.text.isEmpty)
                .allowsHitTesting(!busy)
            MockNote()
        }
    }

    private func send() { if !busy, !typed.text.isEmpty { onSend(typed) } }
}

/// A plain text field without anything that types for the customer: no suggestions, no correction, no paste.
private struct TypeField: UIViewRepresentable {
    @Binding var typed: Typed
    var label: String
    var onReturn: () -> Void

    final class Field: UITextField {
        // no paste, no menu; only the order to put the keyboard away gets through
        override func canPerformAction(_ action: Selector, withSender sender: Any?) -> Bool { action == #selector(resignFirstResponder) }
        override func didMoveToWindow() {
            super.didMoveToWindow()
            if window != nil { becomeFirstResponder() }
        }
    }
    final class Coordinator: NSObject, UITextFieldDelegate {
        var parent: TypeField
        init(_ p: TypeField) { parent = p }
        @objc func changed(_ f: UITextField) { parent.typed.change(to: f.text ?? "", at: ProcessInfo.processInfo.systemUptime) }
        func textFieldShouldReturn(_ f: UITextField) -> Bool { parent.onReturn(); return false }
    }

    func makeCoordinator() -> Coordinator { Coordinator(self) }
    func makeUIView(context: Context) -> Field {
        let f = Field()
        f.delegate = context.coordinator
        f.addTarget(context.coordinator, action: #selector(Coordinator.changed), for: .editingChanged)
        f.autocorrectionType = .no
        f.spellCheckingType = .no
        f.inlinePredictionType = .no
        f.autocapitalizationType = .none
        f.smartInsertDeleteType = .no
        f.returnKeyType = .send
        f.keyboardAppearance = .dark
        f.textColor = .white
        f.tintColor = UIColor(rgb: 0x63E6BE)
        f.font = UIFont(name: "Manrope-Regular", size: 17)
        f.accessibilityLabel = label
        f.setContentCompressionResistancePriority(.defaultLow, for: .horizontal)
        return f
    }
    func updateUIView(_ f: Field, context: Context) { context.coordinator.parent = self }
}
