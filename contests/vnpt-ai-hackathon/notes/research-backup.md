# Research backup for the proposal and the judges' questions

> Checked 24/12/2026. **Read** = we read the abstract or text at the source (arXiv, OpenAlex). **Title only** = the record exists but the text was not reachable, so its findings come from search summaries. PDFs are local only (`papers/vnpt/`, git-ignored).

## The unexpected-question evidence is disputed
The proposal cites Vrij, Fisher & Blank (2017), 71% correct against 56%, and since 24/12 also the Levine re-analysis. For questions from the judges:
- Levine, Blair & Carpenter (2017), *A critical look at meta-analytic evidence for the cognitive approach to lie detection*, Legal and Criminological Psychology, [10.1111/lcrp.12115](https://doi.org/10.1111/lcrp.12115). They re-analysed the same data: the advantage is "much smaller than previously claimed" and the evidence "has been overstated". **Read (abstract).**
- Mac Giolla & Luke (2020), Applied Cognitive Psychology, [10.1002/acp.3777](https://doi.org/10.1002/acp.3777). Average accuracy 60%, 55% after bias correction; 52% for untrained observers, 76% when told which cues to look for. **Read (abstract).**

What to say: "Unexpected questions are a promising but disputed technique: a 2017 meta-analysis reported 71% against 56%, and a re-analysis found a much smaller effect. We therefore use them only as a signal and measure the effect ourselves." This also answers a likely judge question. The 76% for informed observers supports our design, where fixed rules say which answers matter.

## What backs each part
| Claim | Source | Status | How far it goes |
|---|---|---|---|
| Testing impostors on another phone flatters the result | Georgiev et al. (2022), FETA, [2201.10606](https://arxiv.org/abs/2201.10606): mixing phone models changes EER by 3.2-5.8 points | Read | Swipes, not PINs. Our E37 shows the same trap for contact size |
| Same | KDUA-Mobile (2026), [10.5281/zenodo.23691797](https://doi.org/10.5281/zenodo.23691797): 14 phones shared by several people | Read, data used in E37 | Letters, not PINs |
| Friction budget by conformal quantile | Angelopoulos & Bates, [2107.07511](https://arxiv.org/abs/2107.07511); Angelopoulos et al., Conformal Risk Control, [2208.02814](https://arxiv.org/abs/2208.02814) | Read (abstract) | Needs exchangeable data |
| The guarantee weakens when behaviour drifts | Barber et al., [2202.13415](https://arxiv.org/abs/2202.13415): weighted quantiles keep most of the coverage under drift | Read (abstract) | Reason to recalibrate; possible round-2 extension |
| Change the journey, not only the warning | Akesson, Gathergood & Quispe-Torreblanca (2023), [10.2139/ssrn.4532757](https://doi.org/10.2139/ssrn.4532757) | Title only | A search summary says about 9,000 UK participants in simulated payments, and structural changes beat warnings. Open the paper before quoting a number |
| Warnings slow people down | Fan et al. (2026), Behavioral Sciences, [10.3390/bs16030454](https://doi.org/10.3390/bs16030454): eye tracking, longer reaction times | Read (abstract) | Slower is not the same as safer |
| Act during the scam, not after | Lee et al. (2026), Vishing-Tactics-Bench, [2609.07151](https://arxiv.org/abs/2609.07151): 5,645 synthetic Chinese calls, 6 tactics | Read | Synthetic and Chinese. Its tactic list can structure our scripts |
| A language model must not decide alone | Shen et al. (2024), [2409.11643](https://arxiv.org/abs/2409.11643): biased data, low recall, hallucinations | Read (abstract) | Supports "SmartBot only maps answers" |
| Live scam warnings during calls | Shen et al. (2025), [2502.03964](https://arxiv.org/abs/2502.03964) | Read (abstract) | Listens to the call; we do not |

We did not find a field trial that measures questions to a coached bank customer just before the debit, nor a published Vietnamese benchmark for it. Say "we did not find", not "nobody did".

## Data looked at
| Data | Licence | Use |
|---|---|---|
| KDUA-Mobile, 71 people, 56 phones (70 and 55 usable in E37) | CC BY 4.0 | Used in E37. Commercial use allowed with credit |
| VietAntiScamCall, Vietnamese scam calls written by a language model | None stated | Looked at only. Nothing copied, trained on or shipped. Ask the author before any use |
| [Data_voice_AI_human_scam](https://huggingface.co/datasets/vietkemmai/Data_voice_AI_human_scam), Vietnamese voice | Research only, per a search summary | Not downloaded |

## New results (24/12, E37 and E38 are in section 5 of the proposal; more detail here)
- **E37:** contact size looks like a great owner signal when the stranger uses another phone (EER 0.12) and is worthless on the same phone (0.39). We had already removed it from the learned owner model. With the features we keep: 0.31 and 0.34.
- **E37:** an owner model trained only on commercially usable data does not beat the untrained distance on real PINs (EER 0.162 against 0.159), and is worse than the StrokePIN model (0.135). So the licence problem is **not** solved by this data: ask the StrokePIN authors, or collect our own.
- **E38:** comparing an entry with the enrolment entries lifts detection of simulated template-aware bots from 17% to 72%, and on attack types not seen in training from 12-17% to 51-100%. Price: owners wrongly flagged 7% against 5%. Simulated attackers only, not in the product.
