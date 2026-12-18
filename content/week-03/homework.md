---
week: 3
phase: "CH1: SV DEEP DIVE"
title: "Homework: Polymorphism, $cast & Deep Copy Traps"
estimated_hours: 2
---

# Week 3 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Static vs. Dynamic Method Dispatch
Trace the exact console output of the snippet below and explain why each line prints what it does:
```systemverilog
class Parent;
  function void print_a(); $display("Parent A"); endfunction
  virtual function void print_b(); $display("Parent B"); endfunction
endclass

class Child extends Parent;
  function void print_a(); $display("Child A"); endfunction
  virtual function void print_b(); $display("Child B"); endfunction
endclass

initial begin
  Parent p;
  Child  c = new();
  p = c;
  p.print_a();
  p.print_b();
end
```

### Problem 2: Diagnosing a Reused-Transaction Scoreboard Bug
A monitor collects incoming packets in a single pre-allocated `Packet pkt = new();` object inside a `forever` loop, updates `pkt.addr` and `pkt.data` on each beat, and pushes `pkt` directly into a scoreboard queue (`exp_q.push_back(pkt)`).
1. After 10 distinct packets arrive on the bus before the scoreboard pops any of them, what does `exp_q` actually contain?
2. Fix this pattern cleanly by writing a `clone()` method on `Packet` (assume `Packet` also contains a nested `MetaData meta` class handle).

### Problem 3: `$cast` Failure Analysis
Suppose `class EthPkt extends BasePkt;` and `class UsbPkt extends BasePkt;`.
```systemverilog
BasePkt b;
EthPkt  eth = new();
UsbPkt  usb;
initial begin
  b = eth;
  if ($cast(usb, b))
    $display("Cast succeeded");
  else
    $display("Cast failed");
end
```
Does this code compile? If yes, what does it print at runtime and why?

### Problem 4: SystemVerilog LRU Cache Using Class Handles & Associative Arrays (Real Interview Question)

Implement a fixed-capacity `lru_cache` class in SystemVerilog supporting:

1. `int get(int key)`: returns the value and marks the key Most Recently Used, or returns `-1` on a miss.
2. `void put(int key, int value)`: inserts or updates a key and evicts the Least Recently Used key when exceeding `capacity`.

Combine an associative array (`lru_node map[int]`) for O(1) key lookup with a doubly-linked list of `lru_node` objects using `prev` and `next` class handles and dummy `head`/`tail` sentinel nodes. Keep the map and list consistent through inserts, updates, promotions, and evictions.

Discuss the lookup-complexity assumption: SystemVerilog specifies associative-array behavior, not a guaranteed O(1) implementation; actual lookup complexity depends on the simulator. Linked-list unlink/relink operations should use a constant number of handle updates.

## Checklist

- [ ] Problem 1: Traced the exact console output
- [ ] Problem 1: Explained static versus dynamic method dispatch
- [ ] Problem 2: Explained what the queue contains after reusing one transaction object
- [ ] Problem 2: Wrote a deep `clone()` that handles nested `MetaData`
- [ ] Problem 3: Explained compilation and runtime behavior of the downcast
- [ ] Reviewed answers against the lecture and submitted for tutor review
- [ ] Problem 4: Implemented cache lookup, insertion, updates, and MRU promotion
- [ ] Problem 4: Verified LRU eviction and map/list consistency using sentinel nodes
