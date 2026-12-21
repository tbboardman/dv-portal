---
week: 13
phase: "CH3: UVM CORE"
title: "Homework: Driver Handshakes, Monitor Handle Bugs & Scoreboard Queuing"
estimated_hours: 2
---

# Week 13 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Diagnosing the Reused-Monitor-Handle Corruption Bug
Examine the `uvm_monitor` snippet below:
```systemverilog
task run_phase(uvm_phase phase);
  pkt_txn tr = pkt_txn::type_id::create("tr");
  forever begin
    @(vif.mon_cb);
    if (vif.mon_cb.valid && vif.mon_cb.ready) begin
      tr.addr = vif.mon_cb.addr;
      tr.data = vif.mon_cb.data;
      ap.write(tr);
    end
  end
endtask
```
Suppose 3 transactions (`addr=0x1`, `addr=0x2`, `addr=0x3`) arrive on consecutive cycles and the scoreboard pushes every received handle into `pkt_txn exp_q[$]`.
1. When the scoreboard inspects `exp_q[0].addr`, `exp_q[1].addr`, and `exp_q[2].addr` after cycle 3, what values does it see and why?
2. Show **two** clean ways to fix this bug (one in the monitor, and one defensively in the scoreboard).

### Problem 2: `get_next_item()` + `item_done()` vs. `get()` + `put()` for Pipelined Drivers
1. Why does a standard `get_next_item(req)` -> `drive()` -> `item_done()` driver prevent a sequence from issuing a second pipelined address beat before the first beat's data phase finishes?
2. How does switching the driver to `seq_item_port.get(req)` + `seq_item_port.put(rsp)` (paired with `get_response(rsp)` in the sequence) enable pipelined/out-of-order bus execution?

### Problem 3: Out-of-Order Scoreboard Queuing & `check_phase`
Write the SystemVerilog data structure and `write_egress(pkt_txn act_tr)` comparison logic for a scoreboard verifying a **4-channel router (`ch_id` in `0..3`)** where packets within the *same* `ch_id` stay in-order, but packets across *different* `ch_id`s can exit out-of-order. Include the `check_phase()` check ensuring no expected packets were silently dropped.

## Checklist

- [ ] Problem 1: Determined the queue values after three consecutive writes
- [ ] Problem 1: Explained the corruption caused by storing a reused class handle
- [ ] Problem 1: Provided both monitor-side and scoreboard-side fixes
- [ ] Problem 2: Explained why `get_next_item`/`item_done` prevents pipelined issue
- [ ] Problem 2: Explained how `get`/`put` plus `get_response` supports pipelining
- [ ] Problem 3: Implemented channel-indexed expected queues
- [ ] Problem 3: Wrote the egress comparison and final `check_phase` hygiene checks
- [ ] Reviewed answers against the lecture and submitted for tutor review
