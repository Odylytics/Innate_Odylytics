# Innate — Landing page + web demo

One site, four pages: **Overview** (`#/`, the page a laptop lands on: what Innate is and the project's figures), **Demo** (`#/demo`, a static wallet and guided story, no API), **Try it** (`#/try`, the phone app scored live by the Innate API in `../backend/`) and **Start** (`#/start`, the chooser a phone gets on the bare address). Vite + React + TypeScript, static build, hash routing.

## Run

```powershell
cd web
npm install
npm run dev        # http://localhost:5173
npm test           # synthetic sessions + reason texts
npm run build      # static site in dist/
```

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

After deploy, open `/#/demo` and enroll once to check that scoring works (without the SDK key the API answers 401).

## Pages

Four pages. Old `#/collect` links are rewritten to `#/try`.

| Route | What it shows |
|---|---|
| `#/` | **Overview** (landing, `src/landing/`, Tailwind, scoped to this page): hero with an animated PIN phone, live signal box (tap six keys, then let a bot try; runs in the browser), links into the full demo, owner vs PIN-thief vs malware, the three decisions, how it works, privacy. Pale-blue hero atmosphere that fades into a white page; approved app-icon logo and fonts from the Figma brand kit. English only (the Vietnamese strings stay in the code; the language switch is removed). |
| `#/demo` | **Demo**: static demo wallet: no API calls, nothing stored (`src/demoSim.ts` gives fixed, illustrative decisions). Set your rhythm (5 × PIN `159357`, as in the phone app). After that the wallet unlocks with the PIN (recorded, never blocks) and Innate scores at the transfer confirmation (docs/plan/bon-cong-pipeline.md §7.4); two cases to try: Android hijacked remotely (malware) and phone stolen (thief who knows the PIN). Transfer to a saved contact or to a **bank account** (pick a bank, type the account number on the wallet's own pad: only key times are sent, never the digits). The attacker console replays malware (fills the account straight into the field, then taps the PIN) or another person (types an account, then the PIN) on the same screens. |
| `#/demo?story=1` | Guided story, two cases of 6 steps (~55 s each), told in a panel docked next to the wallet (it covers nothing): the SDK, Hà sets her rhythm (5 PIN entries), Hà pays her mum (allow), then a fake officer + malware at 2 a.m. (hold: transfers lock, a code goes to the email) or Bảo with her PIN (extra check: copy a sentence, its typing is compared, 2 misses lock), policy. Each step has a short name on the progress line and one detail block of the same height. Seeded synthetic taps with fixed, illustrative decisions (`src/demoSim.ts`), as in `#/demo`. Autoplay, sound, keyboard ← → K M. |
| `#/start` | **Start**, the phone chooser (`src/Chooser.tsx`, rules in `src/entry.ts`): a phone on the bare site address lands here and picks *Overview and demo* (`#/`, the page a laptop sees) or *Try it* (`#/try`). Explicit routes are never redirected; a laptop is not either. No API calls. |
| `#/try` | **Try it** (`src/Try.tsx`, styles `src/try.css`): the phone page with the live backend, opened by **Try it / Dùng thử** in the header and the hero (named `#/collect` until 30/11: that address still works and is rewritten to `#/try`). Sign up with email (one account per email) + password (scrypt hash, `accounts` table) and consent, or sign in. Then the rhythm set-up: make up a 6-digit PIN and type it 5 to 10 times on the app's own pad, each entry enrolled at once, with the **Accuracy check** bar under the keypad (`src/enrollCurve.ts`: E30 measured for 2–4 entries, extrapolated above); Done locks it. Then 3 short sentences shown by the server, copied letter by letter (typing profile). A "Simulate a bot attack" button under Send money scores a bot that knows the PIN (live models, nothing locked). Then transfers: the server first checks the PIN (wrong: "Wrong PIN, N tries left", stored for research but not scored), and only a correct PIN is scored live against that rhythm. `step_up` shows a new sentence to copy and compares the typing; transfers lock until a 6-digit code emailed to the account is entered after 5 wrong PINs, a `hold`, or 2 typing misses ([flow](../docs/plan/transfer-lock-flow.md)). Installable (manifest + home-screen icons, full screen, install tip). On a laptop it shows a QR code of this page instead. |

## What is live and what is simulated

| Part | In this demo |
|---|---|
| Touch capture (SDK) | Pointer Events on the keys (`src/capture.ts`): sent to the API on `#/try`, kept in the browser on `#/demo`. Keyboard input is not counted, because it carries no touch position. |
| Scoring, enrollment lock, reasons | Live from the API on `#/try`; fixed illustrative decisions on `#/demo` (`src/demoSim.ts`). |
| Attacker console, story sessions | Synthetic sessions (`src/synth.ts`) on the real key layout, not scored (static demo). Real attacks: `../attacker/` (adb). |
| Wallet, people, fake app dialog | Fictional. |
| KPIs on the landing page | Latency measured on the live API; catch rates simulated on synthetic sessions, labelled as such. |

## Pre-existing assets, libraries and tools (declared per contest rules)

| Asset | Source | Use |
|---|---|---|
| **Design system and frontend shell** | Movago web demo by team Odylytics (one of this team's members), reused: `styles.css`, `ui.tsx`, `smooth.ts`, `sound.ts`, `Intro.tsx`, `StoryBar.tsx`, `DemoChoice.tsx`, nav/footer structure, colour tokens and type scale | Layout, components, motion, story player. All Innate content, wallet, SDK, API client, pages and line art are new. |
| Layout reference | Movora template (Framer Marketplace), via Movago's `DESIGN.md` | Grid, spacing, shapes only; no Movora images, logos or text |
| Avatars | Open Peeps by Pablo Stanley (CC0), bust SVGs exported from Figma | Fictional cast |
| Fonts | Sora, Manrope, Be Vietnam Pro, JetBrains Mono (OFL, Google Fonts); Sora and Manrope from the team's Figma brand kit | Typography (Vietnamese text uses Be Vietnam Pro, made for Vietnamese diacritics) |
| Libraries | React, React DOM, Lenis (MIT), Vite, TypeScript, Vitest, Tailwind CSS (MIT, landing page only, no preflight), qrcode-generator (MIT, QR on the collect page) | Build and runtime |
| AI tools | Claude (Anthropic) via Claude Code, used for code, copy and review | Development |
