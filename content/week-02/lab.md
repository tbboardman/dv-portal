---
week: 2
phase: "CH1: SV DEEP DIVE"
title: "Lab 02: Race-Free Valid/Ready Skid Buffer Verification"
estimated_hours: 3
---

# Lab 02: Race-Free Valid/Ready Skid Buffer Verification

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM base classes or AI code generation.

## Part A: DUT — 2-Entry Valid/Ready Pipeline Register
Write a small synthesizable RTL module `vr_pipe_reg #(parameter int DATA_W = 32)` with:
* Inputs: `clk`, `rst_n`, `s_valid`, `s_data[DATA_W-1:0]`, `m_ready`
* Outputs: `s_ready`, `m_valid`, `m_data[DATA_W-1:0]`
* Behavior: Standard AXI-Stream style registered handshake (`s_ready = !m_valid || m_ready`). Transfers data cleanly without dropping or duplicating beats under backpressure.

## Part B: Parameterized Interface with Clocking Blocks & Modports
Create `vr_if #(parameter int DATA_W = 32) (input logic clk, input logic rst_n)` containing:
* `drv_cb` clocking block (`default input #1step output #0;`) for the source (master) driver.
* `sink_cb` clocking block (`default input #1step output #0;`) for driving randomized `m_ready` backpressure.
* `mon_cb` clocking block (`default input #1step;`) for passive monitoring of both input (`s_*`) and output (`m_*`) handshakes.
* Separate `modport` definitions for `SRC_DRV`, `SINK_DRV`, and `MON`.

## Part C: Class-Based Driver, Backpressure Generator & Self-Checking Monitor
Using `virtual vr_if #(32)` handles (no UVM):
1. **Source Driver Class:** Drives 100 transactions with random inter-packet idle gaps (`0` to `3` cycles), holding `s_valid` and `s_data` stable until `drv_cb.s_ready === 1'b1`.
2. **Sink Backpressure Class:** Randomly toggles `sink_cb.m_ready` every cycle (`70%` ready, `30%` stall) to stress backpressure.
3. **Monitor & Scoreboard Class:** Uses `mon_cb` to push accepted `s_data` words into an expected queue on `(s_valid && s_ready)` and compares against `m_data` on `(m_valid && m_ready)`.
4. Print `[LAB 02 PASS]` after all 100 beats are verified with zero mismatches and zero remaining queue items.

## Submission
Push your `.sv` file to `dv-interview-labs/week-02/lab02_vr_if.sv` and paste your code here for a Principal-level code review.

## Sign-off Checklist

- [ ] DUT implements the valid/ready handshake without dropped or duplicated beats
- [ ] Interface includes source, sink, and monitor clocking blocks and modports
- [ ] Source driver sends 100 transactions with randomized idle gaps
- [ ] Source holds valid and data stable until a handshake
- [ ] Sink applies randomized backpressure
- [ ] Monitor and scoreboard use sampled clocking-block signals
- [ ] All 100 beats verified with zero mismatches and an empty expected queue
- [ ] Simulation prints `[LAB 02 PASS]`
- [ ] Pushed the lab file and submitted it for code review
