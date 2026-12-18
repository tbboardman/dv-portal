---
week: 16
phase: "CH4: ADV UVM + PY"
title: "Lab 16: Stackable Driver Callbacks & Negative-Test Report Catcher"
estimated_hours: 3
---

# Lab 16: Stackable Driver Callbacks & Negative-Test Report Catcher

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file. Do not use AI code generation.

## Part A: Driver with Callback Hooks & Checker Monitor
1. Create **`pkt_txn extends uvm_sequence_item`** (`rand bit [7:0] addr;`, `rand bit [15:0] data;`, `bit [7:0] checksum;` where valid `checksum = addr ^ data[7:0] ^ data[15:8]`).
2. Create **`pkt_drv_cb extends uvm_callback`** with virtual hook `virtual task pre_drive(pkt_driver drv, pkt_txn tr);`.
3. Create **`pkt_driver extends uvm_driver #(pkt_txn)`** with `` `uvm_register_cb(pkt_driver, pkt_drv_cb) `` that computes valid `tr.checksum`, invokes `` `uvm_do_callbacks(pkt_driver, pkt_drv_cb, pre_drive(this, tr)) ``, and drives the transaction.
4. Create **`pkt_checker extends uvm_scoreboard`** that checks incoming transactions and emits `` `uvm_error("BAD_CSUM", "Checksum mismatch detected!") `` whenever `tr.checksum != (tr.addr ^ tr.data[7:0] ^ tr.data[15:8])`.

## Part B: Stackable Callbacks + `uvm_report_catcher` Negative Test
1. Implement **two independent callbacks** extending `pkt_drv_cb`:
   * **`delay_jitter_cb`:** Adds a `#5ns` delay before every transaction and logs `[CB_JITTER]`.
   * **`corrupt_csum_cb`:** Flips `tr.checksum ^= 8'h01` on transaction #3 only (counting transactions internally).
2. Implement **`csum_err_catcher extends uvm_report_catcher`** that intercepts `"BAD_CSUM"` `UVM_ERROR`s, increments `caught_cnt`, demotes them to `UVM_INFO`, and returns `THROW`.
3. In **`neg_cb_test extends uvm_test`**:
   * Attach **both** `delay_jitter_cb` and `corrupt_csum_cb` to `env.drv` in `connect_phase` (demonstrating stackable callbacks!).
   * Attach `csum_err_catcher` globally (`uvm_report_cb::add(null, catcher)`).
   * Send 5 packets, assert in `check_phase` that `catcher.caught_cnt == 1` (failing if `0` or `> 1`), and print `[LAB 16 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-16/lab16_callbacks_catcher.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `pkt_txn` with address, data, and checksum fields
- [ ] Defined the callback base class and registered its driver callback type
- [ ] Driver computes a valid checksum before invoking callback hooks
- [ ] Checker emits `BAD_CSUM` for checksum mismatches
- [ ] Implemented the delay callback with timing and log messages
- [ ] Implemented corruption on transaction 3 only
- [ ] Attached both callbacks to the same driver
- [ ] Catcher counts and demotes only the expected checksum errors
- [ ] Sent five packets and verified exactly one caught error in `check_phase`
- [ ] Clean negative-test run prints `[LAB 16 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
