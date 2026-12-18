---
week: 6
phase: "CH2: SVA + COVERAGE"
title: "Lab 06: SVA Protocol Checker Suite for a Handshake Arbiter"
estimated_hours: 3
---

# Lab 06: SVA Protocol Checker Suite for a Handshake Arbiter

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium — ensure waveform/assertion reporting is enabled).\
**Rule:** Build from an empty file. Do not use AI code generation.

## Part A: Interface-Embedded SVA Protocol Checker
Create a SystemVerilog interface `arb_if(input logic clk, input logic rst_n)` with signals `logic [1:0] req`, `logic [1:0] gnt`, and `logic busy`. Embed **5 concurrent assertions** and **3 cover properties** directly inside `arb_if`:
1. **Mutual Exclusion (`a_gnt_onehot0`):** `gnt` must never have more than one bit asserted simultaneously (`$onehot0(gnt)`).
2. **Grant Requires Request (`a_gnt_has_req`):** If `gnt[i]` is high on cycle N, `req[i]` must have been high on cycle N-1 or cycle N.
3. **Request Persistence (`a_req_stable`):** Once `req[i]` rises, it must remain high until `gnt[i]` is asserted.
4. **Busy Lockout (`a_no_new_gnt_while_busy`):** While `busy` is high, `gnt` must remain stable (`$stable(gnt)`).
5. **Bounded Fairness (`a_req0_bounded_gnt`):** Whenever `$rose(req[0])` occurs, `gnt[0]` must be asserted within `1` to `6` clock cycles.
6. **Cover Properties:** Add `cover property` checks verifying that `gnt[0]`, `gnt[1]`, and simultaneous contention (`req == 2'b11`) all occur.

## Part B: Good-DUT vs. Buggy-DUT Assertion Verification
In `module tb_top`:
1. Drive a **clean stimulus sequence** where all 5 assertions pass with zero errors and all 3 `cover property` points hit.
2. Add a `+define+INJECT_BUG` compile-time switch that injects **two deliberate protocol violations** (e.g., dropping `req[0]` early before `gnt[0]` and asserting `gnt == 2'b11`), and verify your SVA suite catches both violations with clear `$error` messages.
3. Print `[LAB 06 PASS]` at the end of the clean run.

## Submission
Push your `.sv` file to `dv-interview-labs/week-06/lab06_sva_checker.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `arb_if` with request, grant, and busy signals
- [ ] Added the mutual-exclusion assertion
- [ ] Added the grant-requires-request assertion
- [ ] Added the request-persistence assertion
- [ ] Added the busy-lockout assertion
- [ ] Added the bounded-fairness assertion for request 0
- [ ] Added all three cover properties
- [ ] Clean run reports zero assertion errors and hits all three cover points
- [ ] `INJECT_BUG` run detects both deliberate protocol violations with clear errors
- [ ] Clean simulation prints `[LAB 06 PASS]`
- [ ] Pushed the lab file and submitted it for code review
