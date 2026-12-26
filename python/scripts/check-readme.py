"""Runs every Python example in the README, each on its own."""

import re
import sys
from pathlib import Path

text = Path(sys.argv[1] if len(sys.argv) > 1 else Path(__file__).parents[1] / "README.md").read_text(encoding="utf-8")
blocks = re.findall(r"^```python\n(.*?)^```", text, re.M | re.S)
for number, block in enumerate(blocks, 1):
    print(f"--- example {number}")
    exec(compile(block, f"example {number}", "exec"), {"__name__": "__example__"})
print(f"{len(blocks)} examples ran")
