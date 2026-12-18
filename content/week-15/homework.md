---
week: 15
phase: "CH4: ADV UVM + PY"
title: "Homework: RAL Adapters, Explicit Prediction & Access Policies"
estimated_hours: 2
---

# Week 15 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `W1C` (Write-1-to-Clear) & `RO` Mirror Behavior
Suppose an 8-bit status register `IRQ_STATUS` has:
* Bits `[3:0]`: Field `err_flags`, access policy `"W1C"`, current RTL & mirror value = `4'b1010`.
* Bits `[7:4]`: Field `hw_state`, access policy `"RO"`, current RTL & mirror value = `4'b0110`.

1. Software executes `IRQ_STATUS.write(status, 8'hFF, UVM_FRONTDOOR)`. Assuming the RTL obeys `"W1C"` and `"RO"` semantics, what are the **new RTL value** and **new RAL mirrored value** of `IRQ_STATUS`?
2. Next, you want to test an error-recovery handler without waiting for a real hardware fault, so you call `IRQ_STATUS.hw_state.poke(status, 4'hF)`. Does `poke()` succeed on a `"RO"` field, and what is the new mirrored value of `IRQ_STATUS`?

### Problem 2: Auto-Prediction vs. Explicit Prediction Failure Scenario
In a dual-master SoC testbench, both a `uvm_reg_block` sequence (running on `apb_sqr`) and an external RTL DMA controller can write to a shared `DMA_CTRL` register. The verification engineer enabled `reg_model.default_map.set_auto_predict(1);` and did **not** instantiate a `uvm_reg_predictor`.
1. Describe the exact bug that occurs when the RTL DMA controller clears the `BUSY` bit in `DMA_CTRL`, and the UVM test subsequently calls `DMA_CTRL.mirror(status, UVM_CHECK)`!
2. Show the exact `connect_phase` connections needed to switch to **explicit prediction**.

### Problem 3: `provides_responses` in `uvm_reg_adapter`
When implementing a custom `uvm_reg_adapter`, what happens if you set `provides_responses = 1;` inside `adapter::new()`, but your `uvm_driver` finishes read transactions by updating `req.rdata` and calling `seq_item_port.item_done()` (with **no** argument and **no** `put_response(rsp)` call)?

## Checklist

- [ ] Problem 1: Calculated RTL and mirrored values after the frontdoor write
- [ ] Problem 1: Analyzed backdoor poke behavior for the read-only field
- [ ] Problem 2: Explained the stale-mirror failure after an external-master write
- [ ] Problem 2: Specified the explicit-prediction configuration and connections
- [ ] Problem 3: Explained the mismatch between adapter response settings and driver behavior
- [ ] Reviewed answers against the lecture and submitted for tutor review
