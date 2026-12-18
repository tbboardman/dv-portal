---
week: 10
phase: "CH3: UVM CORE"
title: "Lab 10: Minimal UVM Testbench Skeleton & Phase/Objection Tracer"
estimated_hours: 3
---

# Lab 10: Minimal UVM Testbench Skeleton & Phase/Objection Tracer

**Target Platform:** EDA Playground (select **UVM 1.2** under Tools & Simulators with Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Write every class from scratch without copying templates or using AI code generation.

## Part A: Complete Component Hierarchy (`test` -> `env` -> `agent` -> `drv`/`mon`/`sqr`)
Build a minimal compilable UVM hierarchy from scratch:
1. **`simple_txn extends uvm_sequence_item`:** Contains `rand bit [7:0] data;` and `rand int delay_cycles;` (`inside {[1:5]}`). Implement `do_print` or `convert2string()` cleanly.
2. **`simple_driver extends uvm_driver #(simple_txn)`** and **`simple_monitor extends uvm_monitor`**:
   * Log phase entry messages using `` `uvm_info(get_type_name(), "...", UVM_MEDIUM) `` inside `build_phase`, `connect_phase`, `run_phase`, `check_phase`, and `report_phase` so you can observe the exact execution order in your log.
3. **`simple_agent extends uvm_agent`:** Instantiates `simple_monitor` unconditionally, and instantiates `simple_driver` + `uvm_sequencer #(simple_txn)` **only** when `is_active == UVM_ACTIVE` (check `get_is_active()`). Connects `drv.seq_item_port.connect(sqr.seq_item_export)` in `connect_phase`.
4. **`simple_env extends uvm_env`:** Instantiates two agents: `master_ag` (`UVM_ACTIVE`) and `passive_ag` (`UVM_PASSIVE`, configured via `uvm_config_db#(uvm_active_passive_enum)::set(this, "passive_ag", "is_active", UVM_PASSIVE)`).

## Part B: Sequence Execution, Drain Time & `+UVM_OBJECTION_TRACE`
1. Create **`simple_seq extends uvm_sequence #(simple_txn)`** that sends 5 randomized transactions via `start_item(req)` / `finish_item(req)`.
2. Create **`base_test extends uvm_test`** that builds `simple_env`, raises an objection in `run_phase`, starts `simple_seq` on `env.master_ag.sqr`, sets a `100ns` drain time via `phase.phase_done.set_drain_time(this, 100ns)`, and drops the objection.
3. Run the simulation with `+UVM_OBJECTION_TRACE`, verify the top-down/bottom-up phase log order and drain time behavior, and print `[LAB 10 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-10/lab10_uvm_skeleton.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `simple_txn` with randomized data and constrained delay cycles
- [ ] Implemented transaction printing or string conversion
- [ ] Added driver and monitor phase-entry logging
- [ ] Built an agent that always creates a monitor and conditionally creates driver/sequencer
- [ ] Connected the active agent's driver and sequencer
- [ ] Built the environment with active master and configured passive agents
- [ ] Sent five randomized transactions through `simple_seq`
- [ ] Raised and dropped the test-level objection with a 100ns drain time
- [ ] Ran with `UVM_OBJECTION_TRACE` and verified phase traversal and drain timing
- [ ] Clean simulation prints `[LAB 10 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
