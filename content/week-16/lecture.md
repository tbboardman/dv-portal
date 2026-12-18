---
week: 16
phase: "CH4: ADV UVM + PY"
title: "UVM Callbacks, Report Catchers & Heartbeat Watchdogs"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Callbacks & Report Catcher"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Callbacks"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Callbacks & Reporting KnowHow"
    url: "https://doulos.com"
---

# Week 16: UVM Callbacks, Report Catchers & Heartbeat Watchdogs

## 1. UVM Callbacks vs. Factory Overrides (Key Architectural Trade-Off)
Both factory overrides and UVM callbacks let you modify testbench behavior without editing VIP source files, but they solve fundamentally different problems:

| Dimension | Factory Override (`set_type/inst_override`) | UVM Callback (`uvm_callback`) |
| :--- | :--- | :--- |
| **Mechanism** | Replaces the **entire class** with a derived class at `build_phase`. | Hooks modular `pre_*` / `post_*` methods into **pre-planned hook points** inside an existing component. |
| **Composability** | **Single inheritance only:** Two independent features cannot override the same driver simultaneously unless manually merged into a third subclass. | **Stackable (0..N callbacks):** Multiple callbacks (e.g., CRC corruptor + delay jitter + protocol tracer) attach to the **same** driver instance concurrently! |
| **Dynamic Toggle** | Fixed once constructed in `build_phase`. | Can be added (`add()`) or removed (`delete()`) dynamically during `run_phase`. |
| **Limitation** | Works on any factory-created class out of the box. | Only works where the VIP author explicitly placed `` `uvm_do_callbacks `` hooks. |

### 4-Step UVM Callback Implementation
```systemverilog
// 1. Define Callback Base Class with virtual hook methods
class drv_cb extends uvm_callback;
  `uvm_object_utils(drv_cb)
  function new(string name = "drv_cb"); super.new(name); endfunction
  virtual task pre_drive(my_driver drv, my_txn tr); endtask
endclass

// 2. Register callback type & invoke hook inside Driver
class my_driver extends uvm_driver #(my_txn);
  `uvm_component_utils(my_driver)
  `uvm_register_cb(my_driver, drv_cb) // Crucial macro!

  task drive_txn(my_txn tr);
    `uvm_do_callbacks(my_driver, drv_cb, pre_drive(this, tr))
    // ... drive pins ...
  endtask
endclass

// 3. Extend callback in test library & attach in test::connect_phase (or end_of_elaboration_phase)
class err_inject_cb extends drv_cb;
  `uvm_object_utils(err_inject_cb)
  virtual task pre_drive(my_driver drv, my_txn tr);
    tr.crc ^= 8'hFF; // Corrupt CRC right before pin driving!
  endtask
endclass

// In test::connect_phase:
uvm_callbacks#(my_driver, drv_cb)::add(env.agent.drv, my_err_cb);
```

---

## 2. `uvm_report_catcher` (Error Demotion & Expected-Error Checking)
In negative/error-injection tests, your DUT or VIP will intentionally emit a `UVM_ERROR` (e.g., `"CRC_ERR: Checksum mismatch"`). If you leave that `UVM_ERROR` uncaught, the regression marks the test as **FAILED**—and if you simply disable errors globally (`set_report_severity_override`), a test where the DUT *failed to detect* the injected error would falsely pass!

* **The Solution (`uvm_report_catcher`):** Intercepts messages matching a specific ID/severity, counts them, and returns `CAUGHT` (suppressing the error) or `THROW` (letting it propagate):
```systemverilog
class expected_crc_catcher extends uvm_report_catcher;
  int unsigned caught_count = 0;

  virtual function action_e catch();
    if (get_severity() == UVM_ERROR && get_id() == "CRC_ERR") begin
      caught_count++;
      set_severity(UVM_INFO); // Demote expected error to UVM_INFO for visibility
      return THROW;           // Re-throw as UVM_INFO (or return CAUGHT to silence completely)
    end
    return THROW;
  endfunction
endclass
```
* **Golden Rule:** Always check `catcher.caught_count == expected_errors` inside `test::check_phase()` so the test **fails** if the expected error never occurred!

---

## 3. Liveness Detection with `uvm_heartbeat`
When a DUT deadlocks mid-simulation, a naive `10ms` testbench timeout wastes millions of idle cycles before failing. `uvm_heartbeat` monitors active components (driver, monitor, scoreboard) over a rolling window and triggers `UVM_FATAL` immediately if all monitored components go silent:
```systemverilog
uvm_heartbeat hb;
uvm_event     hb_event;
uvm_component comps[$];

// In env::connect_phase / run_phase:
hb_event = new("hb_event");
hb = new("hb", this, phase.phase_done);
comps = '{agent.drv, agent.mon, sb};
hb.set_mode(UVM_ANY_ACTIVE); // At least ONE component must raise/drop hb_event per window
hb.set_heartbeat(hb_event, comps);
```
