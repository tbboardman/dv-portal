---
week: 12
phase: "CH3: UVM CORE"
title: "Homework: Factory Overrides, Late Randomization & Sequencer Arbitration"
estimated_hours: 2
---

# Week 12 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Why `new()` Breaks UVM Factory Overrides
Suppose `base_seq` creates transactions using `req = new("req");` instead of `req = bus_txn::type_id::create("req");`. Later, a test calls `bus_txn::type_id::set_type_override(err_bus_txn::get_type());` in `build_phase`.
1. What concrete object type does `req` end up being at runtime, and why?
2. Write the exact line of code in `test::build_phase` to apply an **instance override** replacing `bus_txn` with `err_bus_txn` *only* inside `uvm_test_top.env.ag1.sqr.*` while keeping `ag0` untouched.

### Problem 2: Late Randomization & `start_item` / `finish_item`
1. Explain why calling `req.randomize()` **after** `start_item(req)` and **before** `finish_item(req)` is superior to randomizing `req` *before* `start_item(req)` when a sequence depends on a shared status variable updated by the monitor/scoreboard.
2. What exact driver method unblocks `finish_item(req)` inside the sequence?

### Problem 3: `lock()` vs. `grab()` Deadlock & Priority Trap
Three sequences (`seq_A`, `seq_B`, `seq_C`) are running concurrently on the same `uvm_sequencer`:
* `seq_A` currently holds the sequencer and is executing `finish_item(req1)`.
* `seq_B` is already waiting in the arbitration queue via `start_item(req2)`.
* `seq_C` calls `grab(this)` at the exact same timestamp.

1. Which sequence gets the sequencer immediately after `seq_A` finishes `req1`—`seq_B` or `seq_C`? Why?
2. What happens to the entire testbench if `seq_C` calls `grab(this)` and returns from `body()` without calling `ungrab(this)`?

## Checklist

- [ ] Problem 1: Determined the runtime type created by direct `new()`
- [ ] Problem 1: Explained why direct construction bypasses factory overrides
- [ ] Problem 1: Wrote the requested `ag1` instance override
- [ ] Problem 2: Explained how late randomization uses the latest shared state
- [ ] Problem 2: Identified the driver call that unblocks `finish_item`
- [ ] Problem 3: Determined whether `seq_B` or `seq_C` receives the sequencer next
- [ ] Problem 3: Explained the effect of returning without `ungrab`
- [ ] Reviewed answers against the lecture and submitted for tutor review
