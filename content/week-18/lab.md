---
week: 18
phase: "CH4: ADV UVM + PY"
title: "Lab 18: End-to-End Python Regression Triage & Cross-Coverage CLI Tool"
estimated_hours: 3
---

# Lab 18: End-to-End Python Regression Triage & Cross-Coverage CLI Tool

**Target Platform:** Local Python 3.10+ environment (standard library only: `json`, `re`, `collections`, `argparse`, `pathlib`, `unittest`).\
**Rule:** Build from an empty file without AI code generation.

## Part A: Instruction Trace Analyzer (`--trace-json`)
Write a Python CLI tool `dv_triage.py` that accepts `--trace-json <path>`:
1. Loads a JSON array of processor/bus transactions with dynamic keys (`cmd`, `dst`, `burst`, `err`, etc.).
2. Computes per-field value histograms (`dynamic_counts[field][value]`) and assigns deterministic `INST_001`, `INST_002`, ... IDs to every unique cross-coverage combination (`tuple(sorted(...))`).
3. Prints the top 5 most frequent cross-coverage IDs and exports a summary JSON report (`coverage_summary.json`).

## Part B: Multi-Seed UVM Log Bucketer (`--log-dir`)
Extend `dv_triage.py` to accept `--log-dir <directory>`:
1. Streams through all `*.log` files using line-by-line file iteration.
2. Extracts the **first** `UVM_ERROR` or `UVM_FATAL` signature (`[MSG_ID] file:line`) per log, tracks simulation seed (`+ntb_random_seed=<N>`), detects silent crashes (missing `[LAB PASS]` / `UVM Report Summary`), and groups all failures into clean triage buckets sorted by failure count (largest bucket first).

## Part C: Self-Verifying `unittest` Suite (`--run-tests`)
Include a built-in `--run-tests` flag using Python's `unittest` module that generates synthetic passing, failing, crashed, and JSON trace fixtures in a temporary directory (`tempfile.TemporaryDirectory`), verifies exact bucket counts and cross-coverage IDs, and prints `[LAB 18 PASS]`.

## Submission
Push your `.py` file to `dv-interview-labs/week-18/lab18_dv_triage.py` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Added `--trace-json` parsing for records with dynamic fields
- [ ] Computed per-field histograms and deterministic cross-coverage IDs
- [ ] Printed the five most frequent cross-coverage IDs and exported the summary JSON
- [ ] Added `--log-dir` processing with streaming file iteration
- [ ] Extracted the first error signature and simulation seed for each log
- [ ] Detected missing completion markers and grouped failures by signature
- [ ] Sorted triage buckets by descending failure count
- [ ] Added `--run-tests` with temporary passing, failing, crashed, and trace fixtures
- [ ] Tests verify exact bucket counts and cross-coverage IDs
- [ ] Successful self-test prints `[LAB 18 PASS]`
- [ ] Pushed the lab file and submitted it for code review
