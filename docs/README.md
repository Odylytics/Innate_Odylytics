# Documentation

> Updated 24/12/2026. Start here, then open only what your question needs. New to the project: read the [root README](../README.md), then [`product/flow.md`](product/flow.md).

## Product: what Innate is and does
| Document | Answers |
|---|---|
| [`product/flow.md`](product/flow.md) | **The flow of record:** one score at the door, carried to the vault, and what each number means |
| [`product/known-limits.md`](product/known-limits.md) | Everything Innate cannot do yet, with the evidence |
| [`product/phone-app-flow.md`](product/phone-app-flow.md) | The live *Try it* app: set-up, copied sentence, locks, PIN reset |
| [`product/positioning.md`](product/positioning.md) | Where Innate sits among PIN, OTP, face check and fraud engine; what to say and not to say |
| [`product/how-it-works.md`](product/how-it-works.md) | The mechanism, explained for judges and new members |
| [`product/pitch-story.md`](product/pitch-story.md) | The story, its evidence, honest answers to hard questions |

## Design: how a part should work
| Document | State |
|---|---|
| [`design/innate-challenge.md`](design/innate-challenge.md) | Copying a sentence as a second check. Built (English in *Try it*) |
| [`design/innate-challenge-vi.md`](design/innate-challenge-vi.md) | The Vietnamese version (Telex, VNI). Built, not tested with real keyboards |
| [`design/evidence-channels.md`](design/evidence-channels.md) | PIN, typed phrase, touch and motion as evidence to combine, not gates in a row. Partly built |
| [`design/re-enrolment.md`](design/re-enrolment.md) | Setting the rhythm again after a strong check. Only the emailed PIN reset is built |
| [`design/data-to-collect.md`](design/data-to-collect.md), [`design/data-collection-plan.md`](design/data-collection-plan.md) | Which data we need from volunteers, the consent form, the analysis commands. No collection yet |

## Research: what we measured and read
| Document | Answers |
|---|---|
| [`../research/EXPERIMENTS.md`](../research/EXPERIMENTS.md) | **Index of experiments E1 to E39:** question, script, result file, conclusion |
| [`research/ai-research.md`](research/ai-research.md) | The reasoning behind each experiment (section 6b) |
| [`research/full-report.md`](research/full-report.md), [`research/flow-diagrams.html`](research/flow-diagrams.html) | Consolidated report and diagrams of the scoring chain, 26-27/11 |
| [`research/datasets.md`](research/datasets.md) | Datasets, links, licences |
| [`research/paper-report.md`](research/paper-report.md), [`research/related-work.md`](research/related-work.md), [`research/notes/`](research/notes/) | What the literature says; reading notes by topic |
| [`research/person-vs-person.md`](research/person-vs-person.md) | Telling one person from another; the accuracy bar at set-up |
| [`research/pain-point.md`](research/pain-point.md) | Is the problem real? Every fraud figure checked |
| [`research/account-number-flow.md`](research/account-number-flow.md) | Rhythm while typing an account number |
| [`research/tech-notes.md`](research/tech-notes.md) | Android, browsers, regulation: what we verified |

## Elsewhere
| Place | Content |
|---|---|
| [`../contests/`](../contests/README.md) | Rules, submissions and notes of each contest |
| [`brand/`](brand/) | Brand kit; use the files in `brand/asset-pack/`. `brand/identity-kit.pdf` still shows the old logo |
| [`images/`](images/) | Pictures of the root README, made by `tools/readme/images.js` |
| [`archive/`](archive/) | Superseded plans of November 2026, kept for the record. Do not quote them |
| [`../CLAUDE.md`](../CLAUDE.md) | Working rules for contributors and AI assistants |
| `papers/` | Paper PDFs, local only (publishers' copyright). Titles and DOIs are in `research/paper-report.md` |

## Conventions
- File names are English, lower case, with hyphens. Documents are in English; text for wallet users and for the video team is in Vietnamese.
- Every figure in a document comes from a script in `research/experiments/` and links to its table in `research/results/`. Figures from synthetic people never go on slides.
- When a decision changes, edit the document of record and delete the old sentence. A document that no longer applies goes to `archive/`, with its date in the file name and a note at the top.
