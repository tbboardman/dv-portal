---
week: 18
phase: "CH4: ADV UVM + PY"
title: "Homework: Python Log Triage, Character Frequency & JSON Cross-Coverage"
estimated_hours: 2
---

# Week 18 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.py` file, then paste your answers into our tutor session for review.

### Problem 1: Second Most Common Alphanumeric Character (Real Interview Question)
Write a clean, idiomatic Python function `second_most_common_alnum(text: str) -> tuple[str, int]` that:
1. Counts occurrences of **alphanumeric characters only** (`ch.isalnum()`, ignoring whitespace and punctuation). Clarify case-folding (`ch.lower()`) vs. case-sensitive handling.
2. Uses `collections.Counter` (or a dictionary) in O(N) time to find the **second most frequently occurring** alphanumeric character and its exact count.
3. Properly handles ties or strings with fewer than 2 distinct alphanumeric characters.

### Problem 2: JSON Processor Instruction Cross-Coverage Parser (Real Interview Question)
You are given a JSON file containing a list of processor instruction dictionaries (e.g., `[{"cmd": "ADD", "dst": "R1", "src": "R2"}, {"cmd": "LOAD", "dst": "R1", "addr": "0x100"}]`—note that different instructions may have different sets of keys!).
1. Write a Python function `analyze_instructions(file_path: str)` that dynamically counts how many times each field value occurs (`dynamic_counts[key][value]`) **and** assigns a unique cross-coverage ID (`INST_001`, `INST_002`, ...) to every unique combination of `(key, value)` pairs.
2. Explain why `tuple(sorted(inst.items()))` works as a dictionary key in Python, and what happens if one of the JSON values is a Python `list` (e.g., `"operands": ["R1", "R2"]`).

### Problem 3: Streaming Multi-GB Simulation Log Triage
A nightly regression produces 400 simulation logs, some exceeding 3 GB due to `UVM_HIGH` debug printing.
1. Why will `lines = open("sim.log").readlines()` crash or stall your regression triage script, and how do you fix it?
2. Suppose a test log contains **zero** `UVM_ERROR` lines, **zero** `UVM_FATAL` lines, and exit code `0`, yet the test actually hung before reaching `report_phase`. How should your Python parser detect this false pass?

## Checklist

- [ ] Problem 1: Counted alphanumeric characters with an explicit case-handling policy
- [ ] Problem 1: Found the second most common character in linear time
- [ ] Problem 1: Defined and tested tie handling and fewer-than-two-character cases
- [ ] Problem 2: Counted field values across instructions with differing keys
- [ ] Problem 2: Assigned unique IDs to normalized cross-coverage combinations
- [ ] Problem 2: Explained tuple-key hashability and list-valued input handling
- [ ] Problem 3: Explained bulk-read memory costs and a streaming alternative
- [ ] Problem 3: Described how to detect missing successful test completion
- [ ] Reviewed answers against the lecture and submitted for tutor review
