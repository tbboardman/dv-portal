---
week: 9
phase: "CH2: SVA + COVERAGE"
title: "Coverage Closure, Regression Triage & vPlan Execution"
estimated_hours: 6
references:
  - label: "ChipVerify: Verification Plan & Coverage Closure"
    url: "https://chipverify.com"
  - label: "Verification Guide: Functional Coverage Closure"
    url: "https://verificationguide.com"
  - label: "Doulos: Verification Methodology KnowHow"
    url: "https://doulos.com"
---

# Week 9: Coverage Closure, Regression Triage & vPlan Execution

## 1. The Verification Plan (vPlan) & Executable Traceability
Commercial tapeout sign-off never relies on ad-hoc testing—it starts with a **vPlan** mapping every specification requirement to an automated check and a coverage metric:
1. **Feature Extraction:** Break the architectural spec into atomic features (reset behavior, normal datapath, backpressure/stalls, error injection, power/clock gating, register access).
2. **Checker Mapping:** Assign each feature to an automated oracle (scoreboard comparison, SVA property, or RAL predictor check).
3. **Coverage Back-Annotation:** Link every vPlan item to specific `covergroup` bins, `cover property` points, or RTL code-coverage metrics so regression tools auto-compute feature completion.

---

## 2. Systematic Coverage Closure Workflow (When Regressions Plateau)
When your nightly regression hits ~92–95% coverage and stops climbing with new random seeds, follow this disciplined 4-step closure loop:

| Step | Action | Engineering Reasoning |
| :--- | :--- | :--- |
| **1. Triage Coverage Holes** | Separate **Functional Coverage** holes from **Code Coverage** holes (Line, Branch, Toggle, FSM). | Functional holes mean your stimulus hasn't hit a spec scenario; code holes mean RTL paths weren't activated or are dead logic. |
| **2. Root-Cause Every Hole** | Classify each uncovered bin/branch into one of **4 buckets**: (A) Under-constrained/low-probability stimulus, (B) Missing directed/corner-case test, (C) Architecturally unreachable (`ignore_bins` / exclusion waiver), or (D) Genuine RTL bug! | **Interview Gold:** Never blindly add waivers! Unreachable code or an unhit `cover property` frequently exposes a real RTL logic bug (e.g., an FSM state transition condition that can never evaluate true). |
| **3. Adjust Weights vs. Targeted Sequences** | Use `dist` weights or virtual sequences to steer constrained-random traffic toward rare corners *before* writing purely directed tests. | Constrained-random steering preserves random background noise around the corner case, catching interaction bugs that isolated directed tests miss. |
| **4. Formal Proof for Unreachability** | Use formal dead-code/unreachability analysis (e.g., JasperGold / VC Formal) before signing off on RTL coverage waivers. | Proves mathematically that an uncovered branch/expression cannot be reached under legal input assumptions. |

---

## 3. Seed Management, Reproducibility & Regression Triage
* **Determinism (`+ntb_random_seed=<N>` / `-svseed <N>`):**
  * Every failure in a 500-seed regression **must** be 100% reproducible by re-running the exact test name + random seed + plusargs.
  * **Common Reproducibility Killers (Never Do These):**
    * Using `$urandom` / `$random` (global unseeded RNG) inside classes instead of `obj.randomize()` or `std::randomize()` (which obey per-thread/per-object hierarchical seeding).
    * Relying on associative array iteration order when keys are class handles (memory addresses vary across runs!).
* **Regression Triage & Failure Bucketing:**
  * Group failing seeds by **first failing signature** (earliest UVM_ERROR / SVA failure message and failing module/line) rather than debugging 80 failing logs individually.
  * **Always debug the shortest failing seed first** (smallest simulation timestamp to first error)—it minimizes waveform dump size and isolates the root cause fastest.

---

## 4. Tapeout Sign-Off Criteria ("How Do You Know You're Done?")
When a Principal Engineer asks *"How do you know verification is complete?"*, anchor your answer on **5 objective exit criteria**:
1. **100% vPlan Pass Rate:** Every planned feature has automated checks passing across regressions.
2. **Code & Functional Coverage Targets Met:** Typically 100% Functional Coverage + target Code Coverage (e.g., >98% line/branch/FSM) with every exclusion waiver peer-reviewed and justified.
3. **Zero Open P0/P1 Bugs & Flat Bug Discovery Rate:** Bug find rate has decayed to zero over sustained regression runs.
4. **Assertion & X-Propagation Clean:** Zero SVA failures and clean X-propagation checks across reset and power/clock-gating transitions.
5. **Regression Stability:** Multiple consecutive clean full-regression runs across fresh random seeds.
