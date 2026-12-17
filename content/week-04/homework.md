---
week: 4
phase: "CH1: SV DEEP DIVE"
title: "Homework: Solver Probabilities, Array Constraints & Soft Overrides"
estimated_hours: 2
---

# Week 4 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `:=` vs. `:/` Weight Calculation
Given the constraint below on `bit [3:0] addr`:
```systemverilog
constraint c_addr {
  addr dist { 0 := 20, [1:4] :/ 40, [5:6] := 20 };
}
```
Calculate the exact probability (as a fraction or percentage) that `addr` resolves to:
1. `addr == 0`
2. `addr == 2`
3. `addr == 5`

### Problem 2: Non-Overlapping Memory Windows (Live-Coding Classic)
Write a SystemVerilog class `dma_cfg` with:
* `rand bit [31:0] base_addr[4];`
* `rand bit [15:0] win_size[4];`
Write constraints ensuring:
1. Every `base_addr[i]` is 4KB-aligned (`12'h000` lower bits).
2. Every `win_size[i]` is between `16'h0100` and `16'h4000`.
3. None of the 4 memory windows `[base_addr[i] : base_addr[i] + win_size[i] - 1]` overlap with each other, and none wrap past `32'hFFFF_FFFF`.

### Problem 3: Inline `with` Scope Trap (`local::`)
Examine the task inside a driver/sequence class below:
```systemverilog
class seq_item;
  rand bit [7:0] addr;
endclass

class generator;
  bit [7:0] addr = 8'hAA;
  task send();
    seq_item item = new();
    if (!item.randomize() with { addr == addr; })
      $error("Randomization failed");
  endtask
endclass
```
Why does `addr == addr` fail to constrain `item.addr` to `8'hAA`, and how do you fix it cleanly?

## Checklist

- [ ] Problem 1: Calculated the probability of each requested address value
- [ ] Problem 2: Created `dma_cfg` with the specified random arrays
- [ ] Problem 2: Constrained address alignment and window sizes
- [ ] Problem 2: Prevented overlapping windows and address wraparound
- [ ] Problem 3: Explained the inline constraint scope trap and wrote a corrected constraint
- [ ] Reviewed answers against the lecture and submitted for tutor review
