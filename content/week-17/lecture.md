---
week: 17
phase: "CH4: ADV UVM + PY"
title: "Integration Checkpoint: End-to-End Subsystem UVM Architecture"
estimated_hours: 6
references:
  - label: "ChipVerify: Complete UVM Testbench Architecture"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM End-to-End Environment"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Architecture Best Practices"
    url: "https://doulos.com"
---

# Week 17: Integration Checkpoint — End-to-End Subsystem UVM Architecture

## 1. Buffer & Consolidation Goal (Months 1–4 Synthesis)
You have now covered the complete core stack required for mid-level ASIC/SoC verification roles:
* **Channel 1 (`WK 01–05`):** SystemVerilog data structures, `interface`/`modport`/`clocking` blocks, OOP/polymorphism, constrained randomization, and IPC (`fork`/`join`, `mailbox`, `semaphore`).
* **Channel 2 (`WK 06–09`):** Concurrent SVA, property local variables, `bind`, `covergroup` bins/`cross` pruning, and coverage closure.
* **Channel 3 (`WK 10–13`):** UVM phasing, objections, factory overrides, `uvm_config_db`, sequencer–driver handshakes, and out-of-order scoreboards.
* **Channel 4 (`WK 14–16`):** Virtual sequencers, RAL (`uvm_reg_block`, `adapter`, `predictor`), callbacks, and report catchers.

Use **Week 17** to catch up on any unfinished labs from Weeks 1–16 and integrate all four layers into a cohesive subsystem testbench before moving into **Python Automation (`WK 18`)** and **Bus Protocols (`CH5: AXI/PCIe/CDC`)**.

---

## 2. Whiteboarding a Complete Subsystem UVM Testbench (Interview Walkthrough)
When an interviewer hands you a blank whiteboard and says *"Design a UVM testbench for a multi-channel DMA/Router block with an APB CSR interface, AXI-Stream data interfaces, and an interrupt pin"*, structure your explanation in **5 crisp layers**:

1. **Top-Level Harness (`tb_top`):**
   * Clock/reset generators, DUT instantiation, physical `interface`s (`apb_if`, `axis_if`), non-intrusive `bind` SVA protocol checkers, and `uvm_config_db::set()` passing `virtual interface`s into `uvm_test_top`.
2. **Active & Passive Agents (`uvm_agent`):**
   * `apb_agent` (`UVM_ACTIVE`): Drives CSR reads/writes and broadcasts observed APB transfers via `apb_mon.ap`.
   * `axis_in_agent` (`UVM_ACTIVE`) & `axis_out_agent` (`UVM_ACTIVE` or `UVM_PASSIVE` if DUT drives output directly): Sampled strictly through `clocking` blocks (`drv_cb` / `mon_cb`).
3. **Register Layer (`uvm_reg_block` + Explicit `uvm_reg_predictor`):**
   * `reg_model.default_map.set_sequencer(apb_ag.sqr, apb_adapter)` with `set_auto_predict(0)`.
   * `apb_predictor.bus_in` connected to `apb_ag.mon.ap` so every register read/write updates the RAL mirror regardless of initiator.
4. **Reference Model, Out-of-Order Scoreboard & Coverage Subscriber:**
   * Scoreboard subscribes to `apb_ag.mon.ap` (to track dynamic configuration changes like channel enable/masking!), `axis_in_ag.mon.ap` (predicts expected egress packets), and `axis_out_ag.mon.ap` (matches by `stream_id` / tag).
   * Separate `uvm_subscriber` components sample `covergroup`s on valid transactions (`iff (rst_n)`).
5. **Virtual Sequencer & Test Layer (`uvm_virtual_sequencer` + `uvm_test`):**
   * `v_sqr` holds handles to `apb_sqr`, `axis_in_sqr`, and `reg_model`.
   * Base test runs `uvm_reg_hw_reset_seq` -> CSR programming via RAL -> concurrent random datapath traffic -> drain time -> `check_phase` verification that all scoreboard queues are empty.

---

## 3. Common Integration Pitfalls to Audit in Your Code
* **Race Condition Between CSR Config & Datapath Stimulus:** Starting datapath traffic *before* the CSR write completes on the physical bus pins—always sequence RAL writes before launching datapath sub-sequences, or synchronize via `uvm_event`.
* **Scoreboard Stale Config:** Hardcoding DUT mode inside the scoreboard instead of letting the scoreboard observe CSR writes through `apb_mon.ap` (or querying `reg_model` mirrors safely).
* **Clocking Block Direction Mistakes:** Driving a `clocking` block `input` or reading a `clocking` block `output` inside a driver/monitor.
