---
week: 11
phase: "CH3: UVM CORE"
title: "UVM Phasing, Objections & uvm_config_db Architecture"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Phases & Objection Mechanism"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Config DB & Precedence"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Phasing & Configuration KnowHow"
    url: "https://doulos.com"
---

# Week 11: UVM Phasing, Objections & `uvm_config_db` Architecture

## 1. The Standard UVM Phase Execution Order
UVM synchronizes every `uvm_component` across **three deterministic phase groups** (Build/Connect -> Run -> Cleanup):

| Phase | Type & Direction | Primary Purpose |
| :--- | :--- | :--- |
| **`build_phase`** | Function — **Top-Down** (`test` -> `env` -> `agent` -> `drv`/`mon`) | Construct child components via `::type_id::create()` and retrieve `uvm_config_db` settings. Top-down execution lets parent components configure children before children build! |
| **`connect_phase`** | Function — **Bottom-Up** (`drv`/`mon` -> `agent` -> `env` -> `test`) | Wire TLM ports/exports (`drv.seq_item_port.connect(sqr.seq_item_export)`, `mon.ap.connect(sb.imp)`). Bottom-up ensures child ports exist before parents connect them. |
| **`end_of_elaboration_phase`** | Function — **Bottom-Up** | Print topology (`uvm_top.print_topology()`), adjust verbosity, or attach callbacks after all connections settle. |
| **`start_of_simulation_phase`** | Function — **Bottom-Up** | Final pre-simulation banner/setup at `t = 0` before time advances. |
| **`run_phase`** | **Task** — **Parallel (All Components)** | Main time-consuming execution phase (`driver`, `monitor`, `scoreboard`, `test` sequences run concurrently). |
| **`extract_phase`** | Function — **Bottom-Up** | Collect final hardware counters, coverage metrics, or register dumps after `run_phase` ends. |
| **`check_phase`** | Function — **Bottom-Up** | Verify end-of-test invariants (e.g., assert scoreboard expected queues are empty and transaction count > 0). |
| **`report_phase`** | Function — **Bottom-Up** | Print final `[TEST PASS]` / `[TEST FAIL]` summary based on `uvm_report_server` error counts. |
| **`final_phase`** | Function — **Top-Down** | Last cleanup hook (closing files, releasing external handles) right before `$finish`. |

### `run_phase` vs. Run-Time Sub-Phases (`reset_phase`, `configure_phase`, `main_phase`, `shutdown_phase`)
* In UVM 1.2+, `run_phase` runs **in parallel** with the 12 fine-grained sub-phases (`pre_reset` -> `reset` -> `configure` -> `main` -> `shutdown` -> `post_shutdown`).
* **Industry Best Practice:** Keep passive components (`driver`, `monitor`, `scoreboard`) in `run_phase` (handling reset dynamically via `vif.rst_n`) and avoid mixing `main_phase` objections in one VIP with `run_phase` objections in another, which can cause subtle phase-synchronization hangs.

---

## 2. Objections, Drain Time & Premature Termination Prevention
Because `run_phase` is a time-consuming task across all components, UVM uses **objections** (`phase.raise_objection(this)` / `phase.drop_objection(this)`) to decide when simulation time should stop advancing:
* **How It Works:** When the total raised objection count for `run_phase` drops from `1` back to `0` (and any configured `drain_time` expires), UVM kills all remaining `forever` loops in `run_phase` (such as `driver` and `monitor` loops) and immediately enters `extract_phase`.
* **Golden Rules for Objections:**
  1. **Raise/drop objections ONLY in `uvm_test` (or top-level virtual sequences)**—never inside `uvm_driver` or `uvm_monitor` per transaction (which adds massive simulation overhead and causes early termination between back-to-back sequences).
  2. **Always configure `drain_time` (`phase.phase_done.set_drain_time(this, 100ns);`):** Gives pipelined transactions still inside the DUT time to exit to the egress monitor and scoreboard after the sequence finishes!
  3. **Debug Hanging Tests Fast:** Run with `+UVM_OBJECTION_TRACE` on the simulator command line to see every component/sequence raising or dropping objections with timestamps.

---

## 3. `uvm_config_db#(T)` Precedence & The Configuration Object Pattern
`uvm_config_db#(T)` passes virtual interfaces, mode switches, and configuration objects down the component hierarchy without hardcoding hierarchical paths:

```systemverilog
// Set signature: uvm_config_db#(TYPE)::set(cntxt, inst_name, field_name, value);
// Get signature: uvm_config_db#(TYPE)::get(cntxt, inst_name, field_name, value);
```

### Precedence Rules (Classic Interview Question!)
1. **During `build_phase` (Top-Down):** A `set()` call from a **higher** component (`uvm_test_top` > `env` > `agent`) wins over a lower component—allowing a specific test to override default settings configured by `env`.
2. **Same Hierarchical Level:** The **last** `set()` call wins.
3. **Outside `build_phase` (`run_phase`):** Last `set()` call wins regardless of hierarchy.
4. **Always Check Return Value:** Never ignore a failed `get()`.
   ```systemverilog
   if (!uvm_config_db#(virtual bus_if)::get(this, "", "vif", vif))
     `uvm_fatal("NO_VIF", "Virtual interface not found")
   ```

### The Configuration Object Pattern (`agent_cfg`)
Instead of scattering 12 separate `uvm_config_db#(int)::set(...)` calls per agent, bundle all settings (`is_active`, `has_coverage`, `min_delay`, `max_delay`, `virtual bus_if vif`) into a single `class my_agent_cfg extends uvm_object` and pass that **one** config object via `uvm_config_db#(my_agent_cfg)::set(...)`.
