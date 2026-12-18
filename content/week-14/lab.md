---
week: 14
phase: "CH4: ADV UVM + PY"
title: "Lab 14: Multi-Agent CSR Config + Datapath + Reset Virtual Sequence"
estimated_hours: 3
---

# Lab 14: Multi-Agent CSR Config + Datapath + Reset Virtual Sequence

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file. Do not use AI code generation.

## Part A: Two-Agent Environment + Virtual Sequencer
Build a UVM environment **`dma_subsys_env`** containing:
1. **`csr_agent`** (APB-style config agent: `addr`, `wdata`, `write`) with `csr_sequencer`, `csr_driver`, and `csr_monitor`.
2. **`stream_agent`** (AXI-Stream style datapath agent: `tdata[31:0]`, `tlast`) with `stream_sequencer`, `stream_driver`, and `stream_monitor`.
3. **`dma_virtual_sequencer`** holding handles `csr_sequencer csr_sqr;` and `stream_sequencer stream_sqr;`, connected inside `dma_subsys_env::connect_phase`.

## Part B: Coordinated Multi-Stage Virtual Sequence (`dma_full_flow_vseq`)
Write **`dma_full_flow_vseq`** using `` `uvm_declare_p_sequencer(dma_virtual_sequencer) `` that orchestrates 3 stages:
1. **Stage 1 (CSR Setup):** Starts `csr_init_seq` on `p_sequencer.csr_sqr` (passing `this` as parent sequence!) to write `ENABLE = 1` (`addr 0x00`) and `BURST_SIZE = 8` (`addr 0x04`).
2. **Stage 2 (Concurrent Datapath + Status Polling):** Uses `fork ... join` to simultaneously stream 8 data beats via `stream_burst_seq` on `p_sequencer.stream_sqr` while running `csr_poll_seq` on `p_sequencer.csr_sqr`.
3. **Stage 3 (Teardown):** Writes `ENABLE = 0` (`addr 0x00`) over `p_sequencer.csr_sqr`.

## Part C: Verification
1. Verify via timestamps in the simulation log that Stage 2 does **not** begin until Stage 1's final CSR write completes, and Stage 3 does **not** begin until both parallel threads in Stage 2 finish.
2. Print `[LAB 14 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-14/lab14_virtual_seq.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Built the CSR agent with sequencer, driver, and monitor
- [ ] Built the stream agent with sequencer, driver, and monitor
- [ ] Connected virtual-sequencer handles to the existing agent sequencers
- [ ] Created the virtual sequence with the typed sequencer macro
- [ ] Stage 1 writes ENABLE and BURST_SIZE using the parent-sequence relationship
- [ ] Stage 2 runs the eight-beat stream and CSR polling concurrently
- [ ] Stage 3 disables the block after both parallel sequences finish
- [ ] Verified stage ordering and concurrency using simulation timestamps
- [ ] Clean simulation prints `[LAB 14 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
