---
week: 11
phase: "CH3: UVM CORE"
title: "Homework: Factory Overrides, Config DB Precedence & Debugging"
estimated_hours: 2
---

# Week 11 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `uvm_config_db` Precedence During `build_phase`
Suppose:
* `my_test::build_phase` executes: `uvm_config_db#(int)::set(this, "env.ag", "timeout", 500);`
* `my_env::build_phase` (which runs *after* `my_test::build_phase`) executes: `uvm_config_db#(int)::set(this, "ag", "timeout", 100);`
* `my_agent::build_phase` calls: `uvm_config_db#(int)::get(this, "", "timeout", m_timeout);`

1. What value does `m_timeout` receive, and why?
2. What would `m_timeout` receive if both `set()` calls happened inside `start_of_simulation_phase` instead of `build_phase`?

### Problem 2: Diagnosing a Silent `uvm_config_db` Lookup Failure
In `tb_top`, an engineer writes:
```systemverilog
uvm_config_db#(virtual bus_if #(32))::set(null, "uvm_test_top.env.*", "vif", vif_inst);
```
Inside `bus_driver::build_phase`, the engineer writes:
```systemverilog
virtual bus_if vif; // Note: default parameter is DATA_W = 16!
initial/build_phase:
if (!uvm_config_db#(virtual bus_if)::get(this, "", "vif", vif))
  `uvm_fatal("NOVIF", "Failed to get vif")
```
1. Why does `uvm_config_db::get()` return `0` and trigger `UVM_FATAL` even though the path `"uvm_test_top.env.*"` and field `"vif"` match?
2. What plusarg would immediately reveal this mismatch in the simulation log?

### Problem 3: Factory Instance Override vs. Type Override
An environment `soc_env` instantiates two agents: `env.pcie_ag` and `env.usb_ag`. Both agents create transactions using `base_pkt::type_id::create("pkt")`.
Write the exact lines in `stress_test::build_phase` to:
1. Override `base_pkt` with `corrupt_pkt` **only** inside `env.pcie_ag` (and its children).
2. Explain what happens if `stress_test::build_phase` constructs `env = soc_env::type_id::create("env", this);` **before** calling `set_inst_override_by_type(...)` when overriding a `uvm_driver` vs. overriding a `uvm_sequence_item`.

## Checklist

- [ ] Problem 1: Explained configuration precedence during `build_phase`
- [ ] Problem 1: Analyzed the phase-order and lookup-timing implications of moving the sets
- [ ] Problem 2: Diagnosed the virtual-interface parameter specialization mismatch
- [ ] Problem 2: Identified the configuration tracing plusarg
- [ ] Problem 3: Wrote a PCIe-only instance override with the appropriate factory context
- [ ] Problem 3: Explained override timing for components versus sequence items
- [ ] Reviewed answers against the lecture and submitted for tutor review
