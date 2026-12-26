# Web: the site, the demo wallet and the *Try it* phone app

One site, four pages: **Overview** (`#/`, the page a laptop lands on: what Innate is and the project's figures), **Demo** (`#/demo`, a static wallet and guided story, no API), **Try it** (`#/try`, the phone app scored live by the Innate API in `../backend/`) and **Start** (`#/start`, the chooser a phone gets on the bare address). Vite + React + TypeScript, static build, hash routing.

## Run

```bash
cd web && npm install && npm run dev    # http://localhost:5173
```

```bash
cd web && npm test && npm run build     # 14 tests, then the static site in dist/
```

To score against a local API, start `backend/` first and set `VITE_API_URL=http://localhost:8000 VITE_SDK_KEY=demo-key`.

Environment (`.env.local`, not committed):

| Variable | Default | Note |
|---|---|---|
| `VITE_API_URL` | `https://nhip-api-taupe.vercel.app` | Innate API |
| `VITE_SDK_KEY` | *(empty)* | The **SDK** key (`NHIP_API_KEYS`). It ships in the browser by design: it can only create sessions, enroll and score. The ops and ML keys are never bundled. |

## Deploy

Deploy this repository as one static site; nothing else is needed (the API is already hosted). Any static host works (Vercel, Netlify, GitHub Pages): hash routes, so no rewrites.

| Setting | Value |
|---|---|
| Root directory | `web` (this repository also holds the API in `backend/`, which has its own Vercel project) |
| Build command | `npm run build` |
| Output directory | `dist` |
| Env | `VITE_SDK_KEY` = the API's **SDK** key (ask the API owner), required for live scoring; `VITE_API_URL` only if the API moves. `VITE_*` values are baked in at build time: rebuild after changing them. |

After deploy, open `/#/try` on a phone and sign up once to check that scoring works (without the SDK key the API answers 401).

## Pages

Four pages. Old `#/collect` links are rewritten to `#/try`.

| Route | What it shows |
|---|---|
| `#/` | **Overview** (landing, `src/landing/`, Tailwind, scoped to this page): hero with an animated PIN phone, live signal box (tap six keys, then let a bot try; runs in the browser), links into the full demo, owner vs PIN-thief vs malware, the three decisions, how it works, privacy. Pale-blue hero atmosphere that fades into a white page; approved app-icon logo and fonts from the Figma brand kit. English only (the Vietnamese strings stay in the code; the language switch is removed). |
| `#/demo` | **Demo**: static demo wallet: no API calls, nothing stored (`src/demoSim.ts` gives fixed, illustrative decisions). Since 02/12 it opens with Hà's rhythm already set and the visitor's own taps are ignored: press the owner (face scan fails, PIN in her rhythm, in, OTP) or one of three cases, Android hijacked remotely (the app reports remote control: hold, staff), phone stolen (face scan fails, PIN suspected, a question Hà chose, staff) or the owner on a scam call (the assistant asks), and the console replays it on the wallet's screens. Innate scores the PIN once, at sign-in; a transfer asks for no PIN (`docs/product/flow.md`). The face scan, the self-chosen question, the OTP and the dialogue (`src/Check.tsx`, lines from `contests/vnpt-ai-hackathon/mvp/teller/script.json`) are a scripted animation: no camera, no VNPT call. |
| `#/demo?choose=1` | **Demo chooser** (the site's Demo button): Case 1, 2 or 3. The case's start card then asks: play automatically, or step through it yourself (Next, Finish on the last step). When a case ends, a card offers the next case. |
| `#/demo?story=remote` / `stolen` / `coached` (`story=1` = remote) | Guided story, three cases of 6 steps (7 for `stolen`), told in a panel docked next to the wallet (it covers nothing): the SDK, Hà sets her rhythm (5 PIN entries), Hà signs in by PIN and pays her mum (OTP), then a fake officer + malware that waits for her sign-in (hold, a case for staff), Bảo whose face scan fails and who types her PIN (a question she chose, staff), then what would happen had he got in ("once suspected", face check, held) or Hà herself while a fake officer is on the phone (three questions, two warning signs, held), policy. This is the planned VNPT flow; `#/try` still uses the sentence and the emailed code. Each step has a short name on the progress line and one detail block of the same height. Seeded synthetic taps with fixed, illustrative decisions (`src/demoSim.ts`), as in `#/demo`. Autoplay, sound, keyboard ← → K M. |
| `#/start` | **Start**, the phone chooser (`src/Chooser.tsx`, rules in `src/entry.ts`): a phone on the bare site address lands here and picks *Overview and demo* (`#/`, the page a laptop sees) or *Try it* (`#/try`). Explicit routes are never redirected; a laptop is not either. No API calls. |
| `#/try` | **Try it** (`src/Try.tsx`, styles `src/try.css`): the phone page with the live backend, opened by **Try it / Dùng thử** in the header and the hero (named `#/collect` until 30/11: that address still works and is rewritten to `#/try`). Sign up with email (one account per email) + password (scrypt hash, `accounts` table) and consent, or sign in. Then the rhythm set-up: make up a 6-digit PIN and type it 5 to 10 times on the app's own pad, each entry enrolled at once, with the **Accuracy check** bar under the keypad (`src/enrollCurve.ts`: E30 measured for 2–4 entries, extrapolated above); Done locks it. Then 3 short sentences shown by the server, copied letter by letter (typing profile). A "Simulate a bot attack" button under Send money scores a bot that knows the PIN (live models, nothing locked). Then transfers: the server first checks the PIN (wrong: "Wrong PIN, N tries left", stored for research but not scored), and only a correct PIN is scored live against that rhythm. `step_up` shows a new sentence to copy and compares the typing; transfers lock until a 6-digit code emailed to the account is entered after 5 wrong PINs, a `hold`, or one typing miss ([flow](../docs/product/phone-app-flow.md)). Installable (manifest + home-screen icons, full screen, install tip). On a laptop it shows a QR code of this page instead. |

## What is live and what is simulated

| Part | In this demo |
|---|---|
| Touch capture (SDK) | Pointer Events on the keys (`src/capture.ts`): sent to the API on `#/try`, kept in the browser on `#/demo`. Keyboard input is not counted, because it carries no touch position. |
| Scoring, enrollment lock, reasons | Live from the API on `#/try`; fixed illustrative decisions on `#/demo` (`src/demoSim.ts`). |
| Attacker console, story sessions | Synthetic sessions (`src/synth.ts`) on the real key layout, not scored (static demo). Real attacks: `../attacker/` (adb). |
| Wallet, people, fake app dialog | Fictional. |
| Numbers on the landing page | The live thresholds (A 0.35, B 0.55); everything else on the page is illustration, not a measurement. |

## Which flow the pages show

`#/demo` shows the flow of record, the door and the vault ([`flow.md`](../docs/product/flow.md)). `#/try` runs the first version, which is live: the PIN is scored at the transfer ([`phone-app-flow.md`](../docs/product/phone-app-flow.md)). A fifth, hidden page `#/finale` is a scripted stage copy of *Try it* for admin accounts: its outcomes are not results.

## Pre-existing assets, libraries and tools

| Asset | Source | Use |
|---|---|---|
| **Design system and frontend shell** | Movago web demo by team Odylytics (one of this team's members), reused: `styles.css`, `ui.tsx`, `smooth.ts`, `sound.ts`, `Intro.tsx`, `StoryBar.tsx`, `DemoChoice.tsx`, nav/footer structure, colour tokens and type scale | Layout, components, motion, story player. All Innate content, wallet, SDK, API client, pages and line art are new. |
| Layout reference | Movora template (Framer Marketplace), via Movago's `DESIGN.md` | Grid, spacing, shapes only; no Movora images, logos or text |
| Avatars | Open Peeps by Pablo Stanley (CC0), bust SVGs exported from Figma | Fictional cast |
| Fonts | Sora, Manrope, Be Vietnam Pro, JetBrains Mono (OFL, Google Fonts); Sora and Manrope from the team's Figma brand kit | Typography (Vietnamese text uses Be Vietnam Pro, made for Vietnamese diacritics) |
| Libraries | React, React DOM, Lenis (MIT), Vite, TypeScript, Vitest, Tailwind CSS (MIT, landing page only, no preflight), qrcode-generator (MIT, QR on the *Try it* page) | Build and runtime |
| AI tools | Claude (Anthropic) via Claude Code, used for code, copy and review | Development |
