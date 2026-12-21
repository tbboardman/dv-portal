---
week: 10
phase: "CH3: UVM CORE"
title: "UVM Foundations: Base Classes, Component Roles & Testbench Anatomy"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Testbench Architecture & Components"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Base Classes & Component Hierarchy"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Architecture & Base Class KnowHow"
    url: "https://doulos.com"
---

# Week 10: UVM Foundations: Base Classes, Component Roles & Testbench Anatomy

## 1. The UVM Class Hierarchy: `uvm_object` vs. `uvm_component`
Every class in UVM inherits from `uvm_void` -> `uvm_object`, splitting into two fundamental branches:

| Dimension | `uvm_object` (Dynamic Data / Stimulus) | `uvm_component` (Static Testbench Structure) |
| :--- | :--- | :--- |
| **Examples** | `uvm_sequence_item`, `uvm_sequence`, `uvm_reg`, config objects (`agent_cfg`). | `uvm_test`, `uvm_env`, `uvm_agent`, `uvm_sequencer`, `uvm_driver`, `uvm_monitor`, `uvm_scoreboard`, `uvm_subscriber`. |
| **Lifetime** | Created and garbage-collected dynamically throughout simulation. | Built **once** before simulation time advances (`build_phase`) and persists until `$finish`. |
| **Hierarchy** | Has **no** parent or hierarchical path. | Forms a strict parent-child tree rooted at `uvm_top` (`uvm_root`) with full path names (`get_full_name()`). |
| **Constructor** | 1 argument: `function new(string name = "...");` | 2 arguments: `function new(string name, uvm_component parent);` |
| **Built-in Capabilities** | Data operations (`copy()`, `clone()`, `compare()`, `print()`, `pack()`/`unpack()` via `do_*` hooks). | Everything in `uvm_object` **plus** UVM phases (`build_phase`, `run_phase`, etc.), reporting overrides, and `uvm_config_db` hierarchy lookup. |

### Essential `uvm_object` Data Methods (`do_copy`, `do_compare`, `convert2string`)
Transactions (`uvm_sequence_item`) must know how to copy, compare, and format themselves cleanly without relying on bloated `` `uvm_field_* `` macros:
```systemverilog
class bus_txn extends uvm_sequence_item;
  `uvm_object_utils(bus_txn)

  rand bit [15:0] addr;
  rand bit [31:0] data;
  rand bit        is_write;

  function new(string name = "bus_txn");
    super.new(name);
  endfunction

  virtual function void do_copy(uvm_object rhs);
    bus_txn rhs_;
    super.do_copy(rhs);
    if (!$cast(rhs_, rhs)) `uvm_fatal("CAST", "do_copy cast failed")
    this.addr     = rhs_.addr;
    this.data     = rhs_.data;
    this.is_write = rhs_.is_write;
  endfunction

  virtual function bit do_compare(uvm_object rhs, uvm_comparer comparer);
    bus_txn rhs_;
    if (!$cast(rhs_, rhs)) return 0;
    return super.do_compare(rhs, comparer) &&
           (this.addr == rhs_.addr) &&
           (this.data == rhs_.data) &&
           (this.is_write == rhs_.is_write);
  endfunction

  virtual function string convert2string();
    return $sformatf("%s addr=0x%04h data=0x%08h", is_write ? "WR" : "RD", addr, data);
  endfunction
endclass
```

---

## 2. Anatomy of a Standard UVM Testbench (Every Component & Its Boundary)
A UVM testbench separates **structural protocol verification** from **test-specific stimulus**:

```text
+-------------------------------------------------------------------+
| uvm_test (Selects config, overrides, and starts top-level sequence)|
|  +-------------------------------------------------------------+  |
|  | uvm_env (Top-level container: agents + scoreboard + coverage) |  |
|  |  +-----------------------------------+   +---------------+  |  |
|  |  | uvm_agent (Protocol VIP)          |   | uvm_scoreboard|  |  |
|  |  |  +-------------+   +-----------+  |   | (Checks DUT   |  |  |
|  |  |  |uvm_sequencer|<->|uvm_driver |--+---+-> behavior)   |  |  |
|  |  |  +-------------+   +-----+-----+  |   +-------^-------+  |  |
|  |  |                          |        |           |          |  |
|  |  |                    +-----v-----+  |           |          |  |
|  |  |                    |uvm_monitor|--+-----------+          |  |
|  |  |                    +-----+-----+  |  (analysis_port)     |  |
|  |  +--------------------------|--------+                      |  |
|  +-----------------------------|-------------------------------+  |
+--------------------------------|----------------------------------+
                                 | virtual interface (clocking blocks)
                         +-------v-------+
                         |      DUT      |
                         +---------------+
```

1. **`uvm_sequence_item` (Transaction):** Pure data packet (`addr`, `data`, `burst`, constraints). Zero knowledge of clocks, pins, or timing.
2. **`uvm_sequence`:** Procedural stimulus generator (`task body()`) that creates, randomizes, and sends `uvm_sequence_item`s to a sequencer.
3. **`uvm_sequencer`:** Arbitrates between one or more running sequences and feeds transactions one-by-one to the driver (`seq_item_export`).
4. **`uvm_driver` (TLM-to-Pin Translator):** Pulls `uvm_sequence_item`s from `seq_item_port` and wiggles physical DUT pins through a `virtual interface` using `clocking` blocks.
5. **`uvm_monitor` (Pin-to-TLM Translator):** Strictly **passive**—never drives pins! Observes DUT pin activity through `virtual interface` `mon_cb`, reconstructs a `uvm_sequence_item`, and broadcasts it via `uvm_analysis_port`.
6. **`uvm_agent` (`UVM_ACTIVE` vs. `UVM_PASSIVE`):** Encapsulates one physical interface's protocol logic:
   * **`UVM_ACTIVE`:** Instantiates `sequencer` + `driver` + `monitor` (actively drives stimulus and monitors the bus).
   * **`UVM_PASSIVE`:** Instantiates **only `monitor`** (used when an internal RTL block already drives the interface, or for purely observing an egress bus).
7. **`uvm_scoreboard` & `uvm_subscriber`:** Protocol-agnostic components receiving transactions from monitors to check functional correctness (`scoreboard`) and sample `covergroup`s (`subscriber`).
8. **`uvm_env` & `uvm_test`:** `uvm_env` instantiates and connects agents, scoreboards, and reference models; `uvm_test` configures `env` for a specific testcase and launches the test sequence.

---

## 3. End-to-End Boot Flow: From `tb_top` (`run_test()`) to Pin Activity
Interviewers love asking *"Trace everything that happens after `initial begin run_test(); end` executes in `tb_top`"*:
1. **`tb_top` module** instantiates the `DUT` and physical SystemVerilog `interface` (`bus_if`), stores the `virtual bus_if` handle in `uvm_config_db`, and calls `run_test()` (which reads `+UVM_TESTNAME=<test_name>` from the simulator command line).
2. **`uvm_root` (`uvm_top`)** asks the UVM factory to construct the requested test class under the fixed hierarchical name **`"uvm_test_top"`**.
3. **Construction & Wiring:** `uvm_test_top` constructs `env` -> `agent` -> `driver`/`monitor`/`sequencer` + `scoreboard`, retrieves `virtual bus_if`, and wires `drv.seq_item_port` <-> `sqr.seq_item_export` and `mon.ap` -> `sb.imp`.
4. **Execution:** `uvm_test_top` starts a sequence on `env.agent.sqr`; the sequence sends a `bus_txn` -> `driver` pulls it and toggles `vif.drv_cb` signals -> `DUT` responds -> `monitor` samples `vif.mon_cb` and broadcasts to `scoreboard`.
