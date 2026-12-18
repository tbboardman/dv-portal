---
week: 17
phase: "CH4: ADV UVM + PY"
title: "Lab 17: Capstone Mini-SoC Subsystem UVM Testbench"
estimated_hours: 4
---

# Lab 17: Capstone Mini-SoC Subsystem UVM Testbench

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without AI code generation. This is your Month-4 milestone integration lab.

## Part A: Synthesizable DUT (`pkt_filter_dut`) + Bound SVA Checker
1. Implement a compact synthesizable RTL module **`pkt_filter_dut`** with:
   * Simple CSR write/read interface (`csr_wr`, `csr_rd`, `csr_addr[3:0]`, `csr_wdata[7:0]`, `csr_rdata[7:0]`):
     * `0x0`: `enable` (`[0]`, reset `0`)
     * `0x4`: `ch_mask` (`[3:0]`, reset `4'h0` — bit `i == 1` drops channel `i`)
     * `0x8`: `drop_cnt` (`[7:0]`, `"RO"` count of dropped packets)
   * Streaming datapath (`in_valid`, `in_ready`, `in_ch[1:0]`, `in_data[15:0]` -> 1-cycle registered output `out_valid`, `out_ready`, `out_ch[1:0]`, `out_data[15:0]`). When `enable == 0` or `ch_mask[in_ch] == 1`, accepted input packets are dropped and `drop_cnt` increments.
2. Attach a standalone **`pkt_filter_sva`** checker module via **`bind`** verifying `in_valid && !in_ready |=> $stable({in_ch, in_data})` and `out_valid && !out_ready |=> $stable({out_ch, out_data})`.

## Part B: Full UVM Environment (`ral` + `v_sqr` + `ooo_sb` + `cov`)
Assemble the complete UVM testbench:
1. **`csr_agent`** + **`dut_reg_block`** + **`csr_adapter`** + **`uvm_reg_predictor`**.
2. **`in_agent`** (`UVM_ACTIVE`) and **`out_agent`** (`UVM_PASSIVE` or `UVM_ACTIVE` with backpressure `out_ready` randomization).
3. **`filter_scoreboard`:** Subscribes to `csr_mon.ap`, `in_mon.ap`, and `out_mon.ap`; predicts which packets should pass vs. drop, compares passed packets per channel, and checks in `check_phase()` that all expected queues are empty.
4. **`filter_vseq`:** Runs `uvm_reg_hw_reset_seq`, enables the DUT and masks Channel 2 (`ch_mask = 4'b0100`) via RAL, streams 40 randomized packets across channels `0..3`, reads `drop_cnt` via RAL `UVM_FRONTDOOR` and compares against the scoreboard's predicted drop count, and prints `[LAB 17 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-17/lab17_capstone_subsys.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Implemented the CSR interface, register reset values, and read-only drop counter
- [ ] Implemented the registered streaming datapath with channel filtering and drop accounting
- [ ] Bound a standalone checker for ingress and egress data stability under stalls
- [ ] Integrated the CSR agent, register block, adapter, and explicit predictor
- [ ] Built ingress and egress agents with the required activity modes
- [ ] Connected CSR, ingress, and egress monitor traffic to the scoreboard
- [ ] Scoreboard predicts filtering behavior, compares passed packets, and checks pending queues
- [ ] Ran register-reset verification and configured enable plus the Channel 2 mask via RAL
- [ ] Streamed 40 randomized packets across all four channels
- [ ] Compared the frontdoor drop-counter read against the scoreboard prediction
- [ ] Clean simulation prints `[LAB 17 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
