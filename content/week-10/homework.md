---
week: 10
phase: "CH3: UVM CORE"
title: "Homework: UVM Phasing Order, Objections & Drain Time"
estimated_hours: 2
---

# Week 10 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Top-Down vs. Bottom-Up Phase Reasoning
1. Why must `build_phase` execute **top-down** while `connect_phase` executes **bottom-up**? Give a concrete architectural reason for each.
2. Suppose `my_env` has two child agents `ag_0` and `ag_1`. In what order do `my_test::build_phase`, `my_env::build_phase`, `ag_0::build_phase`, `ag_0::connect_phase`, and `my_env::connect_phase` execute?

### Problem 2: Diagnosing Premature Test Termination & Hung Objections
1. A test starts a sequence on `sqr` inside `run_phase`, and the DUT has a 12-cycle pipeline latency. The last transaction is driven onto the pins at `1000ns`, and `seq.start(sqr)` returns at `1000ns`, immediately calling `phase.drop_objection(this)`. The scoreboard reports: `"ERROR: 1 expected transaction still pending at end of simulation!"` Explain why this happened and show **two clean ways** to fix it.
2. Your nightly regression hits a watchdog timeout at `10ms` with no `UVM_ERROR` printed before timeout. What plusarg do you pass to diagnose whether a dropped objection was missed, and what exact output do you look for?

### Problem 3: `uvm_component` vs. `uvm_object` Constructor Trap
Spot the two compilation/elaboration bugs in the UVM component below:
```systemverilog
class bad_monitor extends uvm_monitor;
  `uvm_object_utils(bad_monitor)

  function new(string name = "bad_monitor");
    super.new(name);
  endfunction
endclass
```

## Checklist

- [ ] Problem 1: Explained architectural reasons for build and connect traversal order
- [ ] Problem 1: Ordered the listed test, environment, and agent phase callbacks
- [ ] Problem 2: Explained why the pipelined transaction remains pending at test termination
- [ ] Problem 2: Proposed two clean ways to allow pending transactions to complete
- [ ] Problem 2: Identified the objection-tracing plusarg and the evidence to inspect
- [ ] Problem 3: Identified both component registration and constructor bugs
- [ ] Reviewed answers against the lecture and submitted for tutor review
