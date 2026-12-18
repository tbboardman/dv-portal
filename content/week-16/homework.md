---
week: 16
phase: "CH4: ADV UVM + PY"
title: "Homework: Callbacks vs. Overrides, Report Catchers & Liveness"
estimated_hours: 2
---

# Week 16 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Callbacks vs. Factory Overrides Decision Matrix
Your team uses a third-party `axi_driver` VIP that includes `` `uvm_register_cb(axi_driver, axi_driver_cb) `` with `pre_send()` and `post_send()` hooks.
1. Why is a UVM callback strictly better than a factory override if **Test A** needs to inject random valid-to-ready stalls while **Test B** (a combined stress test) needs **both** random stalls *and* occasional parity corruption at the same time?
2. Give a scenario where a **factory override** is still required instead of a UVM callback.

### Problem 2: Preventing False Passes in Negative Error-Injection Tests
An engineer writes a `uvm_report_catcher` to demote `UVM_ERROR` messages with ID `"ADDR_OOB"` during an out-of-bounds address error test, and attaches it via `uvm_report_cb::add(null, oob_catcher);`.
1. During a code refactor, a designer accidentally deletes the out-of-bounds address check in the RTL so the DUT silently accepts illegal addresses without triggering `"ADDR_OOB"`. What happens in the engineer's negative test if they forgot to track `caught_count`?
2. Write the exact `check_phase()` verification logic needed to guarantee negative tests catch silent RTL error-detection failures.

### Problem 3: Missing `` `uvm_register_cb `` Macro Trap
You write `drv_cb`, extend `my_cb extends drv_cb`, place `` `uvm_do_callbacks(my_drv, drv_cb, pre_tx(this, tr)) `` inside `my_drv`, and call `uvm_callbacks#(my_drv, drv_cb)::add(drv, cb)` in `connect_phase`—yet `pre_tx()` never executes! What one-line macro inside `my_drv` was forgotten, and why does UVM silently skip the callback without it?

## Checklist

- [ ] Problem 1: Explained callback composition for stalls and parity corruption
- [ ] Problem 1: Identified a case requiring a factory override
- [ ] Problem 2: Explained how missing error-count validation allows a false pass
- [ ] Problem 2: Wrote `check_phase()` logic validating the expected caught-error count
- [ ] Problem 3: Identified the callback registration macro and explained its role
- [ ] Reviewed answers against the lecture and submitted for tutor review
