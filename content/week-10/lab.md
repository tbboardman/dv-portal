---
week: 10
phase: "CH3: UVM CORE"
title: "Lab 10: Building a Complete UVM Testbench Skeleton From Scratch"
estimated_hours: 3
---

# Lab 10: Building a Complete UVM Testbench Skeleton From Scratch

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without templates or AI code generation.

## Part A: Physical `interface` + Simple Register DUT
1. Write a SystemVerilog `interface simple_bus_if(input logic clk, input logic rst_n)` with `valid`, `ready`, `wr`, `addr[3:0]`, `wdata[15:0]`, `rdata[15:0]`, plus `driver_cb` and `monitor_cb` clocking blocks.
2. Write a compact synthesizable DUT `simple_mem_dut` (`16 x 16-bit` single-cycle valid/ready memory).

## Part B: Full UVM Component Hierarchy (`test` -> `env` -> `agent` -> `drv`/`mon`/`sqr` + `sb`)
Implement every core UVM class from scratch:
1. **`mem_txn extends uvm_sequence_item`:** `rand bit wr;`, `rand bit [3:0] addr;`, `rand bit [15:0] wdata;`, `bit [15:0] rdata;`, with custom `do_copy()`, `do_compare()`, and `convert2string()`.
2. **`mem_driver extends uvm_driver #(mem_txn)`:** Fetches `virtual simple_bus_if vif` and drives transactions via `vif.driver_cb`.
3. **`mem_monitor extends uvm_monitor`:** Passively samples accepted transfers (`valid && ready`) via `vif.monitor_cb` and broadcasts cloned transactions over `uvm_analysis_port #(mem_txn) ap`.
4. **`mem_agent extends uvm_agent`:** Supports both `UVM_ACTIVE` (creates `sqr`, `drv`, `mon` and connects `drv.seq_item_port.connect(sqr.seq_item_export)`) and `UVM_PASSIVE` (creates `mon` only).
5. **`mem_scoreboard extends uvm_scoreboard`** and **`mem_env extends uvm_env`** (containing one `UVM_ACTIVE` agent and one `UVM_PASSIVE` spy agent on the same bus).

## Part C: End-to-End Boot & Verification
1. Write **`mem_smoke_seq`** (writes 4 addresses, then reads them back) and **`mem_base_test extends uvm_test`**.
2. In `tb_top`, connect `DUT` and `simple_bus_if`, pass `vif` via `uvm_config_db`, call `run_test("mem_base_test")`, verify read-back data matches writes, and print `[LAB 10 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-10/lab10_uvm_foundations.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `simple_bus_if` with driver and monitor clocking blocks
- [ ] Implemented the 16-by-16-bit `simple_mem_dut`
- [ ] Built `mem_txn` with randomized fields and custom transaction methods
- [ ] Built the driver to pull transactions and drive `vif.driver_cb`
- [ ] Built the passive monitor to sample handshakes and publish cloned transactions
- [ ] Built the agent with active and passive construction modes
- [ ] Built the scoreboard and environment with active and spy agents
- [ ] Connected the sequencer, driver, monitor, and scoreboard in the appropriate phases
- [ ] Wrote `mem_smoke_seq` to write four addresses and read them back
- [ ] Wrote `mem_base_test` and configured `tb_top` through `uvm_config_db`
- [ ] Verified read-back data and printed `[LAB 10 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
