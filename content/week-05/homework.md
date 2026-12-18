---
week: 5
phase: "CH1: SV DEEP DIVE"
title: "Homework: Thread Control, Timeouts & Mailbox Backpressure"
estimated_hours: 2
---

# Week 5 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Selective Thread Termination (Live-Coding Classic)
Write a SystemVerilog task `run_workers()` that:
1. Launches 4 parallel tasks (`worker_a()`, `worker_b()`, `worker_c()`, `worker_d()`).
2. As soon as **any one** of the 4 workers finishes, immediately terminates **only** `worker_b()` (if it is still running), while allowing the other remaining workers to run to completion.
3. Once all remaining workers have finished, prints `"ALL_DONE"`.

**Named-block disable versus process-instance termination:** Explain the difference between `disable thread_B;`, targeting a named `begin : thread_B` block, and capturing `process p_b = process::self();` inside worker B and calling `p_b.kill()` through that handle. A named-block disable can terminate all active invocations of that named block when the task is re-entrant; a process handle targets only that specific thread instance and its descendants, not sibling threads or other invocations. Use per-invocation process-handle storage and ensure the handle has been captured before attempting termination.

### Problem 2: `disable fork` Collateral Damage
Examine the code below inside a test sequence:
```systemverilog
initial begin
  fork
    background_clock_watchdog(); // Runs forever
  join_none

  fork
    drive_packet();
    #500ns;
  join_any
  disable fork;
  $display("Packet finished or timed out");
end
```
1. What happens to `background_clock_watchdog()` when `disable fork` executes, and why?
2. Show the two-line structural fix that protects `background_clock_watchdog()` from being killed.

### Problem 3: Bounded Mailbox Flow Control
Suppose a generator pushes transactions into `mailbox #(Txn) gen2drv = new(2);` using `gen2drv.put(tx)`, and a driver pulls them using `gen2drv.get(tx)` (where driving each transaction takes 10 clock cycles).
1. At t = 0, how many transactions can the generator `put()` before blocking?
2. What is the difference between `gen2drv.peek(tx)` and `gen2drv.get(tx)` when the driver needs to inspect `tx.addr` before deciding whether to consume the transaction?

## Checklist

- [ ] Problem 1: Wrote `run_workers()` with four parallel workers
- [ ] Problem 1: Terminated only worker B after the first worker finishes
- [ ] Problem 1: Waited for the remaining workers before printing `ALL_DONE`
- [ ] Problem 2: Explained the watchdog's fate and the scope of `disable fork`
- [ ] Problem 2: Added the structural fix that protects the watchdog
- [ ] Problem 3: Analyzed bounded-mailbox blocking behavior
- [ ] Problem 3: Explained inspection with `peek()` versus consumption with `get()`
- [ ] Reviewed answers against the lecture and submitted for tutor review
- [ ] Problem 1: Explained named-block disable versus per-instance process termination under re-entrancy
