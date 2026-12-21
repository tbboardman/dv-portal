---
week: 11
phase: "CH3: UVM CORE"
title: "Homework: UVM Phasing Direction, Objections & uvm_config_db Precedence"
estimated_hours: 2
---

# Week 11 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Diagnosing Early Simulation Termination (`0ns` Exit)
A junior DV engineer writes a `uvm_test` whose `run_phase` starts a 50-transaction sequence (`seq.start(env.agent.sqr)`), but forgets to call `phase.raise_objection(this)` before `seq.start(...)`.
1. At what exact simulation time does `run_phase` exit, and what happens to `seq.body()`?
2. Suppose the engineer adds `raise_objection` / `drop_objection` around `seq.start(...)`, and the last transaction enters a 4-stage pipelined DUT at `t = 500ns` (taking 4 clock cycles = `40ns` to appear at the output pins). Why does the scoreboard miss the 50th packet, and what exact UVM method fixes it?

### Problem 2: `build_phase` vs. `connect_phase` Execution Direction
1. Why does `build_phase` execute **top-down** while `connect_phase` executes **bottom-up**?
2. What bug occurs if you try to connect `agent.drv.seq_item_port.connect(agent.sqr.seq_item_export)` inside `agent::build_phase` before calling `super.build_phase(phase)`?

### Problem 3: `uvm_config_db` Precedence & Wildcard Matching
Examine the two `set()` calls below during `build_phase`:
* Inside `my_test::build_phase`: `uvm_config_db#(int)::set(this, "env.ag*", "max_burst", 16);`
* Inside `my_env::build_phase`: `uvm_config_db#(int)::set(this, "ag0", "max_burst", 4);`

When `my_agent::build_phase` (at path `uvm_test_top.env.ag0`) calls `uvm_config_db#(int)::get(this, "", "max_burst", max_burst);`, what value does `max_burst` receive and why?

## Checklist

- [ ] Problem 1: Identified when `run_phase` exits without an objection and described the effect on `seq.body()`
- [ ] Problem 1: Explained why the pipelined 50th packet is missed
- [ ] Problem 1: Identified the UVM drain-time method that prevents premature termination
- [ ] Problem 2: Explained top-down build ordering and bottom-up connect ordering
- [ ] Problem 2: Diagnosed the too-early driver/sequencer connection bug
- [ ] Problem 3: Determined the received `max_burst` value
- [ ] Problem 3: Explained how wildcard matching and hierarchical precedence affect the lookup
- [ ] Reviewed answers against the lecture and submitted for tutor review
