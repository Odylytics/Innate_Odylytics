# Resources provided by the organizers

> Translated summary; source and gaps are in [`../README.md`](../README.md). Product names are given only where the text names them.

| # | Product | What is provided |
|---|---|---|
| 1 | Electronic identification and authentication (eKYC) | ID document OCR; card liveness; face liveness; masked-face check (Mask face); face compare, selfie ↔ ID photo; general compare of two face images |
| 2 | Face recognition attendance | Build and manage face data; check-in history; notifications through OTT channels |
| 3 | Smart voice platform | Speech to Text; Text to Speech; conversation summary (STT + GenAI) |
| 4 | Chatbot / virtual assistant (SmartBot) | Bot configuration + conversation API; advanced: LLM question answering over uploaded documents |
| 5 | Smart document processing | OCR for scans and photos; information extraction (document types that already have templates); text summary |
| 6 | Social listening (vnSocial) | Account for trending information; Sentiment Analysis API for comments and posts |
| 7 | Computer vision | Person, vehicle and face detection |
| 8 | Adaptive UI/UX (interface changes with user behavior and type) | Account + SDK for web/app. **No API** |
| 9 | Robot simulation environment + SDKs | See below |
| 10 | Video metadata | Metadata extracted from video streams, for analysis, situation recognition, decision support, dispatch and automation |

## Robot SDK (row 9)
1. **Connection and monitoring:** battery, operating mode, motors, emergency stop, IP, version; real-time events and errors.
2. **Autonomous movement:** go to one or more map points, repeat patrols, set speed; pause, resume, stop, skip a point; manual control (forward, back, turn).
3. **Charging:** return to the dock automatically, charge manually or by adapter, track battery and charging state.
4. **Safety sensors:** detect collisions and moving objects nearby; safe mode for working near people.
