---
week: 6
phase: "CH2: SVA + COVERAGE"
title: "Immediate & Concurrent SystemVerilog Assertions"
estimated_hours: 6
references:
  - label: "ChipVerify: SVA Sequences & Operators"
    url: "https://chipverify.com"
  - label: "Verification Guide: SVA Tutorial"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog Assertions KnowHow"
    url: "https://doulos.com"
---

# Week 6: Immediate & Concurrent SystemVerilog Assertions (SVA)

## 1. Immediate vs. Concurrent Assertions
Commercial interviews routinely ask you to compare immediate and concurrent assertions—and why formal tools only use concurrent assertions:
* **Immediate Assertions (`assert (cond) ... else ...`):**
  * Procedural statements executed inside `always` or `initial` blocks just like an `if` statement.
  * Evaluate in the **Active** (or Observed, for deferred `assert #0`) region without clock sampling—vulnerable to combinational glitches if placed inside `always_comb`.
  * Ignored by formal model-checking tools.
* **Concurrent Assertions (`assert property (@(posedge clk) ...)`):**
  * Clock-based temporal checks that sample signal values in the **Preponed** region (before RTL updates) and evaluate in the **Observed** region.
  * Can span multiple clock cycles and serve as the foundation for both dynamic protocol checking and formal verification.

---

## 2. Implication Operators & Vacuous Pass
Every temporal protocol check relies on an antecedent triggering a consequent:
* **Overlapped Implication (`|->`):** If the antecedent matches on cycle N, the consequent begins evaluating on the **same** cycle N.
* **Non-Overlapped Implication (`|=>`):** If the antecedent matches on cycle N, the consequent begins evaluating on cycle **N + 1** (equivalent to `|-> ##1`).
* **Vacuous Pass Trap:**
  * If the antecedent of `|->` or `|=>` is **false** on a clock edge, the assertion passes *vacuously*!
  * **Interview Fix:** Always pair `assert property` with a matching `cover property` of the antecedent + consequent so you verify the assertion actually triggered during simulation rather than passing vacuously 100% of the time.

---

## 3. Temporal Delays, Repetition Operators & Sampled Value Functions
Know these core operators cold for whiteboarding bus protocol checks:

| Syntax | Meaning | Example |
| :--- | :--- | :--- |
| `##N` / `##[M:N]` | Fixed or bounded cycle delay (`$` = infinity; avoid unbounded `[1:$]` in simulation if avoidable) | `req \|=> ##[1:4] ack;` |
| `[*N]` / `[*M:N]` | **Consecutive repetition:** Signal/sequence holds true on N consecutive clocks | `valid && !ready \|=> valid[*1:5];` |
| `[=N]` | **Non-consecutive repetition:** Signal is true N times (need not be consecutive; extra cycles allowed after last match) | `start \|-> done[=1] ##1 idle;` |
| `[->N]` | **Goto repetition:** Signal is true N times, with the N-th occurrence landing on the **exact** final cycle of the sequence | `req \|-> ack[->1] ##1 !req;` |
| `$rose(s)` / `$fell(s)` | Edge transitions between previous Preponed sample and current Preponed sample | `$rose(req) \|-> !ack;` |
| `$stable(s)` / `$past(s, N)` | Signal unchanged from previous cycle / value of `s` N clocks ago | `valid && !ready \|=> $stable(data);` |

### Classic Protocol Assertion Examples
```systemverilog
// 1. Valid-Ready Stability (AXI-Stream / Valid-Ready Handshake Rule)
property p_valid_data_stable;
  @(posedge clk) disable iff (!rst_n)
  (valid && !ready) |=> (valid && $stable(data));
endproperty
a_valid_data_stable: assert property (p_valid_data_stable)
  else $error("SVA FAIL: valid dropped or data changed before ready!");
c_handshake: cover property (@(posedge clk) disable iff (!rst_n) valid && ready);

// 2. Request-Acknowledge Timeout with Goto Repetition
property p_req_ack_handshake;
  @(posedge clk) disable iff (!rst_n)
  $rose(req) |=> ack[->1] ##1 !req;
endproperty
```

---

## 4. Reset Gating (`disable iff`) & `first_match`
* **`disable iff (!rst_n)`:** Asynchronously aborts any in-flight assertion evaluation whenever `rst_n` goes low—preventing false failures during reset assertions.
* **Why `first_match()` Matters:**
  * Suppose you write `(a ##[1:3] b) |-> c;`. If `a` is high at cycle 0, and `b` is high at cycle 1 **and** cycle 2, the antecedent creates **two** threads—forcing `c` to hold on *both* cycle 1 and cycle 2!
  * Wrapping the antecedent in `first_match(a ##[1:3] b) |-> c;` triggers the consequent **only** on the earliest match of `b`.
