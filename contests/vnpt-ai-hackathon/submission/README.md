# What we handed in

| Round | Handed in | Files |
|---|---|---|
| **1: Heat It Up** | 26/12/2026, brief 01 BFSI | [`round-1/`](round-1/): the proposal, English then Vietnamese in one PDF ([EN-VI](round-1/Odylytics_Innate_De01-BFSI_Vong1_Proposal_EN-VI.pdf), 30 pages), and each language alone ([EN](round-1/Odylytics_Innate_De01-BFSI_Vong1_Proposal_EN.pdf), [VI](round-1/Odylytics_Innate_De01-BFSI_Vong1_Proposal_VI.pdf), 15 pages) |
| **2: Hack It Up** | Due 02/01/2027 | `round-2/`, when there is something to hand in: MVP description (Vietnamese and English) and the demo |

Round 1 was updated in the evening of 26/12, before the form closed. The files here are that last version; the earlier one is in git at `e3c10aa`. New in it: at the door SmartBot asks a question the customer chose, with the copied sentence as the fall-back, and two screenshots of the iOS simulation. Later the same evening Figure 6 got two more screenshots of the iOS simulation (the copied sentence, the assistant's questions) in place of two drawn screens; the version before that is at `dfafb66`. The self-chosen question was only a design when this was handed in; the prototype, the iOS app and the web demo got it later the same day.

**The files of a round are frozen once handed in.** `bash tools/vnpt/build.sh` writes to `draft/`, which git ignores.

Names: `Odylytics_Innate_De01-BFSI_Vong<round>_<Proposal|MVP|Video>_<EN|VI|EN-VI>`, without accents or spaces. The video uses the same name.
