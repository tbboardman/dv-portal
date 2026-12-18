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

### Problem 4: Contiguous Run of `1`s Bit-Vector Constraint (Real Interview Question)

Write a SystemVerilog class with `rand logic [15:0] m_array;` and helper random variables (`size`, `s_gap`, `e_gap`) constrained so `m_array` contains a single contiguous block of at least one `1` with no gaps (e.g., `16'b0000_0111_1100_0000`). Let `size` denote the run length, `s_gap` the number of zeros below the run, and `e_gap` the number of zeros above it.

Compare solving this using a `foreach` bit-level constraint versus the bit-shift expression `((16'hFFFF >> (16 - size)) << s_gap)`. Bound the helper variables so every result fits the 16-bit vector, including a one-bit run and the all-ones case. Explain how your constraints prevent an all-zero result and multiple separated runs.

## Checklist

- [ ] Problem 1: Calculated the probability of each requested address value
- [ ] Problem 2: Created `dma_cfg` with the specified random arrays
- [ ] Problem 2: Constrained address alignment and window sizes
- [ ] Problem 2: Prevented overlapping windows and address wraparound
- [ ] Problem 3: Explained the inline constraint scope trap and wrote a corrected constraint
- [ ] Reviewed answers against the lecture and submitted for tutor review
- [ ] Problem 4: Constrained one nonempty contiguous run with bounded size and gaps
- [ ] Problem 4: Compared bit-level and shift-expression formulations, including boundary cases
