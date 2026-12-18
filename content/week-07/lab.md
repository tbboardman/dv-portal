---
week: 7
phase: "CH2: SVA + COVERAGE"
title: "Lab 07: Non-Intrusive `bind` Checker for a Synchronous FIFO"
estimated_hours: 3
---

# Lab 07: Non-Intrusive `bind` Checker for a Synchronous FIFO

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not put any assertions inside `sync_fifo.sv`—attach them strictly via `bind`.

## Part A: Synthesizable Synchronous FIFO DUT (`sync_fifo`)
Write a clean RTL module `sync_fifo #(parameter int DEPTH = 8, parameter int DATA_W = 16)` with:
* Ports: `clk`, `rst_n`, `wr_en`, `wr_data[DATA_W-1:0]`, `rd_en`, `rd_data[DATA_W-1:0]`, `full`, `empty`.
* Internal pointers/counter: `wr_ptr`, `rd_ptr`, and `count` (`0` to `DEPTH`).
* Behavior: Standard synchronous FIFO supporting simultaneous read + write when neither empty nor full, and ignoring writes when `full && !rd_en` or reads when `empty && !wr_en`.

## Part B: Standalone Bound Assertion Module (`fifo_bind_checker`)
Create a separate module `fifo_bind_checker` that connects to `sync_fifo` (including its internal `count`, `wr_ptr`, and `rd_ptr`) using a `bind` statement in `tb_top`, implementing:
1. **Flag Integrity (`a_flags`):** `full == (count == DEPTH)` and `empty == (count == 0)` on every active clock.
2. **Pointer Wrap & Distance (`a_ptr_consistency`):** When `count < DEPTH`, `(wr_ptr - rd_ptr) mod DEPTH == count`.
3. **Data Integrity via Local Variables (`a_fifo_order`):** Capture `wr_data` and current `count` on a valid write (`wr_en && !full`), and verify using `strong(...)` that after `captured_count` valid reads (`(rd_en && !empty)[=captured_count]`), the very next valid read (`##1 (rd_en && !empty)`) outputs `rd_data == captured_data`!
4. **Reachability Covers:** Add `cover property` checks for full-to-empty drain, simultaneous `wr_en && rd_en` while `full`, and pointer wrap-around.

## Part C: Verification & Bug Injection
In `module tb_top`:
1. Run directed fill/drain + 100 random push/pop cycles; confirm all assertions pass and all cover properties hit.
2. Add a `+define+BUG_PTR` switch inside `sync_fifo` that corrupts `wr_ptr` wrap-around once, verify your bound checker catches it via `a_fifo_order` or `a_ptr_consistency`, and print `[LAB 07 PASS]` on the clean run.

## Submission
Push your `.sv` file to `dv-interview-labs/week-07/lab07_bind_fifo.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Implemented the parameterized synchronous FIFO with pointers, count, and flags
- [ ] Kept all assertions outside the DUT and attached the checker using `bind`
- [ ] Connected internal count and pointer signals to the bound checker
- [ ] Added flag-integrity and pointer-consistency assertions
- [ ] Added a local-variable data-order checker with strong completion semantics
- [ ] Added full-to-empty, simultaneous-operation, and pointer-wrap covers
- [ ] Ran directed fill/drain and 100 random push/pop cycles with no assertion errors
- [ ] Confirmed all reachability cover properties hit
- [ ] Verified the `BUG_PTR` run is caught by the bound checker
- [ ] Clean simulation prints `[LAB 07 PASS]`
- [ ] Pushed the lab file and submitted it for code review
