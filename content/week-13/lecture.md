---
week: 13
phase: "CH3: UVM CORE"
title: "TLM Overview & Driver / Monitor / Scoreboard Transaction Handling"
estimated_hours: 6
references:
  - label: "Verification Guide: UVM TLM Tutorial"
    url: "https://verificationguide.com"
  - label: "Verification Guide: UVM Driver Methods & Example"
    url: "https://verificationguide.com"
  - label: "Verification Guide: UVM Monitor Example"
    url: "https://verificationguide.com"
  - label: "Verification Guide: UVM Scoreboard Example"
    url: "https://verificationguide.com"
---

# Week 13: TLM Overview & Driver / Monitor / Scoreboard Transaction Handling

## 1. TLM Ports, Exports & Analysis Infrastructure (Concise Overview)
In UVM, **Transaction-Level Modeling (TLM)** passes whole `uvm_sequence_item` handles between components instead of individual wires:
* **`port` -> `export` -> `imp`:**
  * **`port` (Initiator):** Calls the interface method (e.g., `drv.seq_item_port.get_next_item(req)`).
  * **`export` (Hierarchical Pass-Through):** Exposes a child's `imp` up through a container boundary (e.g., `agent` exposing a sub-component's port).
  * **`imp` (Implementation):** Defines the actual task/function executed when the port calls it (terminated with `imp`).
* **Why Modern UVM Standardizes on `uvm_analysis_port` + `uvm_tlm_analysis_fifo`:**
  * Rather than hand-wiring custom point-to-point `blocking_put_port` / `get_port` pairs everywhere, monitors expose a **1-to-many non-blocking `uvm_analysis_port #(T)`** (`ap.write(tr)`).
  * Consumers either implement `uvm_analysis_imp` (for zero-time `write()` callbacks) or instantiate **`uvm_tlm_analysis_fifo #(T)`** (which exposes `analysis_export` to the monitor and lets the scoreboard pull items asynchronously with `fifo.get(tr)`).

---

## 2. Driver Transaction Handling (`uvm_driver #(REQ, RSP)`)
`uvm_driver` comes with a built-in `seq_item_port` and pre-declared `REQ req` / `RSP rsp` handles:

| Driver Method | Blocking? | What It Does & When to Use It |
| :--- | :--- | :--- |
| **`seq_item_port.get_next_item(req)`** | **Blocking** | Waits until a sequence item is available, fetches `req` (keeping it in the sequencer queue), and waits for `item_done()`. **Most common standard pattern.** |
| **`seq_item_port.try_next_item(req)`** | **Non-Blocking** | Immediately sets `req = null` if no item is waiting (useful for driving idle/NOP bus cycles when no sequence is active). |
| **`seq_item_port.item_done([rsp])`** | **Non-Blocking** | Signals the sequencer that `req` is complete, unblocking `finish_item(req)` in the sequence. Optionally passes `rsp` back. |
| **`seq_item_port.get(req)` + `put(rsp)`** | `get`: Blocking / `put`: Non-Blocking | `get(req)` immediately pops `req` (unblocking `finish_item(req)` *before* pins finish wiggling!), allowing **pipelined / out-of-order drivers** to accept multiple requests and return `rsp` items later via `put(rsp)`. |

```systemverilog
virtual task run_phase(uvm_phase phase);
  forever begin
    seq_item_port.get_next_item(req); // 1. Grab next transaction from sequencer
    drive_transfer(req);              // 2. Wiggle DUT pins via vif.driver_cb
    seq_item_port.item_done();        // 3. Release sequence's finish_item(req)
  end
endtask
```
* **Read-Data Return Shortcut:** For simple single-beat buses, the driver can update `req.rdata = vif.driver_cb.rdata;` right before `seq_item_port.item_done();`—because `req` is a class handle shared with the sequence, the sequence immediately sees `req.rdata` after `finish_item(req)` returns!

---

## 3. Monitor Transaction Handling (`uvm_monitor`)
A monitor is **strictly passive**—it samples pins via `vif.monitor_cb`, builds a transaction, and broadcasts it via `item_collected_port.write(tr)`:

```systemverilog
virtual task run_phase(uvm_phase phase);
  mem_txn tr;
  forever begin
    @(vif.monitor_cb);
    if (vif.monitor_cb.valid && vif.monitor_cb.ready) begin
      tr = mem_txn::type_id::create("tr"); // Allocate fresh object per transfer!
      tr.wr    = vif.monitor_cb.wr;
      tr.addr  = vif.monitor_cb.addr;
      tr.wdata = vif.monitor_cb.wdata;
      tr.rdata = vif.monitor_cb.rdata;
      item_collected_port.write(tr);     // Broadcast to scoreboard & coverage
    end
  end
endtask
```
* **Critical Shallow-Copy / Handle-Reuse Bug:** Never allocate `tr = new()` **once** outside the `forever` loop and overwrite its fields every cycle! Because `ap.write(tr)` passes a **handle** (pointer), overwriting the same object corrupts every previously queued entry in the scoreboard. Either create a fresh `tr` inside the loop **or** clone it (`$cast(tr_clone, tr.clone())`) before queuing!

---

## 4. Scoreboard Queuing, Matching & `check_phase` Hygiene
* **Handling Multiple Input Streams (`uvm_tlm_analysis_fifo` vs. `` `uvm_analysis_imp_decl ``):**
  * When a scoreboard receives transactions from two monitors (e.g., `ingress_mon` and `egress_mon`), instantiate two `uvm_tlm_analysis_fifo #(pkt_txn)` components (`ing_fifo`, `egr_fifo`) or declare two write functions via `` `uvm_analysis_imp_decl(_ing) `` and `` `uvm_analysis_imp_decl(_egr) ``.
* **In-Order vs. Out-of-Order Queuing:**
  * **In-Order FIFO DUT:** Push predicted items into a SystemVerilog queue (`pkt_txn exp_q[$];`) and pop `exp_q.pop_front()` when `egr_mon` delivers an output.
  * **Out-of-Order / Multi-ID DUT:** Store predicted items in an associative array of queues indexed by transaction ID (`pkt_txn exp_by_id[bit [3:0]][$];`).
* **Mandatory `check_phase` Invariant:** Always assert `exp_q.size() == 0` (and `checked_count > 0`) inside `scoreboard::check_phase()` so silently dropped packets never result in a false pass!
