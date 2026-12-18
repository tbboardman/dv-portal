---
week: 19
phase: "CH5: AXI/PCIE/CDC"
title: "Homework: AXI4 Constraints, 4KB Boundaries & Protocol Deadlocks"
estimated_hours: 2
---

# Week 19 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Constrained-Random AXI4 Write Transaction (`axi_wr_txn`)
Write a SystemVerilog `uvm_sequence_item` class `axi_wr_txn` for a **64-bit data bus (`DATA_WIDTH = 64`)** with `rand bit [31:0] awaddr;`, `rand bit [7:0] awlen;`, `rand bit [2:0] awsize;`, `rand bit [1:0] awburst;`, and `rand bit [63:0] wdata[];` constrained so that:
1. `awburst` is never `2'b11` (`RESERVED`), and `wdata.size() == awlen + 1`.
2. `(1 << awsize) <= (DATA_WIDTH / 8)`.
3. If `awburst == 2'b10` (`WRAP`), `awlen` is strictly in `{1, 3, 7, 15}` and `awaddr` is aligned to `(1 << awsize)`.
4. **No burst ever crosses a 4KB (`0x1000`) address boundary.**

### Problem 2: Diagnosing an AXI Deadlock & Protocol Violation
1. An AXI master designer writes `assign awvalid = req_pending && awready;` to "save power by only asserting `awvalid` when the slave is ready." What happens when connected to an AXI slave whose `awready` waits for `awvalid` before asserting? Cite the exact AXI handshake rule violated.
2. During waveform debug of an AXI write burst (`awlen = 3`), you observe `bvalid` asserting 1 cycle after `awvalid && awready`, while only 2 beats of `wvalid && wready` have transferred so far (`wlast` hasn't asserted yet). Why is this a fatal AXI protocol violation?

### Problem 3: Out-of-Order `ARID` Scoreboard Tracking
Suppose an AXI master issues 4 read bursts with IDs `ARID = 1, 2, 1, 3` (in that order). List **two legal completion orders** for the read data bursts (`RID`) and **one illegal completion order**, explaining why.

## Checklist

- [ ] Problem 1: Defined randomized AXI write fields and matching data-array size
- [ ] Problem 1: Constrained transfer size to the 64-bit bus width
- [ ] Problem 1: Constrained WRAP length and address alignment
- [ ] Problem 1: Prevented bursts from crossing 4KB boundaries
- [ ] Problem 2: Explained the VALID/READY deadlock and violated handshake rule
- [ ] Problem 2: Explained the premature write-response violation
- [ ] Problem 3: Listed and justified two legal and one illegal burst completion orders
- [ ] Reviewed answers against the lecture and submitted for tutor review
