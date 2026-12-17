---
week: 2
phase: "CH1: SV DEEP DIVE"
title: "Interfaces, Modports & Clocking Blocks"
estimated_hours: 6
references:
  - label: "ChipVerify: SV Interface & Clocking Blocks"
    url: "https://chipverify.com"
  - label: "Verification Guide: SV Interface Tutorial"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog Clocking Blocks"
    url: "https://doulos.com"
---

# Week 2: Interfaces, Modports & Clocking Blocks

## 1. Why Interfaces & Clocking Blocks Exist
In Verilog, connecting a DUT to a testbench requires duplicating dozens of port wires and manually avoiding delta-cycle race conditions between `always_ff` blocks in the RTL and `initial` blocks in the testbench.
* **SystemVerilog `interface`:** Bundles signals, protocol assertions, helper tasks, and directional views (`modport`) into a single parameterized construct.
* **Clocking Block (`clocking cb @(posedge clk);`):** Explicitly decouples **when** the testbench samples and drives signals from the active clock edge, eliminating simulation race conditions across all EDA simulators (VCS, Xcelium, Questa).

---

## 2. SystemVerilog Simulation Event Regions (Interview Favorite)
Commercial interviewers regularly ask *"How does a clocking block prevent race conditions?"* Know the IEEE 1800 scheduling regions within a single time step:

1. **Preponed Region:** Values are sampled right before the clock edge (`#1step` default input skew). Assertions (SVA) and clocking block **inputs** sample here—guaranteeing you read the pre-clock-edge value before any RTL `always_ff` updates.
2. **Active Region:** Blocking assignments (`=`), continuous `assign` statements, and RHS evaluations of non-blocking assignments (`<=`) execute here.
3. **Inactive Region:** `#0` procedural delays execute here *(never use `#0` to fix races—it is a major code-review red flag)*.
4. **NBA (Non-Blocking Assignment) Region:** LHS updates of RTL `always_ff` (`q <= d`) occur here.
5. **Observed Region:** Concurrent assertions evaluate using Preponed sampled values.
6. **Re-Active / Re-NBA Regions:** `program` blocks and **clocking block output drives** (`cb.valid <= 1'b1`) execute here—safely *after* the RTL's active clock edge has already sampled the previous cycle's inputs.

---

## 3. Clocking Block Skews & Drive Syntax
```systemverilog
interface valid_ready_if #(parameter int DATA_W = 32) (input logic clk, input logic rst_n);
  logic              valid;
  logic              ready;
  logic [DATA_W-1:0] data;

  // Driver clocking block: samples 1step before posedge clk, drives 0ns (Re-NBA) after posedge clk
  clocking drv_cb @(posedge clk);
    default input #1step output #0;
    output valid, data;
    input  ready;
  endclocking

  // Monitor clocking block: all signals are inputs sampled in Preponed region
  clocking mon_cb @(posedge clk);
    default input #1step;
    input valid, ready, data;
  endclocking

  modport DRV (clocking drv_cb, input clk, rst_n);
  modport MON (clocking mon_cb, input clk, rst_n);
  modport DUT (input clk, rst_n, valid, data, output ready);
endinterface
```

### Critical Clocking Block Rules (Common Bugs)
* **Always use `<=` (Clocking Drive) on clocking block outputs:**
  * Writing `vif.drv_cb.valid <= 1'b1;` schedules a clocking drive in the Re-NBA region.
  * Writing a blocking assignment `vif.drv_cb.valid = 1'b1;` is a **compile error** in SystemVerilog.
* **Never mix raw interface drives and clocking block drives:**
  * Drive `vif.drv_cb.valid <= 1'b1;` everywhere in your driver (except asynchronous reset initialization). Driving `vif.valid = 1'b0;` directly while also using `drv_cb` creates multiple conflicting drivers.
* **Clocking Event Synchronization (`@(vif.drv_cb)`):**
  * Synchronize your driver/monitor loops to `@(vif.drv_cb);` rather than `@(posedge vif.clk);` so your procedural timing aligns directly with the clocking block's sampling/driving schedule.

---

## 4. `virtual interface` & Parameterized Interfaces
Because SystemVerilog classes are dynamic objects created at runtime while `interface` instances are static hardware blocks created at elaboration, classes cannot instantiate an `interface` directly—they must hold a **`virtual interface`** handle:
```systemverilog
class my_driver #(parameter int DATA_W = 32);
  virtual valid_ready_if #(DATA_W).DRV vif;

  function new(virtual valid_ready_if #(DATA_W).DRV vif);
    this.vif = vif;
  endfunction
endclass
```
* **Interview Trap:** If you parameterize an `interface` (e.g., `DATA_W = 64`), every `virtual interface` handle and `uvm_config_db#(virtual valid_ready_if#(64))` call **must match the exact parameter specialization**, or elaboration/runtime lookup will fail.
