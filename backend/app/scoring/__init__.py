"""Scoring core. The rules below are the fallback; human_model.py and owner_model.py put the learned models on top. Signatures:

features.extract(raw)                 -> dict[str, float]
owner.build_template(list[features])  -> template
owner.score(features, template)       -> (owner_match | None, z-scores)
owner.update(template, features)      -> template
human.score(features)                 -> (human_score, bot_reasons)
fusion.fuse(...)                      -> (risk_score, action, parts)
explain.explain(...)                  -> (reasons, explanation_vi)
"""
