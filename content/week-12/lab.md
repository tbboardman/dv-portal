---
week: 12
phase: "CH3: UVM CORE"
title: "Lab 12: Factory Overrides, Layered Sequences & Sequencer `grab()` Preemption"
estimated_hours: 3
---

# Lab 12: Factory Overrides, Layered Sequences & Sequencer `grab()` Preemption

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without templates or AI code generation.

## Part A: Base vs. Derived Transaction & Factory Override
1. Create **`bus_txn extends uvm_sequence_item`** with `rand bit [7:0] addr;`, `rand bit [15:0] data;`, and constraint `c_aligned { addr[1:0] == 2'b00; }`.
2. Create **`unaligned_err_txn extends bus_txn`** that turns off `c_aligned` (`c_aligned.constraint_mode(0);`) and constrains `addr[1:0] != 2'b00;`.
3. Create a reusable **`traffic_seq extends uvm_sequence #(bus_txn)`** that sends 6 transactions using `bus_txn::type_id::create("req")` and explicit `start_item()` / `randomize()` / `finish_item()`.

## Part B: Concurrent Sequences + `grab()` Interrupt Preemption
1. Create **`irq_handler_seq extends uvm_sequence #(bus_txn)`** that waits `#25ns`, calls `grab(this)`, sends 2 high-priority status-read transactions (`addr == 8'hF0`), and calls `ungrab(this)`.
2. In **`override_and_arb_test extends uvm_test`**:
   * Apply a factory type override (`bus_txn` -> `unaligned_err_txn`) in `build_phase`.
   * Run `traffic_seq` and `irq_handler_seq` concurrently (`fork ... join`) on `env.agent.sqr`.
   * Verify in your monitor/scoreboard that: (a) all generated transactions are `unaligned_err_txn` instances, and (b) `irq_handler_seq`'s 2 transactions execute back-to-back without interruption from `traffic_seq`.
   * Print `[LAB 12 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-12/lab12_factory_sequences.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `bus_txn` with the aligned-address constraint
- [ ] Created `unaligned_err_txn` and disabled the base alignment constraint
- [ ] Implemented `traffic_seq` with factory creation and explicit item handshake
- [ ] Implemented `irq_handler_seq` with `grab`, two status reads, and `ungrab`
- [ ] Applied the base-to-error transaction type override in `build_phase`
- [ ] Ran traffic and interrupt sequences concurrently on the same sequencer
- [ ] Verified all generated transactions are `unaligned_err_txn` instances
- [ ] Verified the interrupt transactions execute back-to-back without interruption
- [ ] Clean simulation prints `[LAB 12 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
