---
week: 6
phase: "CH2: SVA + COVERAGE"
title: "Homework: Writing Protocol Assertions & Avoiding Vacuous Passes"
estimated_hours: 2
---

# Week 6 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `[=1]` vs. `[->1]` Repetition
Consider these two properties clocked on `@(posedge clk) disable iff (!rst_n)`:
* **Property A:** `$rose(req) |=> ack[=1] ##1 done;`
* **Property B:** `$rose(req) |=> ack[->1] ##1 done;`

Suppose `req` rises on cycle 0, `ack` pulses high for one cycle on cycle 2 (and is `0` on cycles 1, 3, 4), and `done` pulses high on cycle 4.
1. Does Property A pass or fail? Explain why.
2. Does Property B pass or fail? Explain why.

### Problem 2: Whiteboarding Bus Protocol Properties
Write complete concurrent SVA `property` and `assert property` blocks (including proper reset gating) for each specification below:
1. **No Spurious Acknowledge:** `ack` must never be high unless `req` was high on the **previous** clock cycle.
2. **Bounded Grant:** Whenever `req` rises (`$rose(req)`), `gnt` must be asserted within `1` to `4` clock cycles, and `req` must remain high continuously until `gnt` is asserted.
3. **FIFO Overflow Guard:** When `fifo_full` is high and `fifo_rd` is low, `fifo_wr` must not be asserted on that clock edge.

### Problem 3: `first_match()` Antecedent Trap
Examine the property below:
```systemverilog
property p_burst_end;
  @(posedge clk) disable iff (!rst_n)
  (start ##[1:4] beat) |-> (valid == 1'b1);
endproperty
```
Explain the exact bug that occurs if `start` pulses at cycle 0 and `beat` stays high across cycles 1, 2, 3, and 4 while `valid` drops low on cycle 3. How do you fix it?

## Checklist

- [ ] Problem 1: Traced Property A and explained its result
- [ ] Problem 1: Traced Property B and explained its result
- [ ] Problem 2: Wrote the no-spurious-acknowledge assertion
- [ ] Problem 2: Wrote the bounded-grant assertion with request persistence
- [ ] Problem 2: Wrote the FIFO overflow guard
- [ ] Problem 2: Included clocking and reset gating in all assertion blocks
- [ ] Problem 3: Explained the multiple antecedent matches and corrected the property
- [ ] Reviewed answers against the lecture and submitted for tutor review
