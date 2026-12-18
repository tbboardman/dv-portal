---
week: 11
phase: "CH3: UVM CORE"
title: "Lab 11: Config-Object Architecture & Factory Error-Injection Test"
estimated_hours: 3
---

# Lab 11: Config-Object Architecture & Factory Error-Injection Test

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file. Do not use AI code generation.

## Part A: Configuration Object & Dual-Agent Environment
1. Create **`chan_cfg extends uvm_object`** containing:
   * `virtual chan_if vif;`
   * `uvm_active_passive_enum is_active = UVM_ACTIVE;`
   * `int unsigned max_stall_cycles = 3;`
   * `bit enable_cov = 1;`
2. Create **`chan_pkt extends uvm_sequence_item`** (`rand bit [15:0] payload;`, `rand bit parity_err;` with `soft parity_err == 0;`).
3. Create **`chan_driver`**, **`chan_monitor`**, **`chan_agent`**, and **`dual_chan_env`** (containing `ch0_ag` and `ch1_ag`):
   * `dual_chan_env` fetches `ch0_cfg` and `ch1_cfg` from `uvm_config_db#(chan_cfg)::get(...)` and passes each config down to its respective agent.
   * `chan_driver` prints its config `max_stall_cycles` and every transaction's `payload` and `parity_err` flag.

## Part B: Base Test vs. Factory-Overridden Error-Injection Test
1. Create **`err_chan_pkt extends chan_pkt`** that overrides the soft constraint so `parity_err == 1` (`100%` error injection) and forces `payload[15:12] == 4'hE`.
2. Create **`base_test extends uvm_test`** that configures `ch0_cfg` (`max_stall_cycles = 2`) and `ch1_cfg` (`max_stall_cycles = 8`), sets them via `uvm_config_db`, and runs 4 packets on each channel.
3. Create **`ch1_err_test extends base_test`** that uses a **factory instance override** (`set_inst_override_by_type`) so **only `ch1_ag`** generates `err_chan_pkt` transactions while `ch0_ag` continues generating normal `chan_pkt` transactions!
4. Run with `+UVM_TESTNAME=ch1_err_test` and `+UVM_CONFIG_DB_TRACE`, call `factory.print()` in `end_of_elaboration_phase`, and print `[LAB 11 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-11/lab11_factory_cfg.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `chan_cfg` with interface, activity mode, stall limit, and coverage settings
- [ ] Created `chan_pkt` with the default soft parity constraint
- [ ] Built driver, monitor, agent, and dual-channel environment classes
- [ ] Retrieved both configuration objects and passed each to the correct agent
- [ ] Driver logs show the correct channel-specific stall limits and transaction fields
- [ ] Created `err_chan_pkt` with forced parity error and payload prefix
- [ ] Base test runs four packets per channel with distinct configurations
- [ ] Instance override affects only channel 1 transactions
- [ ] Ran with test-selection and config-tracing plusargs and inspected the factory printout
- [ ] Clean simulation prints `[LAB 11 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
