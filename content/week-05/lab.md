---
week: 5
phase: "CH1: SV DEEP DIVE"
title: "Lab 05: Multi-Master Shared Bus Arbiter & Timeout Watchdog"
estimated_hours: 3
---

# Lab 05: Multi-Master Shared Bus Arbiter & Timeout Watchdog

**Target Platform:** EDA Playground (Aldec Riviera-PRO, Synopsys VCS, or Cadence Xcelium) or local simulator.\
**Rule:** Build from an empty file. Do not use UVM classes or AI code generation.

## Part A: Shared Bus Resource & Semaphore Arbitration
Model a shared single-port memory bus accessed concurrently by **4 independent master threads**:
1. Create a `semaphore bus_sem = new(1);` protecting access to a shared `bit [31:0] shared_mem[bit [15:0]];` and a busy flag `bit bus_in_use = 0;`.
2. Write a `task automatic master_access(int master_id, bit [15:0] addr, bit [31:0] wdata, int latency_cycles, output bit timed_out);`:
   * Acquires `bus_sem.get(1);` (and verifies `bus_in_use == 0`—flagging a protocol collision error if `bus_in_use` is already `1`).
   * Sets `bus_in_use = 1;`, runs a **guarded timeout race** (`fork ... join_any` + isolated `disable fork`) between `#(latency_cycles * 10ns)` and a hard watchdog timeout of `#100ns`.
   * If the access completes before timeout, writes `wdata` into `shared_mem[addr]`; if it times out, sets `timed_out = 1`.
   * **Crucial:** Always clears `bus_in_use = 0;` and releases `bus_sem.put(1);` before returning—even when a timeout occurs!

## Part B: Producer-Consumer Mailbox & Concurrent Master Launch
In `module tb_top`:
1. Create a bounded `mailbox #(int) cmd_mbx = new(4);` and spawn a producer thread that pushes 12 transaction latencies (including two deliberately slow `15`-cycle transactions that must trigger the `100ns` timeout).
2. Spawn 4 concurrent master worker threads (`for (int m = 0; m < 4; m++)` using proper `automatic` loop capture!) that pull commands from `cmd_mbx`, call `master_access(...)`, and track completed vs. timed-out counts.
3. Use `wait fork` to wait for all 4 master workers to drain the mailbox, assert zero bus collisions occurred, verify non-timed-out writes in `shared_mem`, and print `[LAB 05 PASS]`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-05/lab05_ipc_arbiter.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created the shared memory, busy flag, and single-key bus semaphore
- [ ] Implemented `master_access()` with collision checks
- [ ] Isolated the access-versus-watchdog timeout race
- [ ] Cleared the busy flag and released the semaphore on both completion and timeout
- [ ] Producer submits all 12 commands through the bounded mailbox
- [ ] Launched four workers with per-iteration automatic loop capture
- [ ] All workers terminate after processing their commands
- [ ] Verified completed and timed-out counts, including both deliberately slow transactions
- [ ] Confirmed zero collisions and verified all non-timed-out writes
- [ ] Simulation prints `[LAB 05 PASS]`
- [ ] Pushed the lab file and submitted it for code review
