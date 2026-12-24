import SwiftUI

/// Simulation of the VNPT Money sign-in and transfer with Innate added (VNPT AI Hackathon demo). Not a VNPT app: a fictional
/// customer, a test PIN checked on this phone, demo money, no VNPT service called. Flow: docs/product/flow.md.
@main struct InnateApp: App {
    @State private var signIn = SignIn()
    @State private var innate = InnateGuard()
    @State private var demo = Demo()

    var body: some Scene {
        WindowGroup {
            HomeView()
                .environment(signIn)
                .environment(innate)
                .environment(demo)
                .preferredColorScheme(.light) // the app it simulates has a light look only
                .task { await innate.api.hello() }
        }
    }
}
