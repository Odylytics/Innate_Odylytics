# Phone input recorder

Records *how* a phrase is typed on a phone keyboard, never what was typed.

| File | Content |
|---|---|
| `innate-compose.js` | Turns the browser's input and composition events into `{t, kind, n, cls}` events: time, kind (`key`, `delete`, `paste`), number of characters, and class (letter, digit, space, symbol) where the browser tells it |
| `probe.html` | Open it on a real phone to see which events its keyboard sends (Gboard, iOS, Telex or VNI) |
| `innate-compose.test.js` | `node --test sdk/innate-compose.test.js`, 4 tests |

The tests use simulated events that follow the specification. The behaviour on real Gboard and iOS keyboards is still to be checked with `probe.html`. The website uses its own copy of the same logic, `web/src/compose.ts`. Touches on the PIN keypad are recorded by `web/src/capture.ts`. There is no native SDK yet. Design: [`../docs/design/innate-challenge-vi.md`](../docs/design/innate-challenge-vi.md).
