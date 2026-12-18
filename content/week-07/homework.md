---
week: 7
phase: "CH2: SVA + COVERAGE"
title: "Homework: Pipeline Local Variables, Bind & Sequence Operators"
estimated_hours: 2
---

# Week 7 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Tracking Overlapping Transactions with Local Variables
A hardware encryption block accepts `(in_valid, in_id[3:0], in_data[31:0])` on cycle N and outputs `(out_valid, out_id[3:0], out_data[31:0])` **4 clock cycles later**, where `out_data` must equal `in_data ^ 32'hA5A5_5A5A` and `out_id` must match `in_id`. Multiple transactions can be in flight back-to-back on consecutive cycles.
1. Write a single concurrent SVA `property` using **local variables** to verify both `out_id` and `out_data` 4 cycles after `in_valid`.
2. Why would storing `in_data` in a `module`-level `logic [31:0] saved_data` variable inside an `always_ff` block fail for back-to-back transactions?

### Problem 2: `within` vs. `intersect` vs. `throughout`
A SPI-like serial frame begins when `cs_n` falls (`$fell(cs_n)`) and ends when `cs_n` rises (`$rose(cs_n)`).
1. Write a sequence expression using `throughout` requiring `busy == 1` during the entire active-low `cs_n` frame (`!cs_n[*1:$]`).
2. Suppose exactly 8 `sclk_rise` pulses must occur between `$fell(cs_n)` and `$rose(cs_n)`. Explain why `sclk_rise[=8] within (!cs_n[*1:$])` differs from `sclk_rise[=8] intersect (!cs_n[*1:$])`.

### Problem 3: `weak` vs. `strong` End-of-Simulation Trap
Your testbench drives a final read request `rd_req` 2 cycles before `$finish`, and the DUT hangs and never returns `rd_ack`. Your assertion is written as:
```systemverilog
assert property (@(posedge clk) disable iff (!rst_n) rd_req |=> ##[1:10] rd_ack);
```
Why does this assertion **not** report an error when `$finish` executes, and how do you fix it?

## Checklist

- [ ] Problem 1: Wrote a property capturing transaction ID and data in local variables
- [ ] Problem 1: Checked output ID and transformed data at the specified four-cycle latency
- [ ] Problem 1: Explained why a single module-level saved value fails for overlapping transactions
- [ ] Problem 2: Wrote the frame-wide busy requirement using `throughout`
- [ ] Problem 2: Explained the difference between `within` and `intersect` for the pulse sequence
- [ ] Problem 3: Explained end-of-simulation behavior and corrected the assertion
- [ ] Reviewed answers against the lecture and submitted for tutor review
