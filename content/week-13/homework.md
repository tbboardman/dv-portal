---
week: 13
phase: "CH3: UVM CORE"
title: "Homework: TLM Analysis Ports, Cloning & Scoreboard Hygiene"
estimated_hours: 2
---

# Week 13 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `uvm_analysis_port` vs. `uvm_tlm_analysis_fifo`
1. Why is `uvm_analysis_port::write()` defined as a `function` rather than a `task`? What happens if `uvm_analysis_port` has **zero** connected subscribers when `ap.write(tr)` is called?
2. Explain when you would choose `uvm_tlm_analysis_fifo` inside a scoreboard instead of `` `uvm_analysis_imp_decl ``.

### Problem 2: Diagnosing a Silent False-Pass Scoreboard
A verification engineer builds a scoreboard for a packet switch. During a bug-injection test where the DUT silently drops the final 3 packets of a 50-packet burst, the test reports `UVM_TEST PASSED` with `0` `UVM_ERROR`s!
1. Identify the **two** scoreboard omissions that allowed this false pass to happen.
2. Write the exact `check_phase()` implementation that catches both silent packet drops and dead-test (zero-traffic) runs.

### Problem 3: Reused Monitor Transaction Corruption
A monitor writes:
```systemverilog
req = bus_txn::type_id::create("req");
forever begin
  @(vif.mon_cb);
  if (vif.mon_cb.valid && vif.mon_cb.ready) begin
    req.addr = vif.mon_cb.addr;
    req.data = vif.mon_cb.data;
    ap.write(req);
  end
end
```
If the scoreboard stores `tr` directly (`exp_q.push_back(tr);`) without cloning, what happens when two transactions occur on consecutive clock cycles before the egress monitor observes the first one? How should both the monitor and scoreboard defend against this?

## Checklist

- [ ] Problem 1: Explained zero-time analysis writes and behavior with no subscribers
- [ ] Problem 1: Compared analysis FIFOs with suffixed analysis implementations
- [ ] Problem 2: Identified missing scoreboard checks for packet drops and zero traffic
- [ ] Problem 2: Wrote `check_phase()` to detect pending expected items and dead-test runs
- [ ] Problem 3: Explained corruption caused by retaining a reused transaction handle
- [ ] Problem 3: Described defensive transaction ownership and cloning for both monitor and scoreboard
- [ ] Reviewed answers against the lecture and submitted for tutor review
