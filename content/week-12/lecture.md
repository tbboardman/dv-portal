---
week: 12
phase: "CH3: UVM CORE"
title: "UVM Factory Overrides, Sequence Items, Sequences & Sequencers"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Factory Overrides & Sequences"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Sequence & Sequencer"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Factory & Sequence KnowHow"
    url: "https://doulos.com"
---

# Week 12: UVM Factory Overrides, Sequence Items, Sequences & Sequencers

## 1. The UVM Factory & Polymorphic Overrides
The **UVM Factory** replaces hardcoded `new()` calls with dynamic lookup (`::type_id::create(...)`) so any test can swap out transactions, sequences, or components without modifying the underlying VIP or environment source code:
* **Registration Macros:**
  * `` `uvm_object_utils(my_txn) `` for `uvm_object` / `uvm_sequence_item` / `uvm_sequence`.
  * `` `uvm_component_utils(my_driver) `` for `uvm_component`.
* **Construction Rule:** Always call `my_txn::type_id::create("req")` (for objects) or `my_driver::type_id::create("drv", this)` (for components) instead of `new()`. Calling `new()` directly bypasses the factory completely!
* **Type Override vs. Instance Override:**
  * **`set_type_override_by_type(base::get_type(), derived::get_type())`:** Replaces **every** instance of `base` across the entire testbench (e.g., replacing `bus_txn` with `err_bus_txn` globally).
  * **`set_inst_override_by_type("env.ag1.*", base::get_type(), derived::get_type())`:** Replaces `base` **only** under matching hierarchical paths (e.g., injecting protocol errors on Agent 1 while leaving Agent 0 clean).
  * **Timing:** Apply overrides in `test::build_phase` *before* `super.build_phase(phase)` (or before child components are created).

---

## 2. How `uvm_sequence_item`, `uvm_sequence`, and `uvm_sequencer` Relate
Understanding the exact division of responsibilities between these three classes is essential:

| Construct | Base Class | Role in Stimulus Generation |
| :--- | :--- | :--- |
| **`uvm_sequence_item`** | `uvm_object` | The **data payload** (`addr`, `data`, `burst`, `rand` constraints). Represents a single protocol transfer. |
| **`uvm_sequence #(REQ, RSP)`** | `uvm_object` | The **procedural generator** (`task body()`). Instantiates, randomizes, and feeds `uvm_sequence_item`s into a sequencer according to test scenarios (bursts, read-after-write, error sequences). |
| **`uvm_sequencer #(REQ, RSP)`** | `uvm_component` | The **traffic arbiter & router**. Accepts items from multiple concurrent sequences, arbitrates priority (`SEQ_ARB_FIFO`, `SEQ_ARB_WEIGHTED`, `SEQ_ARB_STRICT_FIFO`), and hands one `REQ` at a time to `uvm_driver` via `seq_item_export`. |

---

## 3. The 6-Step Sequence–Sequencer–Driver Handshake
Avoid opaque `` `uvm_do `` macros in production code—explicit `start_item()` / `finish_item()` gives you full control over late randomization and timing:

```systemverilog
class write_burst_seq extends uvm_sequence #(bus_txn);
  `uvm_object_utils(write_burst_seq)
  rand int unsigned num_beats = 4;

  function new(string name = "write_burst_seq");
    super.new(name);
  endfunction

  task body();
    bus_txn req;
    repeat (num_beats) begin
      // Step 1: Create transaction via UVM Factory (allows test overrides!)
      req = bus_txn::type_id::create("req");

      // Step 2: Request arbitration slot from sequencer (blocks until driver is ready)
      start_item(req);

      // Step 3: Late randomization AFTER driver is ready (reflects latest DUT state!)
      if (!req.randomize() with { is_write == 1; }) begin
        `uvm_fatal("RAND_FAIL", "Transaction randomization failed")
      end

      // Step 4: Send item to driver & block until driver calls item_done()
      finish_item(req);
    end
  endtask
endclass
```

### Why Randomize *Between* `start_item(req)` and `finish_item(req)`?
* `start_item(req)` blocks until the sequencer grants arbitration **and** the driver calls `get_next_item(req)`.
* Randomizing *after* `start_item(req)` returns ensures constraints reflect the **exact simulation state at the moment the driver is ready to execute** (late randomization), rather than stale state from 50 clock cycles earlier!

---

## 4. Sequencer Arbitration: `lock()` vs. `grab()` & Sequence Layering
When multiple sequences run concurrently on the same `uvm_sequencer` (e.g., background traffic + high-priority interrupt handler):
* **`lock(this)`:** Requests exclusive access to the sequencer by entering the **normal arbitration queue**. Once granted, no other sequence can send items until `unlock(this)` is called.
* **`grab(this)`:** Requests **immediate, preemptive** exclusive access by jumping to the **front** of the arbitration queue (ahead of waiting sequences), finishing only the current in-flight item before taking control until `ungrab(this)`.
* **Sequence Layering:** Higher-level sequences (`dma_transfer_seq`) call `sub_seq.start(m_sequencer, this)` to compose reusable atomic sequences (`reg_write_seq`, `poll_status_seq`) cleanly.
