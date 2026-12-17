---
week: 1
phase: "Phase 1: SystemVerilog Deep Dive"
title: "Homework: Containers & Type Semantics"
estimated_hours: 3
---

# Homework: Containers & Type Semantics

Work through each prompt. Tick the checklist items as you go — progress is saved in your browser.

## Part A — Conceptual

1. Explain what happens when a `logic [3:0]` holding `4'b1x0z` is assigned to a `bit [3:0]`. Why is this dangerous in a scoreboard?
2. Compare the memory cost of modelling a 4 GB address space with a fixed-size unpacked array vs an associative array when only 1,000 addresses are ever written.
3. When would you choose a bounded queue `[$:N]` over an unbounded one?
4. What is the difference between `==` and `===` when comparing DUT outputs?

## Part B — Short Coding

**B1.** Write a function that returns a queue of all *odd* values in a dynamic array using a single array locator method.

```systemverilog
function automatic int_q_t get_odds(int arr[]);
  // TODO: one line using find()
endfunction
```

**B2.** Implement an associative-array-backed memory model with `write(addr, data)` and `read(addr)` methods. `read()` of an unwritten address must return `32'hDEAD_BEEF` and print a warning.

**B3.** Port the following Python snippet to SystemVerilog using a queue:

```python
from collections import deque

fifo = deque(maxlen=4)
for i in range(6):
    fifo.append(i * i)
print(list(fifo))  # [4, 9, 16, 25]
```

## Checklist

- [ ] Part A answered in my notes
- [ ] B1 compiles and returns correct values
- [ ] B2 handles unwritten addresses
- [ ] B3 matches Python output
- [ ] Reviewed answers against the lecture
