---
week: 4
phase: "CH1: SV DEEP DIVE"
title: "Constrained Randomization & Solver Mechanics"
estimated_hours: 6
references:
  - label: "ChipVerify: SV Constraints & Solver"
    url: "https://chipverify.com"
  - label: "Verification Guide: SV Randomization"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog Randomization"
    url: "https://doulos.com"
---

# Week 4: Constrained Randomization & Solver Mechanics

## 1. Bidirectional Constraint Solving & `solve...before`
SystemVerilog's constraint solver evaluates all active constraints **simultaneously and bidirectionally**—it does not execute top-to-bottom like procedural code.
* **The Probability Skew Trap:**
```systemverilog
  class pkt;
    rand bit       is_err;
    rand bit [3:0] err_code;
    constraint c_err {
      (is_err == 0) -> (err_code == 0);
      (is_err == 1) -> (err_code != 0);
    }
  endclass
```
  Because there are **15** legal solutions where `is_err == 1` (`err_code` = 1..15) and only **1** solution where `is_err == 0` (`err_code` = 0), the solver picks `is_err == 1` **15/16 (93.75%)** of the time!
* **The Fix (`solve ... before`):**
```systemverilog
  constraint c_order { solve is_err before err_code; }
```
  `solve...before` does **not** change the legal solution space—it forces the solver to choose `is_err` uniformly first (50/50) and then pick `err_code` given that choice. *(Note: `randc` variables are always solved before `rand` variables automatically).*

---

## 2. `rand` vs. `randc` & Cyclic Nuances
* **`rand`:** Standard uniform random variable (with replacement).
* **`randc`:** Cyclic random variable—iterates through **every** valid value in its domain once before repeating any value.
* **Interview Traps on `randc`:**
  1. Changing an inline constraint (`randomize() with { ... }`) or toggling `constraint_mode()` resets the `randc` cycle history.
  2. Keep `randc` bit-widths small (≤ 8 bits); large `randc` fields consume significant simulator memory to track visited states.

---

## 3. Distribution (`dist`), `inside`, `unique` & Implication (`->` vs. `if-else`)
* **`dist` Operators (`:=` vs. `:/`):**
  * `:=` assigns the weight to **every individual value** in the range: `[1:3] := 10` gives `1`, `2`, and `3` weight 10 each (total 30).
  * `:/` divides the weight **equally across the range**: `[1:3] :/ 30` gives `1`, `2`, and `3` weight 10 each (total 30).
* **Bidirectional Implication (`->`):**
  * `(mode == BURST) -> (len inside {[4:16]});` is **bidirectional**: if `len` is chosen as `2`, the solver is forced to set `mode != BURST`!
* **`unique` Keyword:**
  * `constraint c_uniq { unique {a, b, c}; }` or `unique {arr};` enforces distinct values across variables or array elements without writing O(N²) nested `foreach` inequality loops.

---

## 4. Dynamic Array Constraints & `soft` Constraints
* **Constraining Dynamic Array Size & Elements Together:**
```systemverilog
  class burst_txn;
    rand bit [7:0] payload[];
    constraint c_size { payload.size() inside {[4:16]}; }
    constraint c_data {
      foreach (payload[i]) {
        if (i > 0) payload[i] > payload[i-1]; // Strictly ascending bytes
      }
    }
  endclass
```
  *Never* constrain `payload.size()` to a huge unbounded value—always bound dynamic array sizes explicitly.
* **`soft` Constraints (`soft x == 0;`):**
  * Establishes a default constraint that can be **quietly overridden** by a higher-priority `randomize() with { x == 5; }` inline constraint without causing a solver conflict (`randomize()` returning `0`).
* **Debugging Solver Failures (`randomize() == 0`):**
  * Always wrap `assert(txn.randomize()) else $fatal(...)` (never put `randomize()` inside a bare `assert()` if assertions might be turned off with `$assertoff`!).
  * Use `txn.constraint_mode(0)` or `txn.c_name.constraint_mode(0)` and `txn.var.rand_mode(0)` to isolate conflicting constraints.
