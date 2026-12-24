# Research

Experiments behind Innate. Nothing here runs in the product, except that two training scripts write the models the backend loads.

**Start with [`EXPERIMENTS.md`](EXPERIMENTS.md)**: experiments E1 to E39, each with its question, data, script, result file and conclusion. The reasoning is in [`../docs/research/ai-research.md`](../docs/research/ai-research.md).

| Folder | Content |
|---|---|
| `experiments/` | One script per experiment (`e29_cv_end_to_end.py`), loaders (`strokepin_loader.py`, `kdua_loader.py`, `aalto_note_*.py`), training and team-data scripts |
| `results/` | One table per experiment, written by its script. Never edited by hand |
| `finetune/` | E32: TypeFormer fine-tuned on StrokePIN ([README](finetune/README.md)) |
| `deep-model/` | A four-layer deep model, tried on synthetic data only ([README](deep-model/README.md)) |
| `models/` | A model trained on synthetic data, for reference |
| `data/`, `external/` | Downloaded datasets and third-party code. Git-ignored |

## Run an experiment
Datasets are downloaded separately: links and licences in [`../docs/research/datasets.md`](../docs/research/datasets.md). The smallest one to start with:

```bash
mkdir -p research/data && curl -L -o research/data/DSL-StrongPasswordData.csv https://www.cs.cmu.edu/~keystroke/DSL-StrongPasswordData.csv
```

```bash
uv run --no-project --with numpy --with pandas python research/experiments/e1_fewshot_owner.py
```

Most scripts need `numpy pandas scikit-learn lightgbm` and import `backend/` and `attacker/` directly. Scripts that read files downloaded from others are run with `python -I`.

## Train the product's models
| Script | Writes |
|---|---|
| `train_human_model.py` | `backend/app/models/human_lgbm.txt`. With `--export` it needs `--out DIR` or `--overwrite`, so it cannot replace the product's model by accident |
| `train_owner_model.py` | `backend/app/models/owner_lgbm.txt` |
| `make_population_prior.py` | `backend/app/scoring/population_prior.json` |

All three derive from StrokePIN (CC BY-NC-SA 4.0) and keep its licence. When we have data from our own volunteers: `team_analysis.py export.jsonl` gives tables T1 to T5 with confidence intervals by person, then retrain; `team_data_dryrun.py` rehearses the whole path on synthetic data. The collection plan is in [`../docs/design/data-collection-plan.md`](../docs/design/data-collection-plan.md).

## Rules
- Split by person and by time, on one device, as in FETA; report FAR at FRR 5% with a confidence interval by person.
- Synthetic people check a pipeline. They never give a figure to quote.
- E15 to E17 and E33 are unused numbers; E6 and E8 were planned but not run.
