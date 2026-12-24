import sys
from pathlib import Path

ROOT = Path(__file__).parents[3]
sys.path[:0] = [str(ROOT / "research/deep-model"), str(ROOT / "backend"), str(ROOT / "attacker")]
