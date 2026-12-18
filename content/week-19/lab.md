---
week: 19
phase: "CH5: AXI/PCIE/CDC"
title: "Lab 19: AXI4-Lite Slave Memory + Bound SVA Protocol Checker + UVM Test"
estimated_hours: 3
---

# Lab 19: AXI4-Lite Slave Memory + Bound SVA Protocol Checker + UVM Test

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without AI code generation.

## Part A: Synthesizable AXI4-Lite Slave (`axi_lite_mem`) + Bound SVA Checker
1. Implement an **AXI4-Lite slave module** (`16 x 32-bit` word memory) supporting:
   * Simultaneous or decoupled `AW` and `W` channel arrivals (ensuring `BVALID` never asserts until **both** `AW` and `W` handshakes have completed!).
   * Randomized/configurable `AWREADY`, `WREADY`, and `ARREADY` backpressure stall cycles.
   * `SLVERR` (`2'b10`) response when accessing out-of-bounds addresses (`addr >= 16'h0040`), and `OKAY` (`2'b00`) otherwise.
2. Write an **`axi_lite_sva`** checker module and attach it via **`bind`** in `tb_top`, verifying:
   * `AWVALID`, `WVALID`, `BVALID`, `ARVALID`, `RVALID` stability when stalled (`VALID && !READY`).
   * `BVALID` never asserts before both `AW` and `W` handshakes complete.
   * No `X`/`Z` values on `VALID` signals when `aresetn == 1`.

## Part B: UVM AXI4-Lite Agent, Scoreboard & Functional Coverage
1. Build **`axi_lite_agent`** (`driver`, `monitor`, `sequencer`) using `clocking` blocks (`drv_cb`, `mon_cb`).
2. Build **`axi_lite_scoreboard`** that maintains a shadow memory model, checks read data against prior writes, verifies `SLVERR` on out-of-bounds accesses, and checks `check_phase()` for leftover transactions.
3. Include a `covergroup` covering `READ` vs. `WRITE`, `OKAY` vs. `SLVERR`, back-to-back vs. stalled handshakes, and boundary addresses (`0x00`, `0x3C`, `0x40`), and print `[LAB 19 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-19/lab19_axi4_lite.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Implemented the 16-word AXI4-Lite memory slave
- [ ] Supported simultaneous and decoupled write-address/write-data arrivals
- [ ] Added configurable backpressure and exercised stalls
- [ ] Returned OKAY for valid addresses and SLVERR for out-of-bounds accesses
- [ ] Bound a standalone checker for stalled VALID stability on all five channels
- [ ] Checked write-response dependencies and unknown VALID signals outside reset
- [ ] Built the UVM agent using driver and monitor clocking blocks
- [ ] Scoreboard checks shadow-memory reads, error responses, and pending transactions
- [ ] Covered operation types, response types, handshake timing, and boundary addresses
- [ ] Clean simulation prints `[LAB 19 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
