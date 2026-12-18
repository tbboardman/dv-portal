---
week: 18
phase: "CH4: ADV UVM + PY"
title: "Python for Verification: Log Parsing, JSON Cross-Coverage & Regression Triage"
estimated_hours: 6
references:
  - label: "Python Docs: Regular Expressions (`re`) & Streaming I/O"
    url: "https://python.org"
  - label: "Python Docs: `collections.Counter` & `defaultdict`"
    url: "https://python.org"
  - label: "Python Docs: `subprocess` & `concurrent.futures` for Regression Runners"
    url: "https://python.org"
---

# Week 18: Python for Verification: Log Parsing, JSON Cross-Coverage & Regression Triage

## 1. Why Verification Teams Test Python Live in Interviews
Mid-level DV engineers at corporate tech companies spend significant time writing Python tooling around EDA regressions:
1. **Regression Runners & Seed Sweepers:** Launching parallel simulator jobs (`subprocess` + `ThreadPoolExecutor`), injecting `+ntb_random_seed=<N>`, enforcing timeouts, and collecting exit codes.
2. **Gigabyte Log Streaming & Failure Bucketing:** Parsing multi-GB UVM logs line-by-line (never calling `f.read()` on a 5 GB log!) to extract the **first** `UVM_ERROR` / `UVM_FATAL` / SVA failure signature per seed and bucket failures by root cause.
3. **Stimulus / Trace / Coverage Post-Processing:** Parsing JSON/CSV instruction traces, computing per-field histograms, and generating cross-coverage tuple dictionaries.

---

## 2. Memory-Safe Streaming Log Parser & Failure Bucketer
Always iterate directly over the file object (`for line in f:`) so memory stays O(1) regardless of log size:

```python
import re
from collections import defaultdict
from pathlib import Path

UVM_ERR_RE = re.compile(
    r"^(?P<sev>UVM_ERROR|UVM_FATAL)\s+(?P<file>\S+)\((?P<line>\d+)\)\s+@\s+(?P<time>\d+\s*\w+):\s+(?P<hier>\S+)\s+\[(?P<id>[^\]]+)\]\s+(?P<msg>.*)$"
)

def triage_regression_logs(log_dir: Path) -> dict[str, list[str]]:
    """Groups failing log files by their FIRST error signature (ID + file:line)."""
    buckets: dict[str, list[str]] = defaultdict(list)

    for log_path in sorted(log_dir.glob("*.log")):
        first_sig = None
        has_pass_banner = False

        with log_path.open("r", encoding="utf-8", errors="replace") as f:
            for line in f:
                if "[TEST_PASS]" in line:
                    has_pass_banner = True
                if first_sig is None:
                    m = UVM_ERR_RE.match(line.strip())
                    if m:
                        first_sig = f"[{m.group('id')}] {m.group('file')}:{m.group('line')}"

        if first_sig:
            buckets[first_sig].append(log_path.name)
        elif not has_pass_banner:
            buckets["[CRASH_OR_TIMEOUT] Missing pass banner"].append(log_path.name)

    return dict(buckets)
```
* **Interview Tip:** Always check for a **missing pass banner** even when zero `UVM_ERROR` lines appear—segfaults, license drops, and watchdog timeouts kill the simulator before any UVM error prints!

---

## 3. Dynamic JSON Instruction Parsing & Tuple-Key Cross Coverage
In Python, dictionaries (`dict`) are unhashable and cannot be used directly as dictionary keys for cross-coverage tracking. Converting a normalized record into a **sorted tuple of `(key, value)` pairs** (`tuple(sorted(inst.items()))`) creates an immutable, hashable key for O(1) cross-coverage bin lookup:

```python
import json
from collections import defaultdict

def parse_instruction_coverage(json_path: str):
    with open(json_path, "r", encoding="utf-8") as f:
        instructions = json.load(f)

    field_counts: dict[str, dict[object, int]] = defaultdict(lambda: defaultdict(int))
    cross_cov: dict[tuple, dict] = {}
    next_id = 1

    for inst in instructions:
        for k, v in inst.items():
            # Convert nested lists/dicts if present so keys remain hashable
            hashable_v = tuple(v) if isinstance(v, list) else v
            field_counts[k][hashable_v] += 1

        cov_key = tuple(sorted((k, tuple(v) if isinstance(v, list) else v) for k, v in inst.items()))
        if cov_key not in cross_cov:
            cross_cov[cov_key] = {
                "id": f"INST_{next_id:03d}",
                "details": inst,
                "occurrences": 1,
            }
            next_id += 1
        else:
            cross_cov[cov_key]["occurrences"] += 1

    return {k: dict(v) for k, v in field_counts.items()}, cross_cov
```

---

## 4. Parallel Regression Runner Pattern (`subprocess` + `ThreadPoolExecutor`)
Because `subprocess.run()` releases Python's GIL while waiting on external EDA simulator processes, `concurrent.futures.ThreadPoolExecutor` scales cleanly across CPU cores with per-seed timeout handling (`subprocess.TimeoutExpired`).
