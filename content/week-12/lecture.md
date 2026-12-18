---
week: 12
phase: "CH3: UVM CORE"
title: "UVM Sequencer-Driver Handshake & Sequence Layering"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Sequence & Sequencer Handshake"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Sequencer-Driver Handshake"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Sequences KnowHow"
    url: "https://doulos.com"
---

# Week 12: UVM Sequencer–Driver Handshake & Sequence Layering

## 1. The Exact 6-Step Sequencer–Driver Handshake
Interviewers frequently ask you to trace the exact blocking/unblocking order between a `uvm_sequence` and a `uvm_driver`:

1. **Sequence creates item:** `req = my_txn::type_id::create("req");`
2. **Sequence calls `start_item(req)`:** Registers with `uvm_sequencer` and **blocks** until the sequencer's arbitration queue grants access *and* the driver calls `get_next_item(req)` (or `get(req)`).
3. **Driver calls `seq_item_port.get_next_item(req)`:** Unblocks `start_item(req)` in the sequence.
4. **Sequence randomizes & calls `finish_item(req)`:** Late randomization occurs *right before* pin execution (capturing live DUT state!), then `finish_item(req)` **blocks** until the driver finishes driving the pins and calls `item_done()`.
5. **Driver executes pin-level protocol:** Drives `vif.drv_cb` signals until the bus transfer finishes.
6. **Driver calls `seq_item_port.item_done()`:** Unblocks `finish_item(req)` in the sequence so the sequence can proceed to the next transaction.

### Why `start_item` / `finish_item` Beats `` `uvm_do `` Macros
* **Late Randomization:** With `start_item(req)` -> `req.randomize() with {...}` -> `finish_item(req)`, randomization happens **after** the sequencer grants arbitration—guaranteeing constraints reflect the exact DUT state at the moment the driver is ready.
* **No Hidden Overhead:** `` `uvm_do `` macros obscure factory creation, randomization error handling, and response retrieval, making step-through debugging harder.

---

## 2. Pipelined Protocols & Response Handling (`put_response`)
In non-pipelined protocols (like APB), the driver can attach read data directly onto the `req` handle before calling `item_done()` (because `req` is passed by reference!). However, for **pipelined or out-of-order protocols** (like AXI4):
* **Using `get(req)` + `put(rsp)`:**
  * `seq_item_port.get(req)` combines `get_next_item()` + `item_done()` into a single call—unblocking `finish_item(req)` immediately so the sequence can issue the next pipelined address while earlier beats are still in flight.
  * When the response phase finishes later, the driver constructs `rsp`, copies transaction IDs via `rsp.set_id_info(req);`, and sends it back via `seq_item_port.put_response(rsp)` (or `item_done(rsp)`).
  * Inside the sequence, call `get_response(rsp)` (optionally filtered by `transaction_id`) to retrieve the matching response.
* **Response FIFO Overflow Trap:** `uvm_sequencer` has a default response queue depth of **8**! If a driver calls `put_response(rsp)` and the sequence never calls `get_response(rsp)`, UVM throws `UVM_ERROR: Response queue overflow`. Either call `get_response(rsp)` in the sequence or call `set_response_queue_depth(-1)` (unbounded) / avoid calling `put_response()` when not needed.

---

## 3. Sequencer Arbitration Modes & `lock()` vs. `grab()`
When multiple sequences run concurrently on the same `uvm_sequencer`, the sequencer arbitrates using `sqr.set_arbitration(...)`:
* `UVM_SEQ_ARB_FIFO` (Default): Strictly first-in, first-out request order.
* `UVM_SEQ_ARB_WEIGHTED` / `UVM_SEQ_ARB_RANDOM` / `UVM_SEQ_ARB_STRICT_FIFO` / `UVM_SEQ_ARB_STRICT_RANDOM`: Priority-based arbitration using `start_item(req, priority)`.

### `lock()` vs. `grab()` (Classic Interview Question!)
* **`lock(this)`:** Requests exclusive sequencer access **in normal arbitration order** (waits behind any already-queued sequence requests). Once granted, no other sequence can send items until `unlock(this)` is called.
* **`grab(this)`:** Cuts straight to the **front of the arbitration queue** (preempting waiting sequences immediately after the current active item finishes) until `ungrab(this)` is called. Ideal for high-priority Interrupt Service Routine (ISR) sequences!

---

## 4. Sequence Layering (Protocol Translation)
Complex SoC verification stacks high-level sequences on top of low-level bus sequences:
* **Example:** `ethernet_frame_seq` generates 1500-byte frames -> a **translation sequence** running on a `byte_sequencer` pulls each `eth_frame` via `up_sequencer.get_next_item(frame)`, fragments it into 64-byte AXI-Stream packets, and executes them via `start_item`/`finish_item` on the lower `axi_stream_sequencer`.
