---
week: 8
phase: "CH2: SVA + COVERAGE"
title: "Homework: Coverpoint Bins, Cross Pruning & Coverage Traps"
estimated_hours: 2
---

# Week 8 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Scalar Bin vs. Array Bin Bug
Examine the two `coverpoint` declarations below for a 3-bit opcode `bit [2:0] op`:
```systemverilog
coverpoint op {
  bins valid_a = {[0:5]};
  bins valid_b[] = {[0:5]};
}
```
Suppose during a test run, `op` only ever takes the value `3'd2`.
1. What is the exact coverage percentage of bin `valid_a`?
2. What is the exact coverage percentage of `valid_b[]`?
3. What happens to the overall `coverpoint op` score if `op` subsequently takes the value `3'd7` (which is not listed in any bin)?

### Problem 2: Designing a Pruned Cross-Coverage Model
A memory controller supports:
* `cmd`: `READ` (`0`), `WRITE` (`1`), `PREFETCH` (`2`), `RSVD` (`3` — hardware must never receive this)
* `cacheable`: `0` (uncached), `1` (cacheable)
* `burst_len`: `1`, `2`, `4`, `8` beats

Specification constraints:
* `PREFETCH` commands are **only** valid when `cacheable == 1` and `burst_len` is `4` or `8`.
* Uncached (`cacheable == 0`) `WRITE` commands never use `burst_len == 8`.

Write a complete SystemVerilog `covergroup` (using `with function sample(...)`) that:
1. Flags an error if `cmd == RSVD` is ever observed.
2. Tracks all legal combinations of `(cmd, cacheable, burst_len)` while pruning the architecturally impossible combinations from the coverage denominator so 100% functional coverage is achievable.

### Problem 3: Transition Bins & `iff` Reset Filtering
Write a `coverpoint` for a 2-bit power-state signal `pwr_state` (`OFF=0`, `IDLE=1`, `ACTIVE=2`, `SLEEP=3`) guarded by `rst_n` that tracks:
1. Every individual state.
2. Valid wake-up transitions (`SLEEP => IDLE => ACTIVE`).
3. Direct illegal transitions from `OFF` straight to `ACTIVE` (`OFF => ACTIVE`).

## Checklist

- [ ] Problem 1: Calculated scalar-bin and array-bin coverage after sampling opcode 2
- [ ] Problem 1: Explained the effect of sampling an unlisted opcode on overall coverage
- [ ] Problem 2: Created a procedurally sampled covergroup with explicit bins
- [ ] Problem 2: Flagged reserved commands as illegal
- [ ] Problem 2: Pruned invalid PREFETCH and uncached WRITE combinations from the cross
- [ ] Problem 3: Covered every power state with reset filtering
- [ ] Problem 3: Added valid wake-up and illegal direct-transition bins
- [ ] Reviewed answers against the lecture and submitted for tutor review
