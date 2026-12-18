---
week: 13
phase: "CH3: UVM CORE"
title: "Lab 13: Out-of-Order Multi-ID Scoreboard & Coverage Subscriber"
estimated_hours: 3
---

# Lab 13: Out-of-Order Multi-ID Scoreboard & Coverage Subscriber

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file. Do not use AI code generation.

## Part A: Transaction with Custom `do_copy` & `do_compare`
1. Create **`switch_pkt extends uvm_sequence_item`** with:
   * `rand bit [3:0] stream_id;`
   * `rand bit [31:0] payload;`
   * `bit [31:0] expected_crc;` (computed as `payload ^ {28'h0, stream_id}`)
2. Implement `do_copy()`, `do_compare()`, and `convert2string()` cleanly without relying on `` `uvm_field_* `` macros.

## Part B: Out-of-Order Scoreboard + `uvm_subscriber` Fanout
1. Create **`ooo_scoreboard extends uvm_scoreboard`** using `` `uvm_analysis_imp_decl(_in) `` and `` `uvm_analysis_imp_decl(_out) ``:
   * `write_in(switch_pkt tr)`: Clones `tr`, computes `expected_crc`, and pushes into `switch_pkt exp_bins[bit [3:0]][$];` keyed by `stream_id`.
   * `write_out(switch_pkt tr)`: Checks if `exp_bins.exists(tr.stream_id)` and `exp_bins[tr.stream_id].size() > 0` (triggering `UVM_ERROR` on unexpected/orphan responses), pops the front item for that `stream_id`, compares via `tr.compare(exp_tr)`, deletes empty keys, and increments `match_count`.
   * `check_phase()`: Flags `UVM_ERROR` if `exp_bins.num() > 0` or `match_count == 0`.
2. Create **`pkt_cov_subscriber extends uvm_subscriber #(switch_pkt)`** containing a `covergroup` on `stream_id` (`0..15`), connected to the **same** `ingress_ap` alongside `ooo_scoreboard` (demonstrating 1-to-many analysis port broadcast).

## Part C: Out-of-Order Stimulus Verification
In `module tb_top` / `ooo_test`:
1. Drive 32 ingress packets across all 16 `stream_id`s, and replay their egress completions in **shuffled/out-of-order** order across different `stream_id`s (while keeping per-`stream_id` FIFO order intact).
2. Confirm `match_count == 32`, `exp_bins.num() == 0`, `100%` `stream_id` coverage, and print `[LAB 13 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-13/lab13_ooo_scoreboard.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `switch_pkt` with stream ID, payload, and expected CRC
- [ ] Implemented custom copy, compare, and string conversion without field macros
- [ ] Added separate ingress and egress analysis implementations
- [ ] Ingress handling clones transactions and queues expected packets by stream ID
- [ ] Egress handling detects orphan responses, compares packets, and deletes empty keys
- [ ] End-of-test checks detect pending items and zero-match runs
- [ ] Connected both scoreboard and coverage subscriber to the ingress analysis port
- [ ] Replayed 32 completions out of order across IDs while preserving order within each ID
- [ ] Confirmed 32 matches, zero pending IDs, and 100% stream-ID coverage
- [ ] Clean simulation prints `[LAB 13 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
