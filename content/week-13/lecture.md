---
week: 13
phase: "CH3: UVM CORE"
title: "UVM TLM Ports, Analysis FIFOs & Scoreboard Architectures"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM TLM & Analysis Ports"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Scoreboard Design"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM TLM Connections KnowHow"
    url: "https://doulos.com"
---

# Week 13: UVM TLM Ports, Analysis FIFOs & Scoreboard Architectures

## 1. TLM Port Types: Blocking, Non-Blocking & Analysis Broadcast
Transaction-Level Modeling (TLM) decouples components by passing transaction objects through standardized interfaces rather than direct hierarchical calls:

| TLM Construct | Cardinality & Semantics | Primary DV Use Case |
| :--- | :--- | :--- |
| **`uvm_blocking_put_port` / `imp`** | 1-to-1; `put(txn)` is a **task** (can block/consume simulation time). | Producer-consumer pipelines where backpressure is required. |
| **`uvm_analysis_port #(T)`** | **1-to-Many (0..N)** broadcast; `write(T t)` is a **void function** (zero time, never blocks). | Monitor broadcasting observed transactions to scoreboards, coverage subscribers, and loggers simultaneously. |
| **`uvm_tlm_analysis_fifo #(T)`** | Unbounded FIFO with a built-in `analysis_export` (`write()`) and `blocking_get_export` (`get()`). | Buffering transactions between a zero-time `monitor.write()` and a scoreboard thread that consumes items asynchronously. |

### The Multiple-`write()` Collision Trap (`` `uvm_analysis_imp_decl ``)
If a scoreboard needs to receive transactions from **two** different monitors (e.g., `ingress_mon` and `egress_mon`), declaring two standard `uvm_analysis_imp #(pkt, my_sb)` ports causes a compile error because both call `my_sb.write(pkt)`!
* **Solution 1 (`uvm_analysis_imp_decl`):**
```systemverilog
  `uvm_analysis_imp_decl(_ingress)
  `uvm_analysis_imp_decl(_egress)

  class my_scoreboard extends uvm_scoreboard;
    uvm_analysis_imp_ingress #(pkt, my_scoreboard) ingress_imp;
    uvm_analysis_imp_egress  #(pkt, my_scoreboard) egress_imp;

    function void write_ingress(pkt tr); ... endfunction
    function void write_egress(pkt tr);  ... endfunction
  endclass
```
* **Solution 2 (`uvm_tlm_analysis_fifo`):** Instantiate two `uvm_tlm_analysis_fifo #(pkt)` members inside the scoreboard (`in_fifo`, `out_fifo`), connect the monitors directly to `in_fifo.analysis_export` and `out_fifo.analysis_export`, and pull from both FIFOs inside `run_phase` using `in_fifo.get(exp_tr)` and `out_fifo.get(act_tr)`.

---

## 2. In-Order vs. Out-of-Order (OoO) Scoreboard Design
* **In-Order Scoreboard:** Uses a simple queue (`pkt exp_q[$];`). Ingress pushes `exp_q.push_back(tr.clone())`; egress pops `exp_q.pop_front()` and calls `act.compare(exp)`.
* **Out-of-Order (OoO) Scoreboard (SoC / AXI / PCIe Standard):**
  * Uses an associative array of queues keyed by transaction ID/tag: `pkt exp_map[bit [7:0]][$];`.
  * **Always clone incoming transactions (`$cast(cloned, tr.clone())`)** before storing them in the scoreboard—monitors frequently reuse a single transaction handle across clock cycles!
  * **Never rely on `do_compare` alone if fields are misconfigured:** Implement explicit `do_compare(uvm_object rhs, uvm_comparer comparer)` calling `super.do_compare(rhs, comparer)` and checking every relevant field (`addr`, `data`, `resp`, `id`).

---

## 3. End-of-Test `check_phase` Hygiene (Catching Dropped Packets!)
A scoreboard that passes 100 packets and silently drops packet #101 will report **zero mismatches** if you don't check for leftover expected items at the end of the test!
```systemverilog
function void my_scoreboard::check_phase(uvm_phase phase);
  super.check_phase(phase);
  if (exp_map.num() != 0) begin
    `uvm_error("SB_LEFTOVER", $sformatf("Test ended with %0d pending IDs still unreceived!", exp_map.num()))
  end
  if (m_matches == 0) begin
    `uvm_error("SB_EMPTY", "Scoreboard verified 0 transactions—check stimulus or connections!")
  end
endfunction
```
