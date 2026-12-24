import SwiftUI

/// Always on screen, so nobody takes this for the real wallet and types a real PIN. Tap it for the test PIN and the switches.
struct SimulationTag: View {
    @State private var open = false

    var body: some View {
        Button("Mô phỏng", systemImage: "info.circle") { open = true }
            .labelStyle(.titleAndIcon) // a toolbar would drop the words
            .fixedSize()
            .font(.appBold(13, .footnote))
            .foregroundStyle(Color.walletText)
            .padding(.horizontal, 12)
            .frame(minHeight: 32)
            .background(.white.opacity(0.92), in: .capsule)
            .overlay(Capsule().strokeBorder(Color.walletLine))
            .contentShape(.rect.inset(by: -6))
            .sheet(isPresented: $open) { DemoPanel() }
    }
}

/// Director's desk: which scene is played, and what the phone reports in it.
struct DemoPanel: View {
    @Environment(Demo.self) private var demo
    @Environment(InnateGuard.self) private var innate
    @Environment(SignIn.self) private var signIn
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        @Bindable var demo = demo
        NavigationStack {
            Form {
                Section {
                    LabeledContent("Mã PIN thử") { Text(Customer.pin).monospacedDigit().textSelection(.enabled) }
                } footer: { Text("Đây không phải app VNPT Money. Đừng nhập mã PIN thật. Tiền và dịch vụ VNPT đều là mô phỏng.") }
                Section("Cảnh") {
                    Picker("Cảnh", selection: $demo.scene) { ForEach(Demo.Scene.allCases) { Text($0.title).tag($0) } }.pickerStyle(.inline).labelsHidden()
                    Text(demo.scene.hint).font(.footnote).foregroundStyle(.secondary)
                }
                Section {
                    Toggle("Đang có cuộc gọi", isOn: $demo.callActive)
                    Toggle("Máy bị điều khiển từ xa", isOn: $demo.remoteControl)
                    Toggle("Tài khoản nhận bị cảnh báo", isOn: $demo.recipientFlagged)
                    Picker("Người trước camera eKYC", selection: $demo.camera) { ForEach(Demo.Camera.allCases) { Text($0.title).tag($0) } }
                } header: { Text("Điện thoại báo gì") } footer: { Text("Chọn cảnh thì các công tắc này tự đổi theo.") }
                Section {
                    Toggle("Hiện lớp Innate khi chấm nhịp", isOn: $demo.showsCheck)
                } footer: { Text("Tắt thì chủ ví gõ đúng nhịp là vào thẳng trang chủ. Chỉ khi thấy khác lạ Innate mới hiện ra.") }
                Section {
                    Button("Thiết lập Innate lại từ đầu", role: .destructive) {
                        innate.forget()
                        signIn.signOut()
                        demo.scene = .owner // set-up needs the owner in front of the camera
                        dismiss()
                    }
                }
            }
            .onChange(of: demo.scene) { signIn.refill() }
            .navigationTitle("Bản mô phỏng của Odylytics")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .confirmationAction) { Button("Xong") { dismiss() } } }
        }
    }
}
