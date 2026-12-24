import Foundation
import LocalAuthentication
import Testing
@testable import Innate

// The agreed flow (docs/product/flow.md) as the app plays it. The rules and the scoring are the API's and have their own
// tests (contests/vnpt-ai-hackathon/mvp/tests); here a fake server answers.

private func press(_ key: String, down: TimeInterval, up: TimeInterval) -> KeyPress {
    KeyPress(key: key, down: down, up: up, point: CGPoint(x: 64.26, y: 701), radius: 10, frame: CGRect(x: 6, y: 680, width: 125, height: 48))
}
/// The test password, one key every `gap` seconds
private func entry(gap: TimeInterval = 0.2) -> Recorder {
    let r = Recorder(start: 0)
    for (i, c) in Customer.password.enumerated() { r.add(press(String(c), down: Double(i) * gap, up: Double(i) * gap + 0.1)) }
    return r
}
/// A sentence copied key by key
private func copied(_ text: String) -> Typed {
    var t = Typed()
    for i in 1...text.count { t.change(to: String(text.prefix(i)), at: Double(i) * 0.15) }
    return t
}

/// Gives its answers in order and keeps what the app sent. Out of answers = no connection.
@MainActor private final class FakeServer {
    private(set) var sent: [(path: String, body: Data)] = []
    private var answers: [(status: Int, json: String)]
    init(_ answers: (Int, String)...) { self.answers = answers.map { ($0.0, $0.1) } }

    var api: API { API(baseURL: URL(string: "http://test")!) { req in try await self.answer(req) } }
    private func answer(_ req: URLRequest) throws -> (Data, URLResponse) {
        sent.append((req.url!.path(), req.httpBody ?? Data()))
        guard !answers.isEmpty else { throw URLError(.notConnectedToInternet) }
        let a = answers.removeFirst()
        return (Data(a.json.utf8), HTTPURLResponse(url: req.url!, statusCode: a.status, httpVersion: nil, headerFields: nil)!)
    }
    func json(_ i: Int) throws -> [String: Any] { try #require(JSONSerialization.jsonObject(with: sent[i].body) as? [String: Any]) }
}

@MainActor private func guardian(_ server: FakeServer, setUp: InnateGuard.SetUp = .none) throws -> InnateGuard {
    let store = try #require(UserDefaults(suiteName: "innate.tests"))
    store.removePersistentDomain(forName: "innate.tests")
    store.set("KH-1", forKey: "innate.customer")
    store.set(try JSONEncoder().encode(setUp), forKey: "innate.setup")
    return InnateGuard(api: server.api, store: store)
}

@Suite("Ghi nhịp") struct Recording {
    @Test func keepsTimesAndOffsets() throws {
        let r = Recorder(start: 100)
        r.add(press("1", down: 100.5, up: 100.5871))
        let t = try #require(r.taps.first)
        #expect((t.tDown, t.tUp) == (500, 587.1))
        #expect((t.x, t.y, t.w) == (-4.2, -3, 20)) // from the middle of the key
        #expect((t.keyCx, t.keyCy, t.keyW, t.keyH) == (0, 0, 125, 48))
    }

    @Test func theSameTouchOnAnotherKeyLooksTheSame() {
        func sent(_ key: String, at corner: CGPoint) -> [Tap] {
            let r = Recorder(start: 0), frame = CGRect(origin: corner, size: CGSize(width: 125, height: 48))
            r.add(KeyPress(key: key, down: 1, up: 1.1, point: CGPoint(x: frame.midX - 4, y: frame.midY + 2), radius: 10, frame: frame))
            return r.taps
        }
        #expect(sent("1", at: CGPoint(x: 6, y: 680)) == sent("9", at: CGPoint(x: 270, y: 790)))
    }

    @Test func deletingADigitDropsItsTap() {
        let r = Recorder(start: 0)
        r.add(press("1", down: 1, up: 1.1))
        r.add(press("2", down: 2, up: 2.1))
        r.removeLast()
        #expect(r.taps.map(\.tDown) == [1000])
    }

    @Test func aCopiedSentenceKeepsOnlyTimesAndKinds() {
        var t = Typed()
        t.change(to: "t", at: 10)
        t.change(to: "tr", at: 10.2)
        t.change(to: "t", at: 10.35)
        #expect(t.text == "t")
        #expect(t.events == [KeyEvent(t: 0, kind: .key), KeyEvent(t: 200, kind: .key), KeyEvent(t: 350, kind: .delete)])
    }

    @Test func aSuggestionOrPasteLeavesNoRhythm() {
        var t = Typed()
        t.change(to: "t", at: 1)
        t.change(to: "trời đẹp quá", at: 2)
        #expect(t.text == "trời đẹp quá")
        #expect(t.events.count == 1)
    }

    @Test func oneTelexKeyIsOneKey() {
        var t = Typed()
        t.change(to: "tro", at: 1) // three letters at once: no event
        t.change(to: "t", at: 2) // the "w" key takes "ro" out...
        t.change(to: "trơ", at: 2.0001) // ...and puts "rơ" in
        #expect(t.events == [KeyEvent(t: 0, kind: .key)])
    }

    @Test func theReplayKeepsTheTypedPaceButIsNeverLong() {
        #expect(abs(RhythmLine.replayTime(entry(gap: 0.2).taps) - 1.1) < 0.001)
        #expect(RhythmLine.replayTime(entry(gap: 3).taps) == 2.2)
        #expect(RhythmLine.replayTime([]) == 0)
    }
}

@Suite("Chuẩn bị") @MainActor struct SetUp {
    @Test func onePhotoThenPasswordsThenSentences() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#),
                                (200, #"{"enrolled":1,"needed":3,"ready":false}"#), (200, #"{"enrolled":2,"needed":3,"ready":false}"#), (200, #"{"enrolled":3,"needed":3,"ready":true}"#),
                                (200, #"{"phrase":"tuần này trời nắng đẹp quá","enrolled":0,"needed":3}"#), (200, #"{"enrolled":3,"needed":3,"ready":true}"#))
        let innate = try guardian(server)
        try await innate.start(photo: Data([1]))
        #expect(innate.setUp == .password(done: 0, of: 3))
        try await innate.learn(entry())
        try await innate.learn(entry())
        #expect(innate.setUp == .password(done: 2, of: 3))
        try await innate.learn(entry())
        #expect(innate.setUp == .sentences(done: 0, of: 3) && !innate.ready)
        let phrase = try #require(try await innate.nextSentence())
        try await innate.learn(copied(phrase))
        #expect(innate.ready)
        #expect(server.sent.map(\.path) == ["/api/customers"] + Array(repeating: "/api/customers/KH-7/enroll", count: 3) + Array(repeating: "/api/customers/KH-7/sentence", count: 2))
    }

    @Test func thePhotoIsAFormWithConsent() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#))
        try await guardian(server).start(photo: FaceFrame.sample)
        let body = String(decoding: server.sent[0].body, as: UTF8.self)
        #expect(body.contains("name=\"consent\"\r\n\r\ntrue"))
        #expect(FaceFrame.sample.starts(with: [0xFF, 0xD8, 0xFF])) // the server takes JPEG or PNG only
    }

    @Test func aLostAnswerDoesNotBlockSetUp() async throws {
        let server = FakeServer((409, "{}"), (409, "{}"))
        let innate = try guardian(server, setUp: .password(done: 2, of: 3))
        try await innate.learn(entry())
        #expect(innate.setUp == .sentences(done: 0, of: 3))
        #expect(try await innate.nextSentence() == nil)
        #expect(innate.ready)
    }

    @Test func startingOverForgetsTheOwner() throws {
        let innate = try guardian(FakeServer(), setUp: .ready)
        #expect(innate.ready)
        innate.forget()
        #expect(innate.setUp == .none)
    }
}

@Suite("Cửa: đăng nhập") @MainActor struct TheDoor {
    @Test(arguments: [LAError.userFallback, .authenticationFailed, .biometryLockout, .biometryNotEnrolled])
    func aFailedFaceLeadsToThePassword(code: LAError.Code) { #expect(SignIn.passwordFollows(LAError(code))) }
    @Test func aCancelledScanStaysOnTheHomePage() { #expect(!SignIn.passwordFollows(LAError(.userCancel))) }

    @Test func aMatchingFaceOpensWithoutAScore() async throws {
        let server = FakeServer((200, #"{"session":"s1","access":"open"}"#))
        let door = try await guardian(server, setUp: .ready).faceMatched()
        #expect(door == Door(access: .open, session: "s1"))
        #expect(server.sent[0].path == "/api/customers/KH-1/signin/face")
    }

    @Test func thePasswordNeverLeavesThePhone() async throws {
        let server = FakeServer((200, #"{"session":"s1","access":"open"}"#))
        _ = try await guardian(server, setUp: .ready).check(entry(), remoteControl: true)
        let body = try server.json(0), taps = try #require(body["taps"] as? [[String: Any]])
        #expect(taps.count == 6)
        #expect(taps.allSatisfy { $0["key"] as? String == "*" })
        #expect(Set(taps[0].keys) == ["key", "t_down", "t_up", "x", "y", "w", "h", "key_cx", "key_cy", "key_w", "key_h"]) // backend/app/schemas.py, PinTap
        #expect(body["face_failed"] as? Int == 3)
        #expect(body["remote_control"] as? Bool == true)
    }

    @Test(arguments: [
        (#"{"session":"s1","access":"open"}"#, InnateStep.Phase.owner),
        (#"{"session":"s1","access":"copy","phrase":"trời trong gió mát"}"#, .sentence("trời trong gió mát")),
        (#"{"access":"copy","phrase":"câu khác","retry":true}"#, .sentence("câu khác")),
        (#"{"access":"copy"}"#, .staff), // no sentence to copy: a person, never a pass
        (#"{"session":"s1","access":"staff"}"#, .staff),
        (#"{"session":"s1","access":"stopped"}"#, .stopped),
    ]) func whatComesAfterThePassword(json: String, phase: InnateStep.Phase) throws {
        #expect(InnateSheet.phase(after: try API.decoder.decode(Door.self, from: Data(json.utf8))) == phase)
    }

    @Test func theCopiedSentenceGoesToItsSession() async throws {
        let server = FakeServer((200, #"{"access":"staff"}"#))
        let door = try await guardian(server, setUp: .ready).check(copied("trời trong"), session: "s1")
        #expect(door.access == .staff)
        #expect(server.sent[0].path == "/api/sessions/s1/copy")
        let body = try server.json(0)
        #expect(body["text"] as? String == "trời trong")
        #expect((body["events"] as? [[String: Any]])?.count == 10)
    }

    @Test func anOutageIsNeverAPass() async throws {
        let innate = try guardian(FakeServer(), setUp: .ready)
        await #expect(throws: APIError(status: 0)) { try await innate.check(entry(), remoteControl: false) }
        await #expect(throws: APIError(status: 0)) { try await innate.faceMatched() }
    }
    @Test func anUnknownAnswerIsNeverAPass() async throws {
        let innate = try guardian(FakeServer((200, #"{"session":"s1","access":"maybe"}"#)), setUp: .ready)
        await #expect(throws: DecodingError.self) { try await innate.check(entry(), remoteControl: false) }
    }
}

@Suite("Két: chuyển tiền") @MainActor struct TheVault {
    @Test func theOrderCarriesTheSessionAndTheContext() async throws {
        let server = FakeServer((200, #"{"id":"t1","status":"held","amount":9000000,"recipient":"Tài khoản mới"}"#))
        let t = try await server.api.transfer(Order(session: "s1", amount: 9_000_000, recipient: "Tài khoản mới", remoteControl: true, callActive: false, pauseMs: 1200))
        #expect(t.status == .held)
        let body = try server.json(0)
        #expect(Set(body.keys) == ["session", "amount", "recipient", "remote_control", "call_active", "pause_ms"]) // no password, no score
    }

    @Test func eachCheckBringsWhatItNeeds() throws {
        func parse(_ s: String) throws -> Transfer { try API.decoder.decode(Transfer.self, from: Data(s.utf8)) }
        let otp = try parse(#"{"id":"t","status":"otp","amount":500000,"recipient":"Mẹ","tries_left":3,"demo_otp":"482913"}"#)
        #expect(otp.demoOtp == "482913" && otp.triesLeft == 3)
        let face = try parse(#"{"id":"t","status":"face","amount":2000000,"recipient":"A","tries_left":2}"#)
        #expect(face.status == .face && face.triesLeft == 2)
        let talk = try parse(#"{"id":"t","status":"dialogue","amount":9000000,"recipient":"A","opening":null,"question":{"id":"source","text":"Bạn nhận được số tài khoản này bằng cách nào?","options":[{"id":"read_on_phone","text":"Có người đọc qua điện thoại"}]},"retry":false}"#)
        #expect(talk.question?.options.first?.id == "read_on_phone")
    }

    @Test(arguments: [Transfer.Status.waiting, .staff, .held, .cancelled, .otp, .face, .dialogue])
    func onlyAFinishedTransferSaysTheMoneyLeft(status: Transfer.Status) {
        let end = TransferView.ending(Transfer(id: "t", status: status, amount: 9_000_000, recipient: "A"))
        #expect(!end.title.hasPrefix("Đã chuyển") && end.text.contains("Tiền vẫn ở trong tài khoản"))
    }
    @Test func aFinishedTransferSaysHowMuchAndToWhom() {
        let end = TransferView.ending(Transfer(id: "t", status: .done, amount: 500_000, recipient: "Mẹ"))
        #expect(end.title == "Đã chuyển 500.000 ₫" && end.text == "tới Mẹ")
    }

    /// What the customer reads never names a suspicion or a score: a thief holding the phone reads it too.
    @Test(arguments: [Transfer.Status.waiting, .staff, .held]) func aHeldTransferDoesNotSayWhy(status: Transfer.Status) {
        let end = TransferView.ending(Transfer(id: "t", status: status, amount: 1, recipient: "A"))
        for word in ["nghi", "điểm", "nhịp", "điều khiển", "lừa"] { #expect(!(end.title + end.text).contains(word)) }
    }
}

/// The four scenes of contests/vnpt-ai-hackathon/notes/video-brief.md
@Suite("Bốn cảnh") @MainActor struct Scenes {
    @Test(arguments: [
        (Demo.Scene.owner, false, false, Demo.Camera.owner, 500_000),
        (.knowsPassword, false, false, .other, 2_000_000),
        (.malware, false, true, .owner, 9_000_000),
        (.scamCall, true, false, .owner, 9_000_000),
    ]) func setTheSwitches(scene: Demo.Scene, call: Bool, remote: Bool, camera: Demo.Camera, amount: Int) {
        let demo = Demo()
        demo.scene = scene
        #expect((demo.callActive, demo.remoteControl, demo.camera, demo.amount) == (call, remote, camera, amount))
        #expect((demo.recipient == "Mẹ") == (scene == .owner)) // the others go to an account the server has never seen
    }
}
