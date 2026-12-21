---
week: 11
phase: "CH3: UVM CORE"
title: "Lab 11: Configuration Objects, Phase Tracing & Drain-Time Pipeline Synchronization"
estimated_hours: 3
---

# Lab 11: Configuration Objects, Phase Tracing & Drain-Time Pipeline Synchronization

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without templates or AI code generation.

## Part A: Agent Configuration Object (`pipe_agent_cfg`)
1. Create **`pipe_agent_cfg extends uvm_object`** containing:
   * `uvm_active_passive_enum is_active = UVM_ACTIVE;`
   * `int unsigned min_idle_cycles = 0;`
   * `int unsigned max_idle_cycles = 3;`
   * `bit enable_cov = 1;`
   * `virtual pipe_if vif;`
2. Pass `pipe_agent_cfg` from `pipe_test::build_phase` into `pipe_env` -> `pipe_agent` -> `pipe_driver` & `pipe_monitor` using `uvm_config_db#(pipe_agent_cfg)::set/get` (checking every `get()` return value with `` `uvm_fatal ``).

## Part B: Multi-Stage Pipelined DUT + Drain-Time Verification
1. Build a **4-cycle latency pipelined DUT** (`pipe_dut`: `in_valid`, `in_data[7:0]` -> 4 flip-flop stages -> `out_valid`, `out_data[7:0]`).
2. In `pipe_test::run_phase`:
   * Raise objection, start a 10-packet sequence, and drop objection immediately after `seq.start(...)` returns.
   * First run **without** `set_drain_time` to observe the 4 in-flight pipeline packets getting cut off before reaching `out_mon` (catching the drop in `scoreboard::check_phase()`!).
   * Then add `phase.phase_done.set_drain_time(this, 60ns);` so all 10 packets drain cleanly through the 4-stage pipeline, verify `match_count == 10` in `check_phase()`, and print `[LAB 11 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-11/lab11_phasing_configdb.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `pipe_agent_cfg` with activity mode, idle-cycle limits, coverage flag, and virtual interface
- [ ] Passed the configuration object through `uvm_config_db`
- [ ] Checked every `get()` return value with `` `uvm_fatal ``
- [ ] Implemented the four-cycle `pipe_dut`
- [ ] Built the complete pipe environment, agent, driver, monitor, sequencer, and scoreboard hierarchy
- [ ] Observed the missing in-flight packets without drain time
- [ ] Added a 60ns drain time and verified all ten packets reach the output
- [ ] Verified `match_count == 10` in `check_phase`
- [ ] Clean simulation prints `[LAB 11 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
