---
week: 9
phase: "CH2: SVA + COVERAGE"
title: "Lab 09: Automated Coverage-Hole Closure & Seed Regression Runner"
estimated_hours: 3
---

# Lab 09: Automated Coverage-Hole Closure & Seed Regression Runner

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM base classes or AI code generation.

## Part A: Multi-Corner DUT & Coverage Model (`dma_arbiter`)
Create a small RTL module `dma_arbiter` with 3 request channels (`req[2:0]`), a `high_prio_mode` input, and `abort` input:
* Channel 2 is an emergency DMA channel that only triggers when `high_prio_mode == 1 && req[2] == 1 && !abort`.
* Include a `covergroup cg_arb` tracking `cp_req` (`0..7`), `cp_prio` (`0, 1`), `cp_abort` (`0, 1`), and `cx_all: cross cp_req, cp_prio, cp_abort` (with `ignore_bins` for `req == 0` while `abort == 1`).

## Part B: Two-Phase Regression Closure Script / Stimulus Controller
In `module tb_top`:
1. **Phase 1 (Unbiased Random Baseline):** Run 100 transactions where `high_prio_mode` has only a 5% probability and `req[2]` has a 10% probability. Print the exact coverage percentage after Phase 1 and list which bins/crosses remain uncovered using `cg_arb.get_inst_coverage()`.
2. **Phase 2 (Targeted Closure Mode via Plusarg `+CLOSURE_MODE`):**
   * Read `$test$plusargs("CLOSURE_MODE")` at runtime.
   * When `+CLOSURE_MODE` is passed, dynamically shift constraint weights (`dist`) and sweep corner combinations (`high_prio_mode == 1`, `req == 3'b111`, back-to-back aborts) until `cg_arb.get_inst_coverage() == 100.0`.
3. Verify that running with `+ntb_random_seed=123` (or your simulator's seed flag) produces identical transaction sequences across two consecutive runs, and print `[LAB 09 PASS]`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-09/lab09_cov_closure.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `dma_arbiter` with three request channels, priority mode, and abort
- [ ] Implemented the emergency-channel activation rule
- [ ] Added request, priority, and abort coverpoints and their cross
- [ ] Excluded the specified no-request/abort combinations
- [ ] Ran the 100-transaction baseline with the specified stimulus probabilities
- [ ] Printed baseline instance coverage and identified remaining coverage holes
- [ ] Enabled targeted closure through the `CLOSURE_MODE` plusarg
- [ ] Adjusted stimulus weights and exercised corner combinations to reach 100% coverage
- [ ] Confirmed identical transaction sequences across two runs with the same seed
- [ ] Simulation prints `[LAB 09 PASS]`
- [ ] Pushed the lab file and submitted it for code review
