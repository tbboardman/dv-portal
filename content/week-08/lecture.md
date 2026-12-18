---
week: 8
phase: "CH2: SVA + COVERAGE"
title: "Functional Coverage: Covergroups, Bins & Cross Coverage"
estimated_hours: 6
references:
  - label: "ChipVerify: SV Functional Coverage & Covergroups"
    url: "https://chipverify.com"
  - label: "Verification Guide: SV Covergroup & Cross"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog Functional Coverage"
    url: "https://doulos.com"
---

# Week 8: Functional Coverage: Covergroups, Bins & Cross Coverage

## 1. Code Coverage vs. Functional Coverage
Interviewers routinely ask you to distinguish these two metrics and explain why 100% of one does not imply 100% of the other:
* **Code Coverage (Implicit / Tool-Generated):** Measures how thoroughly the **RTL implementation** was exercised (Line/Statement, Branch, Condition, Toggle, FSM State/Transition). Cannot tell you if a required spec feature was never coded!
* **Functional Coverage (Explicit / Engineer-Written):** Measures how thoroughly the **design specification & verification plan (vPlan)** was exercised using `covergroup`s and `cover property` checks.
  * *100% Code Coverage + Low Functional Coverage* = You missed testing required spec combinations or corner cases (or the RTL is missing functionality).
  * *100% Functional Coverage + Low Code Coverage* = Either your coverage model has blind spots or the RTL contains dead/unreachable logic.

---

## 2. `covergroup` Architecture & Sampling Triggers
A `covergroup` can be sampled either on a **clocking event** or procedurally via the built-in **`.sample()`** method (most common inside UVM subscribers/monitors):

```systemverilog
covergroup cg_axi_txn with function sample(bit [31:0] addr, bit [3:0] len, bit [1:0] burst, bit is_write);
  option.per_instance = 1; // Track coverage per covergroup instance, not just merged type
  option.name = "cg_axi_txn";

  cp_dir: coverpoint is_write {
    bins READ  = {1'b0};
    bins WRITE = {1'b1};
  }

  cp_burst: coverpoint burst {
    bins FIXED = {2'b00};
    bins INCR  = {2'b01};
    bins WRAP  = {2'b10};
    illegal_bins RESERVED = {2'b11}; // Flags an immediate error if 2'b11 is ever sampled!
  }

  cp_len: coverpoint len {
    bins single     = {4'd0};
    bins short_brst = {[4'd1:4'd3]};
    bins med_brst   = {[4'd4:4'd11]};
    bins max_brst   = {[4'd12:4'd15]};
  }

  // Cross coverage with explicit pruning of architecturally illegal combinations
  cx_dir_burst_len: cross cp_dir, cp_burst, cp_len {
    // WRAP bursts in AXI only allow lengths of 2, 4, 8, or 16 beats (len = 1, 3, 7, 15)
    ignore_bins illegal_wrap_lens = binsof(cp_burst.WRAP) && !binsof(cp_len) intersect {4'd1, 4'd3, 4'd7, 4'd15};
  }
endgroup
```

---

## 3. Bin Types & Interview Traps

| Bin Construct | Behavior & Best Practice |
| :--- | :--- |
| **`bins b[] = {[0:7]};`** | Creates **8 separate bins** (one per value). All 8 must be hit for 100% coverage. |
| **`bins b = {[0:7]};`** | Creates **1 single scalar bin**—hitting *any single value* in `[0:7]` marks the entire bin 100% covered! *(Classic bug: forgetting `[]` when you meant individual bins!)* |
| **`bins trans = (0 => 1 => 2);`** | **Transition bin:** Tracks temporal value sequences across consecutive `.sample()` calls. Use `(0 => 1 [*3] => 2)` for repeated transitions. |
| **`wildcard bins`** | Matches `X`, `Z`, or `?` as don't-care bits (e.g., `wildcard bins opcode_alu = {8'b0101_????};`). |
| **`ignore_bins`** | Excludes unreachable or out-of-scope values/crosses from the coverage denominator without failing simulation. |
| **`illegal_bins`** | Flags a **runtime simulation error** if that value is ever sampled—doubling as a lightweight functional assertion. |

### `option.auto_bin_max` Trap
* If you write `coverpoint addr;` without explicit bins on a 32-bit signal, SystemVerilog divides 2³² values across `option.auto_bin_max` buckets (default = **64**), producing meaningless ranges like `auto[0:67108863]`.
* **Interview Rule:** Never rely on auto-bins for addresses, data buses, or large crosses. Always define explicit range/boundary bins (`zero`, `aligned`, `unaligned`, `max_addr`, `4kb_boundary`).

---

## 4. `option` vs. `type_option` & `iff` Guards
* **`iff (rst_n)` Guard:** `coverpoint state iff (rst_n);` prevents sampling garbage/reset states while `rst_n` is low.
* **`option.per_instance = 1;`:** Essential when instantiating the same `covergroup` inside multiple agents (e.g., Master 0 vs. Master 1); otherwise simulators merge instances into a single `type` metric by default.
* **`option.weight = 0;`:** Useful when a `coverpoint` exists solely to build a `cross` and shouldn't inflate the weighted coverage score on its own.
