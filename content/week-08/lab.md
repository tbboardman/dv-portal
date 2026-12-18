---
week: 8
phase: "CH2: SVA + COVERAGE"
title: "Lab 08: Coverage-Driven Verification Closure on a Packet Router"
estimated_hours: 3
---

# Lab 08: Coverage-Driven Verification Closure on a Packet Router

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium — enable functional coverage reporting in run options) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM classes or AI code generation.

## Part A: Transaction & Functional Coverage Model (`cg_router_pkt`)
Create a packet class `router_pkt` with:
* `rand bit [1:0]  src_port;` (`0` to `3`)
* `rand bit [1:0]  dst_port;` (`0` to `3`)
* `rand bit [1:0]  qos;` (`0` = Low, `1` = Med, `2` = High, `3` = Reserved/Illegal)
* `rand int unsigned pkt_len;` (`64` to `1518` bytes)
* `rand bit        crc_err;`

Build a `covergroup cg_router_pkt` covering:
1. `cp_src` and `cp_dst` (all 4 ports `0..3`).
2. `cp_qos` with explicit bins for `LOW`, `MED`, `HIGH`, and an `illegal_bins` for `3`.
3. `cp_len` bucketed into `MIN_64 = {64}`, `SMALL = {[65:255]}`, `MID = {[256:1023]}`, `JUMBO = {[1024:1517]}`, `MAX_1518 = {1518}`.
4. `cp_crc_err` (`OK = 0`, `ERR = 1`).
5. **Cross Coverage (`cx_route_qos`):** Cross `cp_src`, `cp_dst`, and `cp_qos`, using `ignore_bins` to exclude loopback routes (`src_port == dst_port`) so only valid inter-port routes are measured.

## Part B: Coverage-Driven Stimulus Loop
In `module tb_top`:
1. Start with **purely uniform random** constraints (`qos != 3`, `src_port != dst_port`, `pkt_len inside {[64:1518]}`) and run 50 transactions. Print `cg.get_inst_coverage()`.
2. Notice that boundary lengths (`64` and `1518`) rarely hit under uniform `[64:1518]` randomization! Add a **coverage-directed feedback loop** (checking `cg.get_inst_coverage() < 100.0` with a max iteration guard) that biases `pkt_len` toward boundary sizes (`64`, `1518`) and sweeps unhit `(src, dst, qos)` tuples until `cg.get_inst_coverage() == 100.0`.
3. Print total packets needed to reach 100% coverage and output `[LAB 08 PASS]`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-08/lab08_func_cov.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `router_pkt` with all specified random fields
- [ ] Added source, destination, QoS, length, and CRC-error coverpoints
- [ ] Flagged reserved QoS as illegal
- [ ] Added route/QoS cross coverage and excluded loopback routes
- [ ] Ran 50 uniformly randomized legal transactions and printed instance coverage
- [ ] Added a coverage-directed loop with a maximum iteration guard
- [ ] Biased stimulus toward boundary lengths and swept unhit route/QoS tuples
- [ ] Reached 100% instance coverage and printed the total packet count
- [ ] Simulation prints `[LAB 08 PASS]`
- [ ] Pushed the lab file and submitted it for code review
