import Foundation

/// Innate on this phone: how far the owner's set-up is, and the questions at the door (the PIN entry, the copied sentence, a live face).
/// Of the PIN only times and touch offsets leave the phone (see Recorder). The photo and the copied sentences are sent as they are.
@MainActor @Observable final class InnateGuard {
    /// A live face, a few PIN entries, a few copied sentences. Done once, with consent, in one sitting: only a finished set-up is kept.
    enum SetUp: Equatable { case none, pin(done: Int, of: Int), sentences(done: Int, of: Int), ready }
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
            setUp = p.enrolled < p.needed ? .pin(done: p.enrolled, of: p.needed) : .sentences(done: 0, of: p.needed)
        } catch APIError(status: 409) { setUp = .sentences(done: 0, of: 3) } // an earlier answer got lost: the server has all entries
    }
    /// The next sentence to copy; nil = the server has them all
    func nextSentence() async throws -> String? {
        do { return try await api.sentence(customer).phrase } catch APIError(status: 409) { setUp = .ready; return nil }
    }
    func learn(_ typed: Typed) async throws {
        do {
            let p = try await api.enroll(customer, typed: typed)
            setUp = p.enrolled < p.needed ? .sentences(done: p.enrolled, of: p.needed) : .ready
        } catch APIError(status: 409) { setUp = .ready } // as above: it has all of them
    }

    func faceMatched() async throws -> Door { try await api.faceMatched(customer) }
    func check(_ entry: Recorder, remoteControl: Bool) async throws -> Door { try await api.signIn(customer, taps: entry.taps, remoteControl: remoteControl) }
    func check(_ typed: Typed, session: String) async throws -> Door { try await api.copy(session, typed: typed) }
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
