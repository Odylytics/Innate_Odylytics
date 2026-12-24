import Foundation

/// Innate on this phone: how far the owner's set-up is, and the two questions at the door (the password entry, the copied sentence).
/// Of the password only times and touch offsets leave the phone (see Recorder). The photo and the copied sentences are sent as they are.
@MainActor @Observable final class InnateGuard {
    /// One photo, a few password entries, a few copied sentences. Done once, with consent.
    enum SetUp: Codable, Equatable { case none, password(done: Int, of: Int), sentences(done: Int, of: Int), ready }

    private(set) var setUp: SetUp { didSet { store.set(try? JSONEncoder().encode(setUp), forKey: "innate.setup") } }
    var ready: Bool { setUp == .ready }

    @ObservationIgnored let api: API
    @ObservationIgnored private let store: UserDefaults
    @ObservationIgnored private var customer: String { didSet { store.set(customer, forKey: "innate.customer") } }

    init(api: API = .configured, store: UserDefaults = .standard) {
        self.api = api
        self.store = store
        customer = store.string(forKey: "innate.customer") ?? ""
        setUp = store.data(forKey: "innate.setup").flatMap { try? JSONDecoder().decode(SetUp.self, from: $0) } ?? .none
    }

    func start(photo: Data) async throws {
        let c = try await api.createCustomer(name: Customer.name, photo: photo)
        customer = c.id
        setUp = .password(done: 0, of: c.needed)
    }
    func learn(_ entry: Recorder) async throws {
        do {
            let p = try await api.enroll(customer, taps: entry.taps)
            setUp = p.enrolled < p.needed ? .password(done: p.enrolled, of: p.needed) : .sentences(done: 0, of: p.needed)
        } catch APIError(status: 409) { setUp = .sentences(done: 0, of: 3) } // an earlier answer got lost: the server has all entries
    }
    /// The next sentence to copy; nil = the server has them all
    func nextSentence() async throws -> String? {
        do { return try await api.sentence(customer).phrase } catch APIError(status: 409) { setUp = .ready; return nil }
    }
    func learn(_ typed: Typed) async throws {
        let p = try await api.enroll(customer, typed: typed)
        setUp = p.enrolled < p.needed ? .sentences(done: p.enrolled, of: p.needed) : .ready
    }

    func faceMatched() async throws -> Door { try await api.faceMatched(customer) }
    func check(_ entry: Recorder, remoteControl: Bool) async throws -> Door { try await api.signIn(customer, taps: entry.taps, remoteControl: remoteControl) }
    func check(_ typed: Typed, session: String) async throws -> Door { try await api.copy(session, typed: typed) }

    /// Start over with a new owner.
    func forget() {
        customer = ""
        setUp = .none
    }
}
