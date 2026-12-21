---
week: 13
phase: "CH3: UVM CORE"
title: "Lab 13: Pipelined Driver (`get`/`put`), Passive Monitor & Out-of-Order Scoreboard"
estimated_hours: 3
---

# Lab 13: Pipelined Driver (`get`/`put`), Passive Monitor & Out-of-Order Scoreboard

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without templates or AI code generation.

## Part A: Multi-Channel Reordering DUT (`ooo_router_dut`)
Create a synthesizable RTL module **`ooo_router_dut`** with:
* Ingress: `in_valid`, `in_ready`, `in_id[1:0]`, `in_data[15:0]`.
* Egress: `out_valid`, `out_ready`, `out_id[1:0]`, `out_data[15:0]`.
* Behavior: Stores incoming packets into 4 per-ID internal 4-deep FIFOs (`id = 0..3`) and drains them in round-robin priority (causing packets from different `in_id`s to exit out-of-order whenever one channel backs up, while keeping same-ID packets in-order).

## Part B: Driver, Monitor & Analysis-FIFO Scoreboard
1. **`router_driver`:** Uses `seq_item_port.get_next_item(req)` -> `vif.driver_cb` -> `seq_item_port.item_done()`, plus randomizes idle cycles when `try_next_item(req)` returns `null` (or drives idle `in_valid = 0`).
2. **`router_monitor`:** Passively samples `valid && ready` on both ingress and egress interfaces, allocates a fresh `router_txn` per beat, and broadcasts via `uvm_analysis_port #(router_txn) ap`.
3. **`router_scoreboard`:**
   * Uses two **`uvm_tlm_analysis_fifo #(router_txn)`** instances (`ing_fifo` and `egr_fifo`) to pull ingress and egress transactions asynchronously in `run_phase`.
   * Clones incoming transactions (`$cast(tr_copy, tr.clone())`), stores expected packets in `router_txn exp_by_id[bit [1:0]][$]`, compares egress packets against `exp_by_id[act.id].pop_front()`, and verifies in `check_phase()` that every channel queue is empty and `total_matched >= 20`.
   * Print `[LAB 13 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-13/lab13_txn_handling_sb.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `ooo_router_dut` with ingress, egress, and four per-ID FIFOs
- [ ] Implemented round-robin draining that preserves order within each channel
- [ ] Built `router_driver` with the standard get/drive/item-done handshake
- [ ] Added idle behavior for periods with no sequencer request
- [ ] Built passive ingress and egress monitoring with fresh transaction allocation
- [ ] Connected monitor analysis ports to two scoreboard FIFOs
- [ ] Cloned expected transactions before storing them by channel ID
- [ ] Compared egress transactions against the corresponding channel queue
- [ ] Verified all channel queues are empty and at least twenty packets matched
- [ ] Clean simulation prints `[LAB 13 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
