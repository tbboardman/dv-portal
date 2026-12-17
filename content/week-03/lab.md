---
week: 3
phase: "CH1: SV DEEP DIVE"
title: "Lab 03: Polymorphic Transaction Hierarchy & Deep Clone Engine"
estimated_hours: 3
---

# Lab 03: Polymorphic Transaction Hierarchy & Deep Clone Engine

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM macros (`uvm_object_utils`, etc.) or AI code generation.

## Part A: Abstract Base Transaction & Nested Sub-Object
1. Create a helper class `txn_timestamp` containing `time start_t`, `time end_t`, and a `function txn_timestamp copy()` method.
2. Create a `virtual class bus_txn`:
   * Properties: `rand bit [31:0] addr`, `rand bit is_write`, `txn_timestamp ts`, and a `static int next_id = 0` + `int txn_id` assigned automatically in `new()`.
   * Declare `pure virtual function bit [31:0] checksum();`
   * Declare `pure virtual function bus_txn clone();`
   * Declare `virtual function bit compare(bus_txn rhs);` returning `1` if `addr`, `is_write`, and `checksum()` match.

## Part B: Two Concrete Protocol Subclasses
1. **`axi_txn extends bus_txn`:** Adds `rand bit [31:0] wdata[]` and `rand bit [3:0] burst_len`. Implements `checksum()` (XOR of `addr` and all `wdata` words) and deep `clone()` (cloning `wdata[]` and `ts`).
2. **`apb_txn extends bus_txn`:** Adds `rand bit [31:0] pwdata` and `rand bit pslverr`. Implements `checksum()` (`addr ^ pwdata ^ {31'h0, pslverr}`) and deep `clone()`.

## Part C: Polymorphic Queue & Deep-Copy Verification
In `module tb_top`:
1. Generate 20 random transactions mixing `axi_txn` and `apb_txn`, pushing all of them into a single polymorphic queue `bus_txn tx_q[$];`.
2. Pop each transaction, clone it into `bus_txn cloned_tx = orig_tx.clone();`, mutate `orig_tx.addr` and `orig_tx.ts.start_t`, and assert (`assert`) that `cloned_tx` was **not** affected by the mutation.
3. Downcast `cloned_tx` using `$cast` to print protocol-specific fields (`burst_len` for AXI, `pslverr` for APB) and print `[LAB 03 PASS]`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-03/lab03_oop_poly.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Timestamp helper includes a working `copy()` method
- [ ] Abstract base transaction implements IDs and comparison behavior
- [ ] AXI and APB subclasses implement their protocol-specific checksums
- [ ] Both subclasses implement deep cloning of nested timestamps
- [ ] AXI cloning preserves an independent copy of the data array
- [ ] Generated 20 mixed transactions in a polymorphic queue
- [ ] Assertions confirm clones are unaffected by original-object mutations
- [ ] Downcasts print protocol-specific fields successfully
- [ ] Simulation prints `[LAB 03 PASS]`
- [ ] Pushed the lab file and submitted it for code review
