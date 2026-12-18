---
week: 15
phase: "CH4: ADV UVM + PY"
title: "UVM Register Abstraction Layer (RAL)"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Register Model (RAL) & Adapter"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM RAL Architecture"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Register Layer KnowHow"
    url: "https://doulos.com"
---

# Week 15: UVM Register Abstraction Layer (RAL)

## 1. RAL Hierarchy & Mirror vs. Desired Values
UVM RAL decouples register-level stimulus (`reg_model.CTRL.write(status, 32'h1)`) from the underlying physical bus protocol (APB, AXI-Lite, Wishbone):
* **Structural Hierarchy:** `uvm_reg_block` -> `uvm_reg_map` (address map + bus width + endianness) -> `uvm_reg` (or `uvm_mem`) -> `uvm_reg_field` (bit offset, width, access policy: `"RW"`, `"RO"`, `"W1C"`, `"WO"`, `"RC"`, volatile flag, reset value).
* **Desired Value vs. Mirrored Value:**
  * **Desired Value (`set()`):** The value you *want* to write into the hardware register next (updated locally without bus traffic; pushed via `reg_model.update(status)`).
  * **Mirrored Value (`get_mirrored_value()`):** RAL's best prediction of what is **currently inside the actual RTL register**, automatically updated according to each field's access policy (`"RW"`, `"W1C"`, `"RO"`, etc.).

---

## 2. Integrating RAL: `uvm_reg_adapter` & Explicit `uvm_reg_predictor`
Interviewers frequently ask *"How do you connect a RAL model to an agent, and why is explicit prediction preferred over auto-prediction?"*

```systemverilog
class apb_reg_adapter extends uvm_reg_adapter;
  `uvm_object_utils(apb_reg_adapter)

  function new(string name = "apb_reg_adapter");
    super.new(name);
    supports_byte_enables = 0; // Set 1 if bus has byte strobes (e.g., AXI-Lite wstrb)
    provides_responses    = 0; // Set 1 if driver calls put_response(rsp) separately
  endfunction

  // RAL generic op -> Concrete bus sequence_item
  virtual function uvm_sequence_item reg2bus(const ref uvm_reg_bus_op rw);
    apb_txn tx = apb_txn::type_id::create("tx");
    tx.is_write = (rw.kind == UVM_WRITE);
    tx.addr     = rw.addr;
    tx.data     = rw.data;
    return tx;
  endfunction

  // Concrete bus sequence_item -> RAL generic op
  virtual function void bus2reg(uvm_sequence_item bus_item, ref uvm_reg_bus_op rw);
    apb_txn tx;
    if (!$cast(tx, bus_item)) `uvm_fatal("CAST", "bus_item is not apb_txn")
    rw.kind   = tx.is_write ? UVM_WRITE : UVM_READ;
    rw.addr   = tx.addr;
    rw.data   = tx.data;
    rw.status = tx.slverr ? UVM_NOT_OK : UVM_IS_OK;
  endfunction
endclass
```

### Auto-Prediction vs. Explicit Prediction (Classic Interview Question!)
* **Auto-Prediction (`reg_map.set_auto_predict(1)`):** RAL updates its mirror only when RAL's own `read()`/`write()` sequences complete. **Flaw:** If an external master (like a CPU core or DMA engine) writes to the register over the bus without going through RAL, RAL's mirror becomes stale!
* **Explicit Prediction (`uvm_reg_predictor #(apb_txn)`):** Connects directly to the **bus monitor's `analysis_port`**. Every observed bus transaction passes through `adapter.bus2reg()` and updates the RAL mirror regardless of who initiated the bus transfer—and works even when the agent is `UVM_PASSIVE`!

---

## 3. Frontdoor vs. Backdoor Access (`UVM_FRONTDOOR` vs. `UVM_BACKDOOR`)

| Attribute | Frontdoor (`UVM_FRONTDOOR`) | Backdoor (`UVM_BACKDOOR`) |
| :--- | :--- | :--- |
| **Mechanism** | Executes real bus cycles through `uvm_reg_adapter` -> `sequencer` -> `driver` -> DUT pins. | Uses DPI/VPI/HDL hierarchical paths (`add_hdl_path_slice`) to read/deposit RTL flops directly. |
| **Simulation Time** | Consumes bus clock cycles. | **Zero simulation time (`0ns`)**—bypasses bus protocol entirely. |
| **What It Verifies** | Address decoding, bus protocol, wait states, access policies (`RO`, `W1C`), side effects. | Register storage flops and HDL path connectivity without bus traffic. |
| **Corner-Case Use** | Normal configuration, protocol error checks, access-policy tests. | Fast initialization of large register files/memories, forcing error/overflow flags (`poke()`), or verifying frontdoor writes actually landed (`write(FRONTDOOR)` -> `peek(BACKDOOR)`). |

* **`write()`/`read()` vs. `poke()`/`peek()`:**
  * `write()` / `read()` obey the field's access policy (e.g., `write()` on a `"RO"` field does not change the mirror; `read()` on a `"RC"` clear-on-read field clears the mirror to `0`).
  * `poke()` / `peek()` are **backdoor-only** raw deposit/sample operations that **ignore** access policies (e.g., `poke()` can force a `"RO"` hardware status register to `1` to test interrupt triggering!).

---

## 4. Built-In UVM RAL Sequences
Always run these standard sanity sequences early in bring-up before writing custom register tests:
* **`uvm_reg_hw_reset_seq`:** Reads every register right after reset and verifies it matches the configured reset value (skipping `"WO"` or `volatile` fields).
* **`uvm_reg_bit_bash_seq`:** Walks `1`s and `0`s across every bit of every register to verify `"RW"` storage, `"RO"` immutability, and `"W1C"` clear-on-write behavior.
* **`uvm_reg_access_seq`:** Writes via `UVM_FRONTDOOR` and reads back via `UVM_BACKDOOR` (and vice versa) to verify address decoding and HDL backdoor paths simultaneously.
