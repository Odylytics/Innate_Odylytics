import Foundation

// Client for the team's round-2 API (contests/vnpt-ai-hackathon/mvp), which holds the whole flow: set-up, the door (sign-in) and the vault
// (transfer). The rules stay there; the app only shows the next step the server names. Swift names are camelCase, the encoder and
// decoder turn them into the API's snake_case (keyCx <-> key_cx).

struct Tap: Codable, Equatable {
    var key: String
    var tDown, tUp, x, y, w, h, keyCx, keyCy, keyW, keyH: Double
}

/// One change in an answer or a copied sentence: when, and whether a key added or deleted. Never which key.
struct KeyEvent: Codable, Equatable {
    enum Kind: String, Codable { case key, delete }
    var t: Double
    var kind: Kind
}

struct Progress: Decodable, Equatable { var enrolled, needed: Int }
/// A question the customer can choose during set-up
struct Question: Codable, Equatable, Identifiable { var id, text: String }
/// The questions still to choose from, and how many are answered
struct Questions: Decodable, Equatable { var questions: [Question]; var enrolled, needed: Int }

/// The answer at the door. `question` comes with a question the customer chose at set-up, `copy` with a sentence to copy when that answer
/// left doubt; `retry` = the last copy could not be read, this is a new sentence.
struct Door: Decodable, Equatable {
    enum Access: String, Decodable { case open, question, copy, staff, stopped }
    var access: Access
    var session: String?
    var question: String?
    var phrase: String?
    var retry: Bool?
}

/// A transfer as the customer's phone may see it: the next step, never a score or a suspicion.
struct Transfer: Decodable, Equatable, Identifiable {
    enum Status: String, Decodable { case otp, face, dialogue, waiting, staff, held, done, cancelled }
    struct Question: Decodable, Equatable {
        struct Option: Decodable, Equatable, Identifiable { var id, text: String }
        var id, text: String
        var options: [Option]
    }
    var id: String
    var status: Status
    var amount: Int
    var recipient: String
    var triesLeft: Int?
    var demoOtp: String? // demo only: a real wallet sends it by SMS or Smart OTP
    var opening: String?
    var question: Question?
}

struct Order: Encodable, Equatable {
    var session: String
    var amount: Int
    var recipient: String
    var remoteControl, callActive, recipientFlagged: Bool
    var pauseMs: Double // time on the last screen before confirming
}

/// status 0 = no answer from the server
struct APIError: Error, Equatable {
    var status: Int
    /// lets `catch APIError(status: 404)` work
    static func ~= (pattern: APIError, error: Error) -> Bool { error as? APIError == pattern }
}

struct API {
    var baseURL: URL
    var load: @Sendable (URLRequest) async throws -> (Data, URLResponse) = { try await URLSession.shared.data(for: $0) }

    /// Address from Config/*.xcconfig, through Info.plist
    static let configured = API(baseURL: (Bundle.main.infoDictionary?["INNATE_API_URL"] as? String).flatMap(URL.init(string:)) ?? URL(string: "http://localhost:8100")!)

    static let encoder: JSONEncoder = {
        let e = JSONEncoder()
        e.keyEncodingStrategy = .convertToSnakeCase
        return e
    }()
    static let decoder: JSONDecoder = {
        let d = JSONDecoder()
        d.keyDecodingStrategy = .convertFromSnakeCase
        return d
    }()

    private func send<T: Decodable>(_ method: String, _ path: String, type: String? = nil, body: Data? = nil) async throws -> T {
        var req = URLRequest(url: baseURL.appending(path: "api/" + path), cachePolicy: .reloadIgnoringLocalCacheData, timeoutInterval: 10)
        req.httpMethod = method
        req.httpBody = body
        if let type { req.setValue(type, forHTTPHeaderField: "Content-Type") }
        let data: Data, response: URLResponse
        do { (data, response) = try await load(req) } catch { throw APIError(status: 0) }
        let status = (response as? HTTPURLResponse)?.statusCode ?? 0
        guard (200..<300).contains(status) else { throw APIError(status: status) }
        return try Self.decoder.decode(T.self, from: data)
    }
    private func post<T: Decodable>(_ path: String, _ body: some Encodable) async throws -> T {
        try await send("POST", path, type: "application/json", body: Self.encoder.encode(body))
    }
    /// Form with a photo (JPEG)
    private func post<T: Decodable>(_ path: String, photo: Data, _ fields: [String: String]) async throws -> T {
        let edge = UUID().uuidString
        var body = Data()
        for (name, value) in fields { body += Data("--\(edge)\r\nContent-Disposition: form-data; name=\"\(name)\"\r\n\r\n\(value)\r\n".utf8) }
        body += Data("--\(edge)\r\nContent-Disposition: form-data; name=\"photo\"; filename=\"face.jpg\"\r\nContent-Type: image/jpeg\r\n\r\n".utf8)
        body += photo + Data("\r\n--\(edge)--\r\n".utf8)
        return try await send("POST", path, type: "multipart/form-data; boundary=\(edge)", body: body)
    }

    /// The first call into the local network makes iOS ask for permission, and iOS may refuse that call before the customer has answered.
    /// Let it be this one, at launch, not the first step of set-up.
    func hello() async { _ = try? await load(URLRequest(url: baseURL.appending(path: "api/status"), timeoutInterval: 5)) }

    // set-up
    func createCustomer(name: String, photo: Data) async throws -> (id: String, needed: Int) {
        struct Created: Decodable { var id: String; var needed: Int }
        let c: Created = try await post("customers", photo: photo, ["name": name, "consent": "true"])
        return (c.id, c.needed)
    }
    func enroll(_ customer: String, taps: [Tap]) async throws -> Progress { try await post("customers/\(customer)/enroll", ["taps": taps]) }
    func questions(_ customer: String) async throws -> Questions { try await send("GET", "customers/\(customer)/answers") }
    func enroll(_ customer: String, question: String, typed: Typed) async throws -> Progress { try await post("customers/\(customer)/answers", Written(typed, question: question)) }

    /// VNPT eKYC: a live face against the photo on file. A match also clears an earlier suspicion. false = no match, or eKYC is down.
    func liveFace(_ customer: String, photo: Data, simulate: String) async throws -> Bool {
        struct Answer: Decodable { var ok: Bool }
        let a: Answer = try await post("customers/\(customer)/recover", photo: photo, ["simulate": simulate])
        return a.ok
    }

    // the door
    func faceMatched(_ customer: String) async throws -> Door { try await send("POST", "customers/\(customer)/signin/face") }
    func signIn(_ customer: String, taps: [Tap], remoteControl: Bool) async throws -> Door {
        // iOS runs the scans and does not say how many failed; it offers the PIN only after they did. 3 is the flow's number.
        struct Body: Encodable { var taps: [Tap]; var faceFailed = 3; var remoteControl: Bool }
        return try await post("customers/\(customer)/signin", Body(taps: taps, remoteControl: remoteControl))
    }
    func answer(_ session: String, typed: Typed) async throws -> Door { try await post("sessions/\(session)/answer", Written(typed)) }
    func askStaff(_ session: String) async throws -> Door { try await send("POST", "sessions/\(session)/staff") }
    func copy(_ session: String, typed: Typed) async throws -> Door { try await post("sessions/\(session)/copy", Written(typed)) }

    // the vault
    func transfer(_ order: Order) async throws -> Transfer { try await post("transfers", order) }
    func transfer(id: String) async throws -> Transfer { try await send("GET", "transfers/\(id)") }
    func otp(_ id: String, code: String) async throws -> Transfer { try await post("transfers/\(id)/otp", ["code": code]) }
    func face(_ id: String, photo: Data, simulate: String) async throws -> Transfer { try await post("transfers/\(id)/face", photo: photo, ["simulate": simulate]) }
    func answer(_ id: String, option: String) async throws -> Transfer { try await post("transfers/\(id)/answer", ["option": option]) }
    func cancel(_ id: String) async throws -> Transfer { try await send("POST", "transfers/\(id)/cancel") }

    private struct Written: Encodable {
        var question: String?, text: String, events: [KeyEvent] // no question at the door: the server knows which one it asked
        init(_ t: Typed, question: String? = nil) { (self.question, text, events) = (question, t.text, t.events) }
    }
}
