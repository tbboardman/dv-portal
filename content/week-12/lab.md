---
week: 12
phase: "CH3: UVM CORE"
title: "Lab 12: Pipelined Driver-Sequencer Handshake & ISR `grab()` Arbitration"
estimated_hours: 3
---

# Lab 12: Pipelined Driver-Sequencer Handshake & ISR `grab()` Arbitration

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file. Do not use `` `uvm_do `` macros or AI code generation.

## Part A: Pipelined Request/Response Handshake (`get` + `put_response`)
1. Create **`bus_txn extends uvm_sequence_item`** with `rand bit [15:0] addr;`, `rand bit is_read;`, `rand bit [31:0] wdata;`, and non-random response field `bit [31:0] rdata;`.
2. Create **`pipelined_driver extends uvm_driver #(bus_txn)`**:
   * Implement a 2-stage pipeline inside `run_phase`:
     * **Stage 1 (Issue):** Calls `seq_item_port.get(req);` (which immediately unblocks `finish_item(req)`!), logs `[ISSUE]`, and pushes `req` into an internal 4-deep `in_flight_mbx`.
     * **Stage 2 (Complete):** Pulls from `in_flight_mbx`, waits `#20ns` (simulating 2-cycle memory read latency), clones/creates `rsp`, sets `rsp.rdata = {16'hCAFE, req.addr}`, calls `rsp.set_id_info(req);`, and returns it via `seq_item_port.put_response(rsp);`.
3. Create **`pipelined_rd_seq extends uvm_sequence #(bus_txn)`**:
   * Issues 10 pipelined read transactions back-to-back using `start_item(req)` / `finish_item(req)`, then collects all 10 responses via `get_response(rsp)` and asserts that `rsp.rdata == {16'hCAFE, expected_addr}` for every ID!

## Part B: Concurrent Traffic + High-Priority `grab()` Sequence
1. Create **`bg_traffic_seq`** (sends 8 normal write transactions) and **`urgent_isr_seq`** (calls `grab(m_sequencer)`, sends 2 high-priority status-clear writes to `16'hFF00`, and calls `ungrab(m_sequencer)`).
2. In your test's `run_phase`, fork `bg_traffic_seq` and `bg_traffic_seq_2` in parallel, wait `#15ns`, and launch `urgent_isr_seq`—verifying in the log that `urgent_isr_seq` preempts the queued background items cleanly and never deadlocks the sequencer.
3. Print `[LAB 12 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-12/lab12_seq_handshake.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `bus_txn` with request fields and non-random response data
- [ ] Implemented concurrent issue and completion stages with a four-deep mailbox
- [ ] Issue stage uses `get()` and logs each issued request
- [ ] Completion stage returns the expected data and preserves sequence/transaction IDs
- [ ] Read sequence issues ten transactions and validates all ten responses by ID
- [ ] Created two background traffic sequences and the urgent ISR sequence
- [ ] ISR sequence grabs the sequencer, sends both status-clear writes, and releases the grab
- [ ] Logs demonstrate ISR arbitration against queued traffic without deadlock
- [ ] Clean simulation prints `[LAB 12 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
