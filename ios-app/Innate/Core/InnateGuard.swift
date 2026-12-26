import Foundation

/// Innate on this phone: how far the owner's set-up is, and the questions at the door (the PIN entry, a self-chosen question, a copied sentence, a live face).
/// Of the PIN only times and touch offsets leave the phone (see Recorder). The photo and what is typed are sent as they are; the server keeps an answer only as a hash.
@MainActor @Observable final class InnateGuard {
    /// A live face, a few PIN entries, answers to a few questions the customer chooses. Done once, with consent, in one sitting: only a finished set-up is kept.
    enum SetUp: Equatable { case none, pin(done: Int, of: Int), answers(done: Int, of: Int), ready }
    static let forgotten = "Máy chủ không còn nhịp của bạn. Bạn nhập lại mã PIN nhé."

    private(set) var setUp: SetUp { didSet { store.set(ready ? customer : nil, forKey: "innate.owner") } }
    var ready: Bool { setUp == .ready }

    @ObservationIgnored let api: API
    @ObservationIgnored private let store: UserDefaults
    @ObservationIgnored private var customer: String

    init(api: API = .configured, store: UserDefaults = .standard) {
        self.api = api
        self.store = store
        let owner = store.string(forKey: "innate.owner")
        customer = owner ?? ""
        setUp = owner == nil ? .none : .ready
    }

    /// Set-up begins with a live face, compared with the photo the wallet has: only the owner may teach Innate a rhythm.
    /// false = not verified, nothing is learned. In the simulation the same drawing is both photos.
    func start(photo: Data, live: String) async throws -> Bool {
        let c = try await api.createCustomer(name: Customer.name, photo: photo)
        guard try await api.liveFace(c.id, photo: photo, simulate: live) else { return false }
        customer = c.id
        setUp = .pin(done: 0, of: c.needed)
        return true
    }
    func learn(_ entry: Recorder) async throws {
        do {
            let p = try await api.enroll(customer, taps: entry.taps)
            setUp = p.enrolled < p.needed ? .pin(done: p.enrolled, of: p.needed) : .answers(done: 0, of: p.needed)
        } catch APIError(status: 409) { setUp = .answers(done: 0, of: 3) } // an earlier answer got lost: the server has all entries
    }
    /// The questions still to choose from; nil = the server has all the answers
    func nextQuestions() async throws -> [Question]? {
        let q = try await api.questions(customer)
        setUp = q.enrolled < q.needed ? .answers(done: q.enrolled, of: q.needed) : .ready
        return ready ? nil : q.questions
    }
    func learn(_ typed: Typed, for question: Question) async throws {
        // 409 = an earlier answer got lost on its way back: the server has it, and nextQuestions() says what is left
        do { _ = try await api.enroll(customer, question: question.id, typed: typed) } catch APIError(status: 409) {}
    }

    func faceMatched() async throws -> Door { try await api.faceMatched(customer) }
    func check(_ entry: Recorder, remoteControl: Bool) async throws -> Door { try await api.signIn(customer, taps: entry.taps, remoteControl: remoteControl) }
    func answer(_ typed: Typed, session: String) async throws -> Door { try await api.answer(session, typed: typed) }
    func copy(_ typed: Typed, session: String) async throws -> Door { try await api.copy(session, typed: typed) }
    /// Instead of typing: a person. The door closes, as after a failed check.
    func askStaff(session: String) async throws -> Door { try await api.askStaff(session) }
    /// An owner who was stopped at the door opens it with a live face. nil = not verified, the door stays closed.
    func reopen(photo: Data, live: String) async throws -> Door? {
        try await api.liveFace(customer, photo: photo, simulate: live) ? faceMatched() : nil
    }

    /// Innate is off again: start over with a new owner.
    func forget() {
        customer = ""
        setUp = .none
    }
}
