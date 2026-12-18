---
week: 11
phase: "CH3: UVM CORE"
title: "UVM Factory Overrides & uvm_config_db"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Factory Overrides"
    url: "https://chipverify.com"
  - label: "Verification Guide: uvm_config_db"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Factory & Configuration KnowHow"
    url: "https://doulos.com"
---

# Week 11: UVM Factory Overrides & `uvm_config_db`

## 1. How the UVM Factory Works (`::type_id::create`)
The UVM factory implements the **Abstract Factory** design pattern so tests can substitute extended transactions, drivers, or scoreboards *without modifying a single line of environment code*:
1. **Registration:** `` `uvm_object_utils(my_txn) `` or `` `uvm_component_utils(my_drv) `` registers a lightweight proxy (`uvm_object_registry` / `uvm_component_registry`) with `uvm_factory`.
2. **Construction (`create` vs `new`):** Calling `my_txn::type_id::create("tx")` queries `uvm_factory` for any active override matching that type or hierarchical instance path before constructing the object. Calling `new()` directly **bypasses the factory completely**.
3. **Parameterized Classes (`_param_utils`):** Parameterized classes must use `` `uvm_object_param_utils(my_txn #(WIDTH)) `` or `` `uvm_component_param_utils(my_drv #(WIDTH)) `` because type names cannot be registered via string lookup.

---

## 2. Type Overrides vs. Instance Overrides

| Override Method | Scope & Precedence | Typical Use Case |
| :--- | :--- | :--- |
| **`set_type_override_by_type(orig::get_type(), ext::get_type())`** *(or `orig::type_id::set_type_override(ext::get_type())`)* | Replaces **every** creation of `orig` across the entire testbench. | Injecting an error-capable transaction (`err_axi_txn`) globally in an error-injection test. |
| **`set_inst_override_by_type("env.ag_1.*", orig::get_type(), ext::get_type())`** *(or `orig::type_id::set_inst_override(ext::get_type(), "env.ag_1.*")`)* | Replaces `orig` **only** at matching hierarchical instance paths. Has **higher precedence** than type overrides. | Making Agent 1 use a slow/stalling driver while Agent 0 uses the standard high-speed driver. |

### Critical Factory Rules
* **Timing:** Apply component overrides in `uvm_test::build_phase` **before** calling `super.build_phase(phase)` or creating `env`! Once a component is constructed, an override has no effect on it.
* **Inheritance Requirement:** The override class **must** extend (`extends`) the original class; otherwise `create()` fails at runtime when casting back to the handle type.
* **Debugging:** Call `factory.print()` in `end_of_elaboration_phase` to inspect all registered types and active overrides.

---

## 3. `uvm_config_db #(T)` Mechanics & Precedence Rules
`uvm_config_db#(T)` is a parameterized wrapper around `uvm_resource_db` that passes configuration objects, `virtual interface` handles, and settings down the component hierarchy:

```systemverilog
// 1. Setting from tb_top (static module -> cntxt is null, inst_name is "uvm_test_top.*")
uvm_config_db#(virtual axi_if)::set(null, "uvm_test_top.env.ag*", "vif", dut_if);

// 2. Setting from uvm_test::build_phase (cntxt is 'this', inst_name is relative to 'this')
uvm_config_db#(agent_cfg)::set(this, "env.ag0", "cfg", ag0_cfg);

// 3. Getting inside agent::build_phase
if (!uvm_config_db#(agent_cfg)::get(this, "", "cfg", m_cfg)) begin
  `uvm_fatal("NOCFG", {"Configuration not found for ", get_full_name(), ".cfg"})
end
```

### `uvm_config_db` Precedence Rules (Interview Favorite!)
1. **During `build_phase` (Top-Down):** A `set()` call from a **higher** component in the hierarchy (e.g., `uvm_test`) **wins** over a `set()` call from a lower component (e.g., `uvm_env`) for the same target path and field name!
2. **Outside `build_phase` (e.g., inside `run_phase` or from `tb_top` at `0ns`):** **Last write wins** (most recent `set()` overwrites earlier values).
3. **Configuration Object Pattern (Best Practice):** Instead of making 15 separate `uvm_config_db::set()` calls for individual `int`/`bit` knobs, bundle all agent settings (including `virtual interface`, `is_active`, timeouts, coverage enables) into a single `agent_cfg extends uvm_object` handle and pass that one object via `uvm_config_db`.
4. **Debugging:** Pass `+UVM_CONFIG_DB_TRACE` on the simulator command line to log every `set()` and `get()` call with full paths, types, and pass/fail status.
