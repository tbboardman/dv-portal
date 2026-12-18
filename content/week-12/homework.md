---
week: 12
phase: "CH3: UVM CORE"
title: "Homework: Handshake Timing, Pipelined Responses & Grab/Lock"
estimated_hours: 2
---

# Week 12 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Diagnosing Response Queue Overflow
A verification engineer writes a pipelined AXI read driver that calls `seq_item_port.put_response(rsp);` on every completed read burst, and runs a stress sequence that fires 50 back-to-back read transactions without calling `get_response(rsp)`.
1. On which transaction number (1 through 50) does UVM report an error, and what is the exact cause?
2. Give **two clean fixes** (one on the sequence side, one on the sequencer/driver side) depending on whether the sequence needs the read data back.

### Problem 2: `lock()` vs. `grab()` for Interrupt Handling
Three sequences (`seq_a`, `seq_b`, `seq_c`) are actively streaming traffic onto a single `apb_sequencer` (`UVM_SEQ_ARB_FIFO`), and an external interrupt `irq` asserts requiring an immediate status-register read-and-clear sequence (`isr_seq`) before any further normal traffic executes.
1. Should `isr_seq` call `lock()` or `grab()`? Explain the exact difference in how the sequencer schedules `isr_seq` relative to already-queued items from `seq_b` and `seq_c`.
2. What happens to the entire testbench if `isr_seq` returns or gets killed (`seq.kill()`) without calling `ungrab()`?

### Problem 3: Pipelined Address/Data Driver Skeleton
Write the `run_phase` task of a 2-stage pipelined driver (`addr_phase` + `data_phase` running concurrently) using `seq_item_port.get(req)` and a mailbox/semaphore so that `addr_phase` can accept a second transaction from the sequencer while the first transaction is still completing its `data_phase`.

## Checklist

- [ ] Problem 1: Identified when response queue overflow occurs and explained its cause
- [ ] Problem 1: Proposed sequence-side and sequencer/driver-side response handling fixes
- [ ] Problem 2: Compared lock and grab scheduling against already-queued requests
- [ ] Problem 2: Analyzed grab cleanup when a sequence returns or is killed
- [ ] Problem 3: Wrote concurrent address and data phases with mailbox/semaphore coordination
- [ ] Problem 3: Allowed a second request while the first data phase remains in flight
- [ ] Reviewed answers against the lecture and submitted for tutor review
