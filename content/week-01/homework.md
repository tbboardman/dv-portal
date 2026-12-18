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

## Problem 4: Oldest Pending Request ID Tracker (Real Interview Question)

A bus interface issues sequential integer request IDs (`0, 1, 2, ...`), while responses return out of order with the matching `resp_id`. Design a SystemVerilog class `req_tracker` using an associative array (`bit outstanding[int]`) with:

1. `process_req(int req_id)` to record a pending request.
2. `process_resp(int resp_id)` to remove an answered request, flagging an error if `resp_id` was never sent or already answered.
3. `get_oldest_pending_id()` returning the lowest still-pending `req_id`, or `-1` if none remain.

Explain why `outstanding.first(idx)` works: SystemVerilog traverses integer associative-array keys in sorted ascending order, so the lowest key is the oldest pending request when IDs are issued sequentially. Keep only pending requests in the array.

## Checklist

- [ ] Part A answered in my notes
- [ ] B1 compiles and returns correct values
- [ ] B2 handles unwritten addresses
- [ ] B3 matches Python output
- [ ] Reviewed answers against the lecture
- [ ] Problem 4: Implemented request tracking and error handling for unknown or duplicate responses
- [ ] Problem 4: Verified oldest-pending lookup, empty-array behavior, and explained integer-key ordering
