---
week: 9
phase: "CH2: SVA + COVERAGE"
title: "Homework: Coverage Closure Triage, Seeding & Sign-Off"
estimated_hours: 2
---

# Week 9 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Diagnosing a Non-Reproducible Regression Failure
A nightly regression reports a scoreboard mismatch on `axi_stress_test` with `+ntb_random_seed=481920`. When you re-run the exact same command locally with `+ntb_random_seed=481920`, the test passes!
List **three distinct SystemVerilog coding mistakes** that cause a testbench to lose seed determinism across runs, and explain how to fix each one.

### Problem 2: Triage Scenario — Unreachable RTL Branch vs. RTL Bug
While closing code coverage on an arbitration block, you notice the `else if (grant_override && !bus_locked)` branch in the RTL has 0% branch coverage across 1,000 random seeds.
Walk through the exact steps you take to determine whether this hole requires:
1. A stimulus/constraint update,
2. A formal/manual coverage exclusion waiver, or
3. Filing an RTL bug against the designer.

### Problem 3: Cross-Coverage Explosion Prevention
A junior engineer writes `cross cp_addr, cp_data, cp_burst_len, cp_id;` where `cp_addr` has 64 auto-bins, `cp_data` has 64 auto-bins, `cp_burst_len` has 16 bins, and `cp_id` has 16 bins.
1. How many total cross bins does the simulator allocate?
2. Why does this hurt both simulator performance and coverage closure accuracy, and how would you refactor this cross for a real vPlan?

## Checklist

- [ ] Problem 1: Identified three distinct coding mistakes that break reproducibility
- [ ] Problem 1: Explained a concrete fix for each mistake
- [ ] Problem 2: Described how to investigate the uncovered branch and its enabling conditions
- [ ] Problem 2: Distinguished stimulus gaps, justified exclusions, and RTL bugs using evidence
- [ ] Problem 3: Calculated the total cross-bin count
- [ ] Problem 3: Explained performance and coverage-modeling costs
- [ ] Problem 3: Proposed a specification-driven refactoring of the cross
- [ ] Reviewed answers against the lecture and submitted for tutor review
