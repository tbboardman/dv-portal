---
week: 19
phase: "CH5: AXI/PCIE/CDC"
title: "AMBA AXI4 & AXI-Lite Protocol Verification"
estimated_hours: 6
references:
  - label: "ChipVerify: AMBA AXI4 & AXI-Lite Architecture"
    url: "https://chipverify.com"
  - label: "Verification Guide: AXI Protocol Handshakes & Bursts"
    url: "https://verificationguide.com"
  - label: "Doulos: AMBA AXI KnowHow"
    url: "https://doulos.com"
---

# Week 19: AMBA AXI4 & AXI-Lite Protocol Verification

## 1. The 5 Independent AXI Channels & Deadlock Rules
AXI4 decouples address, data, and response phases into **5 independent `VALID`/`READY` channels**:
* **Write Path:** `AW` (Write Address) -> `W` (Write Data, with `WLAST`) -> `B` (Write Response, `BRESP`).
* **Read Path:** `AR` (Read Address) -> `R` (Read Data + `RRESP`, with `RLAST`).
* **AXI4 vs. AXI4-Lite:** AXI4-Lite is single-beat only (`AxLEN == 0`, no bursts, no transaction IDs `AxID`, fixed data width 32/64-bit)—ideal for control/status registers (CSRs).

### Golden `VALID` / `READY` Handshake & Deadlock Rules (Interview Must-Know!)
1. **Stability Rule:** Once a source asserts `VALID`, it **must remain asserted** and all payload signals (`ADDR`, `DATA`, `ID`, `LEN`, `SIZE`, `BURST`) **must remain stable** until `VALID && READY` occurs on a rising `ACLK` edge.
2. **Deadlock Avoidance Rule:**
   * A source **must NOT wait for `READY` before asserting `VALID`** (combinational `READY -> VALID` loops cause deadlock!).
   * A destination **may** wait for `VALID` before asserting `READY` (or assert `READY` by default before `VALID`).
3. **Write Response Dependency (`BVALID`):**
   * `W` data can arrive **before, simultaneously with, or after** `AW` address!
   * However, the slave **must NOT assert `BVALID`** until **both** the `AW` handshake **and** the final `W` beat (`WVALID && WREADY && WLAST`) have completed.

---

## 2. Burst Types, Address Calculation & The 4KB Boundary Rule
* **Burst Length & Size:**
  * `Burst_Length = AxLEN + 1` (AXI4 supports `1..256` beats for `INCR`, `1..16` beats for `FIXED` and `WRAP`).
  * `Number_Bytes = 2 ** AxSIZE` (e.g., `AxSIZE = 3'b010` -> `4` bytes/beat; must not exceed bus data width).
* **Three Burst Modes (`AxBURST`):**
  * **`FIXED (2'b00)`:** Every beat accesses the exact same `AxADDR` (used for FIFOs).
  * **`INCR (2'b01)`:** Address increments by `Number_Bytes` on each beat (after aligning unaligned start addresses from beat 2 onward).
  * **`WRAP (2'b10)`:** Increments like `INCR`, but wraps around a cache-line boundary `Wrap_Boundary = int(Start_Address / (Number_Bytes * Burst_Length)) * (Number_Bytes * Burst_Length)`.
    * **WRAP Constraints:** `Start_Address` **must** be aligned to `Number_Bytes`, and `Burst_Length` **must** be `2, 4, 8, or 16` (`AxLEN` in `{1, 3, 7, 15}`).
* **The 4KB Boundary Rule:**
  * **No AXI burst is ever allowed to cross a 4KB (`0x1000`) address boundary!** (Because 4KB is the minimum OS/MMU page size—crossing it could cross into a different slave or unmapped page mid-burst.)
  * **Formula:** `(Start_Addr & 12'hFFF) + (Burst_Length * Number_Bytes) <= 4096`.

---

## 3. Transaction Ordering (`AxID`) & Out-of-Order Completion
* **Same `AWID` / `ARID`:** Transactions with the **same ID** must complete in the **exact order** they were issued.
* **Different `AWID` / `ARID`:** Transactions with **different IDs** may be reordered or interleaved by the slave/interconnect (note: AXI4 removed write data interleaving `WID`, so `W` bursts still follow `AW` order, while `B` responses and `R` bursts with different IDs can return out of order!).

---

## 4. Essential AXI Protocol SVA Properties (Bind Checkers)
```systemverilog
// 1. VALID stability under backpressure
property p_aw_stable;
  @(posedge aclk) disable iff (!aresetn)
  (awvalid && !awready) |=> (awvalid && $stable({awid, awaddr, awlen, awsize, awburst}));
endproperty

// 2. No burst crosses a 4KB boundary
property p_aw_no_4kb_cross;
  @(posedge aclk) disable iff (!aresetn)
  (awvalid && awready) |-> (((awaddr & 32'h0000_0FFF) + ((awlen + 1) << awsize)) <= 4096);
endproperty

// 3. WRAP burst legality (aligned address + length in {2, 4, 8, 16})
property p_aw_wrap_legal;
  @(posedge aclk) disable iff (!aresetn)
  (awvalid && awready && (awburst == 2'b10)) |->
    (((awaddr % (1 << awsize)) == 0) && (awlen inside {8'd1, 8'd3, 8'd7, 8'd15}));
endproperty
```
