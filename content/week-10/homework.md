---
week: 10
phase: "CH3: UVM CORE"
title: "Homework: UVM Base Classes, Component Roles & Boot Flow"
estimated_hours: 2
---

# Week 10 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: `uvm_object` vs. `uvm_component` Architecture
1. Why does `uvm_driver` inherit from `uvm_component` while `uvm_sequence` and `uvm_sequence_item` inherit from `uvm_object`? Give **three concrete technical differences** between the two base classes.
2. What is `uvm_top` (`uvm_root`), and what fixed instance name does UVM assign to the top-level test instantiated by `run_test()`?

### Problem 2: `UVM_ACTIVE` vs. `UVM_PASSIVE` Agent Design
You are verifying a FIFO controller with an **ingress write interface** (`wr_if`) driven by your testbench and an **egress read interface** (`rd_if`) connected to an internal RTL consumer block.
1. Which agent should be configured as `UVM_ACTIVE` and which as `UVM_PASSIVE`?
2. List the exact child components instantiated inside a `uvm_agent` in each mode, and explain why `uvm_monitor` must **never** drive signals on `virtual interface`.

### Problem 3: Custom `do_copy()` and `do_compare()` Implementation
Write a complete `uvm_sequence_item` class `uart_frame` containing `rand bit [7:0] data;`, `rand bit parity_en;`, and `bit frame_err;` (status field), including clean `do_copy()`, `do_compare()`, and `convert2string()` methods without using `` `uvm_field_* `` macros.

## Checklist

- [ ] Problem 1: Explained why the driver is a component while sequences and transactions are objects
- [ ] Problem 1: Listed three concrete differences between `uvm_object` and `uvm_component`
- [ ] Problem 1: Identified `uvm_top`/`uvm_root` and the fixed top-level test instance name
- [ ] Problem 2: Assigned `UVM_ACTIVE` and `UVM_PASSIVE` to the correct interfaces
- [ ] Problem 2: Listed the child components instantiated in each agent mode
- [ ] Problem 2: Explained why the monitor must never drive the virtual interface
- [ ] Problem 3: Implemented `uart_frame` with `do_copy()`, `do_compare()`, and `convert2string()`
- [ ] Reviewed answers against the lecture and submitted for tutor review
