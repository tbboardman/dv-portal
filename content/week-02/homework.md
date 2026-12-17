---
week: 2
phase: "CH1: SV DEEP DIVE"
title: "Homework: Clocking Skews, Race Conditions & Virtual Interfaces"
estimated_hours: 2
---

# Week 2 Homework (No AI Code Generation)

Write your answers clearly in a blank text or `.sv` file and paste them into our tutor session for review.

### Problem 1: Diagnosing a Classic RTL/TB Race Condition
Examine the testbench code below driving a synchronous active-high `req` signal into an RTL module that samples `req` on `@(posedge clk)`:
```systemverilog
initial begin
  req = 0;
  @(posedge clk);
  req = 1;
  @(posedge clk);
  req = 0;
end
```
1. Explain why this code creates a non-deterministic simulation race condition with the RTL's `always_ff @(posedge clk)` block.
2. Rewrite this stimulus cleanly using a clocking block `drv_cb` so `req` is guaranteed to be seen as `1` for **exactly one clock cycle** by the DUT.

### Problem 2: `program` Block vs. `clocking` Block
In legacy testbenches, engineers often relied on `program automatic test(...)` to avoid races, whereas modern UVM methodologies (like Verification Academy / Doulos guidelines) discourage `program` blocks and rely on `module` + `clocking` blocks instead.
1. Which simulation region does a `program` block execute in?
2. Give **two practical reasons** why modern UVM testbenches use `module tb_top` + clocking blocks instead of `program` blocks.

### Problem 3: Monitor Sampling Bug
A junior engineer writes the following monitor loop using `mon_cb` (which has `default input #1step;`):
```systemverilog
forever begin
  @(posedge vif.clk);
  if (vif.valid && vif.ready) begin
    captured_data = vif.data;
  end
end
```
Spot the subtle bug in how the signals are accessed inside the `forever` loop and fix it.

## Checklist

- [ ] Problem 1: Explained the RTL/testbench race condition
- [ ] Problem 1: Rewrote the stimulus using `drv_cb` for a one-cycle request
- [ ] Problem 2: Identified the `program` execution region
- [ ] Problem 2: Gave two practical reasons for using modules and clocking blocks
- [ ] Problem 3: Identified and fixed the monitor sampling bug
- [ ] Reviewed answers against the lecture and submitted for tutor review
