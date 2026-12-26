import Foundation
import LocalAuthentication
import Testing
@testable import Innate

// The agreed flow (docs/product/flow.md) as the app plays it. The rules and the scoring are the API's and have their own
// tests (contests/vnpt-ai-hackathon/mvp/tests); here a fake server answers.

private func press(_ key: String, down: TimeInterval, up: TimeInterval) -> KeyPress {
    KeyPress(key: key, down: down, up: up, point: CGPoint(x: 64.26, y: 701), radius: 10, frame: CGRect(x: 6, y: 680, width: 125, height: 48))
}
/// The test PIN, one key every `gap` seconds
private func entry(gap: TimeInterval = 0.2) -> Recorder {
    let r = Recorder(start: 0)
    for (i, c) in Customer.pin.enumerated() { r.add(press(String(c), down: Double(i) * gap, up: Double(i) * gap + 0.1)) }
    return r
}
/// A text typed key by key
private func typed(_ text: String) -> Typed {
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

/// `owner`: the customer whose set-up is finished; nil = Innate is off. Each test has its own store.
@MainActor private func guardian(_ server: FakeServer, owner: String? = nil, store: UserDefaults? = nil) throws -> InnateGuard {
    let store = try store ?? emptyStore()
    if let owner { store.set(owner, forKey: "innate.owner") }
    return InnateGuard(api: server.api, store: store)
}
private func emptyStore() throws -> UserDefaults { try #require(UserDefaults(suiteName: "innate.tests.\(UUID().uuidString)")) }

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

    @Test func typingKeepsOnlyTimesAndKinds() {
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
    @Test func aLiveFaceThenPinsThenChosenQuestions() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#), (200, #"{"ok":true,"next":"signin"}"#),
                                (200, #"{"enrolled":1,"needed":3,"ready":false}"#), (200, #"{"enrolled":2,"needed":3,"ready":false}"#), (200, #"{"enrolled":3,"needed":3,"ready":true}"#),
                                (200, #"{"questions":[{"id":"dish","text":"Món bạn hay nấu cuối tuần?"}],"enrolled":2,"needed":3}"#),
                                (200, #"{"enrolled":3,"needed":3,"ready":true}"#), (200, #"{"questions":[],"enrolled":3,"needed":3}"#))
        let store = try emptyStore(), innate = try guardian(server, store: store)
        #expect(try await innate.start(photo: Data([1]), live: "match"))
        #expect(innate.setUp == .pin(done: 0, of: 3))
        try await innate.learn(entry())
        try await innate.learn(entry())
        #expect(innate.setUp == .pin(done: 2, of: 3))
        #expect(try guardian(server, store: store).setUp == .none) // the app was closed half-way: from the start, with the face
        try await innate.learn(entry())
        #expect(innate.setUp == .answers(done: 0, of: 3) && !innate.ready)
        let question = try #require(try await innate.nextQuestions()?.first)
        #expect(innate.setUp == .answers(done: 2, of: 3))
        try await innate.learn(typed("canh chua cá lóc"), for: question)
        #expect(try await innate.nextQuestions() == nil && innate.ready)
        #expect(try server.json(6)["question"] as? String == "dish")
        #expect(try guardian(server, store: store).ready)
        #expect(server.sent.map(\.path) == ["/api/customers", "/api/customers/KH-7/recover"] + Array(repeating: "/api/customers/KH-7/enroll", count: 3) + Array(repeating: "/api/customers/KH-7/answers", count: 3))
    }

    /// Someone who knows the PIN but is not the owner must not teach Innate a rhythm.
    @Test func anotherFaceCannotTurnInnateOn() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#), (200, #"{"ok":false,"next":"staff"}"#)), innate = try guardian(server)
        #expect(try await innate.start(photo: Data([1]), live: "mismatch") == false)
        #expect(innate.setUp == .none)
        #expect(String(decoding: server.sent[1].body, as: UTF8.self).contains("name=\"simulate\"\r\n\r\nmismatch"))
    }

    @Test func thePhotoIsAFormWithConsent() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#), (200, #"{"ok":true,"next":"signin"}"#))
        _ = try await guardian(server).start(photo: FaceFrame.sample, live: "match")
        let body = String(decoding: server.sent[0].body, as: UTF8.self)
        #expect(body.contains("name=\"consent\"\r\n\r\ntrue"))
        #expect(FaceFrame.sample.starts(with: [0xFF, 0xD8, 0xFF])) // the server takes JPEG or PNG only
    }

    @Test func aLostAnswerDoesNotBlockSetUp() async throws {
        let server = FakeServer((200, #"{"id":"KH-7","needed":3}"#), (200, #"{"ok":true,"next":"signin"}"#), (409, "{}"), (409, "{}"), (200, #"{"questions":[],"enrolled":3,"needed":3}"#))
        let innate = try guardian(server)
        _ = try await innate.start(photo: Data([1]), live: "match")
        try await innate.learn(entry())
        #expect(innate.setUp == .answers(done: 0, of: 3))
        try await innate.learn(typed("canh chua cá lóc"), for: Question(id: "dish", text: ""))
        #expect(try await innate.nextQuestions() == nil && innate.ready)
    }

    @Test func startingOverForgetsTheOwner() throws {
        let store = try emptyStore(), innate = try guardian(FakeServer(), owner: "KH-1", store: store)
        #expect(innate.ready)
        innate.forget()
        #expect(innate.setUp == .none)
        #expect(try guardian(FakeServer(), store: store).setUp == .none)
    }
}

@Suite("Cửa: đăng nhập") @MainActor struct TheDoor {
    @Test(arguments: [LAError.userFallback, .authenticationFailed, .biometryLockout, .biometryNotEnrolled])
    func aFailedFaceLeadsToThePin(code: LAError.Code) { #expect(SignIn.pinFollows(LAError(code))) }
    @Test func aCancelledScanStaysOnTheHomePage() { #expect(!SignIn.pinFollows(LAError(.userCancel))) }

    @Test func aMatchingFaceOpensWithoutAScore() async throws {
        let server = FakeServer((200, #"{"session":"s1","access":"open"}"#))
        let door = try await guardian(server, owner: "KH-1").faceMatched()
        #expect(door == Door(access: .open, session: "s1"))
        #expect(server.sent[0].path == "/api/customers/KH-1/signin/face")
    }

    @Test func thePinNeverLeavesThePhone() async throws {
        let server = FakeServer((200, #"{"session":"s1","access":"open"}"#))
        _ = try await guardian(server, owner: "KH-1").check(entry(), remoteControl: true)
        let body = try server.json(0), taps = try #require(body["taps"] as? [[String: Any]])
        #expect(taps.count == 6)
        #expect(taps.allSatisfy { $0["key"] as? String == "*" })
        #expect(Set(taps[0].keys) == ["key", "t_down", "t_up", "x", "y", "w", "h", "key_cx", "key_cy", "key_w", "key_h"]) // backend/app/schemas.py, PinTap
        #expect(body["face_failed"] as? Int == 3)
        #expect(body["remote_control"] as? Bool == true)
    }

    @Test(arguments: [
        (#"{"session":"s1","access":"open"}"#, InnateStep.Phase.owner(byFace: false)),
        (#"{"session":"s1","access":"question","question":"Món bạn hay nấu cuối tuần?"}"#, .question("Món bạn hay nấu cuối tuần?")),
        (#"{"session":"s1","access":"question"}"#, .closed(face: true)), // no question to answer: closed, never a pass
        (#"{"access":"copy","phrase":"trời trong gió mát"}"#, .sentence("trời trong gió mát")),
        (#"{"access":"copy","phrase":"câu khác","retry":true}"#, .sentence("câu khác")),
        (#"{"access":"copy"}"#, .closed(face: true)), // no sentence to copy: closed, never a pass
        (#"{"session":"s1","access":"staff"}"#, .closed(face: true)),
        (#"{"session":"s1","access":"stopped"}"#, .closed(face: false)), // a phone in other hands: its own check proves nothing
    ]) func whatComesAfterThePin(json: String, phase: InnateStep.Phase) throws {
        #expect(InnateSheet.phase(after: try API.decoder.decode(Door.self, from: Data(json.utf8))) == phase)
    }

    @Test func theAnswerGoesToItsSessionWithoutTheQuestion() async throws {
        let server = FakeServer((200, #"{"access":"copy","phrase":"trời trong"}"#))
        let door = try await guardian(server, owner: "KH-1").answer(typed("canh chua"), session: "s1")
        #expect(door.access == .copy && door.phrase == "trời trong")
        #expect(server.sent[0].path == "/api/sessions/s1/answer")
        #expect(Set(try server.json(0).keys) == ["text", "events"])
    }

    @Test func theCopiedSentenceGoesToItsSession() async throws {
        let server = FakeServer((200, #"{"access":"staff"}"#))
        let door = try await guardian(server, owner: "KH-1").copy(typed("trời trong"), session: "s1")
        #expect(door.access == .staff)
        #expect(server.sent[0].path == "/api/sessions/s1/copy")
        let body = try server.json(0)
        #expect(body["text"] as? String == "trời trong")
        #expect((body["events"] as? [[String: Any]])?.count == 10)
    }

    @Test func askingForAPersonClosesTheDoor() async throws {
        let server = FakeServer((200, #"{"access":"staff"}"#))
        let door = try await guardian(server, owner: "KH-1").askStaff(session: "s1")
        #expect(InnateSheet.phase(after: door) == .closed(face: true))
        #expect(server.sent[0].path == "/api/sessions/s1/staff")
    }

    @Test func aLiveFaceOpensAClosedDoor() async throws {
        let server = FakeServer((200, #"{"ok":true,"next":"signin"}"#), (200, #"{"session":"s2","access":"open"}"#))
        #expect(try await guardian(server, owner: "KH-1").reopen(photo: Data([1]), live: "match") == Door(access: .open, session: "s2"))
        #expect(server.sent.map(\.path) == ["/api/customers/KH-1/recover", "/api/customers/KH-1/signin/face"])
    }
    @Test func anotherFaceLeavesItClosed() async throws {
        let server = FakeServer((200, #"{"ok":false,"next":"staff"}"#))
        #expect(try await guardian(server, owner: "KH-1").reopen(photo: Data([1]), live: "mismatch") == nil)
        #expect(server.sent.count == 1) // no session is asked for
    }

    /// A thief holding the phone reads this too. The number on file rings on that same phone.
    @Test(arguments: [true, false]) func aClosedDoorGivesNoReasonAndPromisesNoCall(face: Bool) {
        let (title, text) = InnateSheet.copy(.closed(face: face), ready: true)
        for word in ["nghi", "nhịp", "điều khiển", "gọi cho bạn", "số đã đăng ký", "Innate"] { #expect(!(title + text).contains(word)) }
        #expect(text.contains("gọi tổng đài từ một máy khác"))
    }

    @Test func anOutageIsNeverAPass() async throws {
        let innate = try guardian(FakeServer(), owner: "KH-1")
        await #expect(throws: APIError(status: 0)) { try await innate.check(entry(), remoteControl: false) }
        await #expect(throws: APIError(status: 0)) { try await innate.faceMatched() }
        await #expect(throws: APIError(status: 0)) { try await innate.reopen(photo: Data([1]), live: "match") }
    }
    @Test func anUnknownAnswerIsNeverAPass() async throws {
        let innate = try guardian(FakeServer((200, #"{"session":"s1","access":"maybe"}"#)), owner: "KH-1")
        await #expect(throws: DecodingError.self) { try await innate.check(entry(), remoteControl: false) }
    }
}

@Suite("Két: chuyển tiền") @MainActor struct TheVault {
    @Test func theOrderCarriesTheSessionAndTheContext() async throws {
        let server = FakeServer((200, #"{"id":"t1","status":"held","amount":9000000,"recipient":"Tài khoản mới"}"#))
        let t = try await server.api.transfer(Order(session: "s1", amount: 9_000_000, recipient: "Tài khoản mới", remoteControl: true, callActive: false, recipientFlagged: false, pauseMs: 1200))
        #expect(t.status == .held)
        let body = try server.json(0)
        #expect(Set(body.keys) == ["session", "amount", "recipient", "remote_control", "call_active", "recipient_flagged", "pause_ms"]) // no PIN, no score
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
        #expect(!end.title.hasPrefix("Đã chuyển") && end.text.contains("Tiền vẫn ở trong ví"))
    }
    @Test func aFinishedTransferSaysHowMuchAndToWhom() {
        let end = TransferView.ending(Transfer(id: "t", status: .done, amount: 500_000, recipient: "Mẹ"))
        #expect(end.title == "Đã chuyển 500.000 ₫" && end.text == "tới Mẹ")
    }

    /// What the customer reads never names a suspicion or a score: a thief holding the phone reads it too.
    @Test(arguments: [Transfer.Status.waiting, .staff, .held]) func aHeldTransferDoesNotSayWhy(status: Transfer.Status) {
        let end = TransferView.ending(Transfer(id: "t", status: status, amount: 1, recipient: "A"))
        for word in ["nghi", "điểm", "nhịp", "điều khiển", "lừa", "gọi cho bạn"] { #expect(!(end.title + end.text).contains(word)) }
    }

    /// Innate off: the wallet's own code, three tries, as on the server.
    @Test func theWalletAloneAsksForItsCodeOnly() throws {
        let t = Transfer(walletOnly: 500_000, to: "Mẹ"), code = try #require(t.demoOtp), wrong = code == "000000" ? "111111" : "000000"
        #expect(t.status == .otp && code.count == 6)
        #expect(t.entered(code).status == .done)
        let second = t.entered(wrong), third = second.entered(wrong)
        #expect(second.status == .otp && second.triesLeft == 2 && third.triesLeft == 1)
        #expect(third.entered(wrong).status == .cancelled)
        #expect(third.entered(code).status == .done)
    }
}

/// The four scenes of contests/vnpt-ai-hackathon/notes/video-brief.md
@Suite("Bốn cảnh") @MainActor struct Scenes {
    @Test func everySignInStartsWithTheSameMoney() {
        let signIn = SignIn(), full = signIn.balance
        signIn.enter(.innate("s"))
        signIn.paid(9_000_000)
        #expect(signIn.balance == full - 9_000_000)
        signIn.signOut()
        #expect(signIn.balance == full)
    }
    @Test(arguments: [
        (Demo.Scene.owner, false, false, Demo.Camera.owner, 500_000),
        (.knowsPin, false, false, .other, 2_000_000),
        (.malware, false, true, .owner, 9_000_000),
        (.scamCall, true, false, .owner, 9_000_000),
    ]) func setTheSwitches(scene: Demo.Scene, call: Bool, remote: Bool, camera: Demo.Camera, amount: Int) {
        let demo = Demo()
        demo.recipientFlagged = true // set by hand in an earlier scene
        demo.scene = scene
        #expect(!demo.recipientFlagged)
        #expect((demo.callActive, demo.remoteControl, demo.camera, demo.amount) == (call, remote, camera, amount))
        #expect((demo.recipient == "Mẹ") == (scene == .owner)) // the others go to an account the server has never seen
    }
}
