---
week: 10
phase: "CH3: UVM CORE"
title: "UVM Architecture, Phasing & Objection Mechanisms"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Architecture & Phases"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Phases in Detail"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Golden Reference KnowHow"
    url: "https://doulos.com"
---

# Week 10: UVM Architecture, Phasing & Objection Mechanisms

## 1. `uvm_object` vs. `uvm_component` (Fundamental Distinction)
Every UVM class inherits from `uvm_void` -> `uvm_object`, splitting into two branches:
* **`uvm_object` (Transient / Data):** Transactions (`uvm_sequence_item`), sequences (`uvm_sequence`), configuration objects (`uvm_object`). Created and destroyed dynamically throughout simulation; constructor takes 1 argument: `function new(string name = "...");`.
* **`uvm_component` (Quasi-Static / Structural):** `uvm_test`, `uvm_env`, `uvm_agent`, `uvm_driver`, `uvm_monitor`, `uvm_sequencer`, `uvm_scoreboard`. Built once during `build_phase`, persists for the entire simulation, forms a strict parent-child tree, and executes UVM phases; constructor takes 2 arguments: `function new(string name, uvm_component parent);`.

---

## 2. Standard UVM Phasing Execution Order (Interview Must-Know)
Interviewers frequently test whether you know which phases are **functions** (zero simulation time) vs. **tasks** (consume simulation time) and their traversal order:

| Phase Group | Phases | Type & Traversal Order | Key Engineering Purpose |
| :--- | :--- | :--- | :--- |
| **Build-Time** | `build_phase` | `function` — **Top-Down** (`test` -> `env` -> `agent`) | Parent configures child settings via `uvm_config_db` *before* child `build_phase` executes. |
| **Connect-Time** | `connect_phase`, `end_of_elaboration_phase`, `start_of_simulation_phase` | `function` — **Bottom-Up** (`driver`/`monitor` -> `agent` -> `env` -> `test`) | Bind TLM ports/exports (`drv.seq_item_port.connect(sqr.seq_item_export)`) after all child components exist. |
| **Run-Time** | `run_phase` *(and sub-phases: `reset`, `configure`, `main`, `shutdown`)* | `task` — **Parallel (Forked across all components)** | Stimulus generation, pin driving, monitoring, and scoreboard checking. |
| **Clean-Up** | `extract_phase`, `check_phase`, `report_phase`, `final_phase` | `function` — **Bottom-Up** (except `final_phase` which is Top-Down) | Flush scoreboard queues, flag remaining unmatched items in `check_phase`, and print pass/fail summary in `report_phase`. |

### Critical Phasing Rules
1. **Never mix `run_phase` and run-time sub-phases (`main_phase`, `reset_phase`) in the same testbench:** They run concurrently in parallel, which causes subtle sequence synchronization and objection bugs in reusable VIPs. Stick strictly to `run_phase` unless integrating legacy VIP that requires sub-phases.
2. **Always call `super.build_phase(phase)`:** If you enable automatic field automation macros (`uvm_field_*`), `super.build_phase(phase)` performs automatic `uvm_config_db::get()` lookups.

---

## 3. UVM Objection Mechanism & Drain Time
If no component raises an objection in `run_phase`, UVM terminates `run_phase` immediately at `0ns`!
```systemverilog
task my_test::run_phase(uvm_phase phase);
  my_seq seq = my_seq::type_id::create("seq");

  phase.raise_objection(this, "Starting main stimulus sequence");
  seq.start(env.agent.sqr);

  // Allow in-flight pipelined transactions to drain through the DUT before dropping objection!
  phase.phase_done.set_drain_time(this, 200ns);
  phase.drop_objection(this, "Finished main stimulus sequence");
endtask
```

### Objection Anti-Patterns (Interview Red Flags)
* **Raising/dropping objections inside every `uvm_sequence_item` or inside a passive `uvm_monitor`:** Raising and dropping objections thousands of times per packet destroys simulation performance and can cause premature test termination between packets. Raise/drop objections **only** at the **test** or top-level **virtual sequence** boundary!
* **Debugging Hung Simulations (`+UVM_OBJECTION_TRACE`):** When a test hangs at timeout because a component forgot to drop an objection, pass `+UVM_OBJECTION_TRACE` on the simulator command line to print every `raise` and `drop` source with timestamps.
