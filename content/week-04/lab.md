---
week: 4
phase: "CH1: SV DEEP DIVE"
title: "Lab 04: Constrained-Random AXI4 Burst Packet Generator"
estimated_hours: 3
---

# Lab 04: Constrained-Random AXI4 Burst Packet Generator

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM classes or AI code generation.

## Part A: `axi_burst_item` Class & Protocol Constraints
Create a SystemVerilog class `axi_burst_item` modeling an AXI4 write burst:
* Random fields:
  * `rand bit [31:0] awaddr;`
  * `rand bit [7:0]  awlen;` (Number of beats minus 1; valid range `0` to `15`)
  * `rand bit [2:0]  awsize;` (Bytes per beat = `2 ** awsize`; restrict to `0, 1, 2` i.e., 1, 2, or 4 bytes)
  * `rand bit [1:0]  awburst;` (`2'b00` FIXED, `2'b01` INCR, `2'b10` WRAP)
  * `rand bit [31:0] wdata[];`
  * `rand bit [3:0]  wstrb[];`
* Protocol Constraints:
  1. **Aligned Transfers:** `awaddr` must be aligned to `1 << awsize` bytes.
  2. **4KB Boundary Rule (AXI Spec):** An `INCR` burst must never cross a 4KB (`4096`-byte) address boundary: `(awaddr % 4096) + ((awlen + 1) * (1 << awsize)) <= 4096`.
  3. **WRAP Burst Rules:** If `awburst == 2'b10` (WRAP), `(awlen + 1)` must be `2, 4, 8, or 16`.
  4. **Array Sizing & Strobes:** `wdata.size()` and `wstrb.size()` must equal `awlen + 1`. Each `wstrb[i]` must be non-zero and valid for `awsize` (e.g., if `awsize == 0`, only 1 strobe bit set; if `awsize == 1`, lower 2 or upper 2 bits).
  5. **Distribution:** Weight `awburst` so `INCR` is ~60%, `WRAP` is ~25%, and `FIXED` is ~15%.

## Part B: Post-Randomize & Directed Override Verification
In `module tb_top`:
1. Generate 200 random `axi_burst_item` transactions and check every single one against an independent procedural checker function `verify_axi_rules(axi_burst_item item)`.
2. Run 20 targeted inline-constrained transactions forcing `awburst == 2'b10` (WRAP) and `awsize == 2` (4-byte beats), printing the generated addresses and lengths.
3. Verify zero solver failures (`randomize() == 0`) and print `[LAB 04 PASS]`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-04/lab04_axi_constraints.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `axi_burst_item` with all specified random fields and ranges
- [ ] Constrained transfer alignment and the INCR 4KB boundary rule
- [ ] Constrained WRAP burst lengths
- [ ] Matched array sizes to burst length and constrained valid strobes
- [ ] Added the requested burst-type distribution
- [ ] Independently checked all 200 random transactions with `verify_axi_rules()`
- [ ] Generated and printed 20 directed WRAP transactions with 4-byte beats
- [ ] Confirmed zero solver failures and simulation prints `[LAB 04 PASS]`
- [ ] Pushed the lab file and submitted it for code review
