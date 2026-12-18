---
week: 15
phase: "CH4: ADV UVM + PY"
title: "Lab 15: Hand-Coded UVM RAL Model, Adapter & Explicit Predictor"
estimated_hours: 3
---

# Lab 15: Hand-Coded UVM RAL Model, Adapter & Explicit Predictor

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file (do not use `ralgen` or AI code generation—writing a small `uvm_reg_block` by hand once cements every RAL concept for interviews).

## Part A: Synthesizable 3-Register APB Slave DUT (`apb_reg_slave`)
Create a small RTL module `apb_reg_slave` with:
* `0x00` — **`CTRL_REG` (`RW`):** `enable` (`[0]`, reset `0`), `mode` (`[3:1]`, reset `3'b010`).
* `0x04` — **`STATUS_REG` (`W1C` / `RO`):** `ovf_err` (`[0]`, `"W1C"`, sets to `1` whenever `CTRL_REG.mode == 3'b111`), `rev_id` (`[7:4]`, `"RO"`, fixed `4'hA`).
* `0x08` — **`SCRATCH_REG` (`RW`):** 8-bit general-purpose read/write register (reset `8'h55`).

## Part B: UVM RAL Model + Adapter + Explicit Predictor
1. Hand-code **`ctrl_reg`**, **`status_reg`**, **`scratch_reg`**, and **`dut_reg_block extends uvm_reg_block`**:
   * Configure each `uvm_reg_field` (`configure(...)`), create `default_map = create_map("default_map", 0, 4, UVM_LITTLE_ENDIAN)`, add all 3 registers, attach HDL slices (`add_hdl_path_slice`), and call `lock_model()`.
2. Write **`apb_reg_adapter`** (`reg2bus` and `bus2reg`) and connect **`uvm_reg_predictor #(apb_txn)`** to `apb_agent.mon.ap` in `env::connect_phase` (with `set_auto_predict(0)`).

## Part C: Built-In Sequences + Frontdoor/Backdoor Verification
In your test's `run_phase`:
1. Run **`uvm_reg_hw_reset_seq`** and **`uvm_reg_bit_bash_seq`** against `reg_model`!
2. Write `mode = 3'b111` to `CTRL_REG` via `UVM_FRONTDOOR` (triggering `ovf_err == 1` in RTL), read `STATUS_REG` via `UVM_BACKDOOR` (`peek`) to confirm `ovf_err == 1`, then write `8'h01` via `UVM_FRONTDOOR` to clear the `"W1C"` bit and call `STATUS_REG.mirror(status, UVM_CHECK)`.
3. Print `[LAB 15 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-15/lab15_uvm_ral.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created the APB register slave with the specified addresses, fields, policies, and reset values
- [ ] Hand-coded all three register classes and the register block
- [ ] Configured fields, address map, HDL path slices, and model locking
- [ ] Implemented adapter conversion in both directions
- [ ] Connected the explicit predictor to the bus monitor and disabled auto-prediction
- [ ] Ran the hardware-reset and bit-bash sequences
- [ ] Triggered the overflow flag through a frontdoor control-register write
- [ ] Confirmed the flag through a backdoor peek and exercised W1C clearing with a mirror check
- [ ] Clean simulation prints `[LAB 15 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
