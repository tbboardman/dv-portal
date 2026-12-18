---
week: 7
phase: "CH2: SVA + COVERAGE"
title: "Advanced SVA: Local Variables, Bind & Formal Properties"
estimated_hours: 6
references:
  - label: "ChipVerify: SVA Local Variables & Bind"
    url: "https://chipverify.com"
  - label: "Verification Guide: SVA Tutorial"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog Assertions KnowHow"
    url: "https://doulos.com"
---

# Week 7: Advanced SVA: Local Variables, `bind` & Formal Properties

## 1. Local Variables Inside SVA Properties
In pipelined designs, data enters on cycle N and exits K cycles later. Using global testbench variables inside assertions breaks when multiple transactions overlap in flight—because every overlapping thread gets its own isolated copy of **property local variables**:

```systemverilog
// Verify a 3-cycle pipeline transforms input data as (in_data + 1)
property p_pipe_transform;
  logic [31:0] captured_data; // Local variable per evaluation thread!
  @(posedge clk) disable iff (!rst_n)
  (valid_in, captured_data = data_in) |-> ##3 (valid_out && (data_out == captured_data + 32'd1));
endproperty
```
* **Syntax Rule:** Local variable assignments attach to a sequence match item inside parentheses: `(expr, local_var = rhs, another_var = rhs2)`.
* **Flow-Out Rules (Interview Trap):** If you branch with `or` / `and` inside a sequence, a local variable can only be read *after* the branch if it was assigned on **every** branch (`or`) or only **one** branch (`and`).

---

## 2. Non-Intrusive RTL Checking with `bind`
Commercial teams never edit synthesis RTL files just to add assertions. Instead, you write a standalone `checker` or `module` containing your SVA and attach it to the DUT hierarchy using `bind`:

```systemverilog
// 1. Standalone SVA module (can inspect internal DUT signals cleanly)
module fifo_sva #(parameter int DEPTH = 16, parameter int WIDTH = 32) (
  input logic             clk,
  input logic             rst_n,
  input logic             wr_en,
  input logic             rd_en,
  input logic             full,
  input logic             empty,
  input logic [$clog2(DEPTH):0] count // Bound directly to internal RTL counter!
);
  a_full_flag:  assert property (@(posedge clk) disable iff (!rst_n) full  == (count == DEPTH));
  a_empty_flag: assert property (@(posedge clk) disable iff (!rst_n) empty == (count == 0));
endmodule

// 2. Bind statement in tb_top (binds to EVERY instance of fifo_rtl, or a single hierarchical path)
bind fifo_rtl fifo_sva #(.DEPTH(DEPTH), .WIDTH(WIDTH)) u_fifo_sva (
  .clk   (clk),
  .rst_n (rst_n),
  .wr_en (wr_en),
  .rd_en (rd_en),
  .full  (full),
  .empty (empty),
  .count (r_count) // Connects directly to internal signal 'r_count' inside fifo_rtl!
);
```
* **Target-by-Module vs. Target-by-Instance:**
  * `bind fifo_rtl fifo_sva ...` attaches to **all** instances of `fifo_rtl` across the entire chip.
  * `bind tb_top.u_dut.u_rx_fifo fifo_sva ...` attaches to **only that specific instance**.

---

## 3. Sequence Composition Operators (`throughout`, `within`, `intersect`)

| Operator | Semantics | Typical Protocol Check |
| :--- | :--- | :--- |
| `expr throughout seq` | Boolean `expr` must remain true on **every single cycle** from the start to the end of `seq` | `!abort throughout (req ##1 ack[->1])` |
| `seq1 within seq2` | `seq1` starts at or after `seq2` starts, and finishes at or before `seq2` finishes | `data_valid within (cs_n == 0 [*4:16])` |
| `seq1 intersect seq2` | Both `seq1` and `seq2` start on the **exact same cycle** and finish on the **exact same cycle** | `(valid[*4]) intersect (ready[->4])` |
| `seq1 and seq2` | Both start on the same cycle, but may finish on different cycles | `(req ##1 gnt) and (req ##[1:5] done)` |

---

## 4. Formal-Friendly SVA (`assert`, `assume`, `cover` & `strong`/`weak`)
Even if you aren't a dedicated formal engineer, mid-level DV interviews frequently ask how formal verification uses SVA:
* **`assert property`:** Proves the property holds for **all** reachable states of the DUT.
* **`assume property`:** Constrains the **environment/inputs** (e.g., `assume property (@(posedge clk) !(wr_en && full));` tells the formal tool never to drive `wr_en` when `full` is high).
* **`cover property`:** Proves a scenario is **reachable** (witness trace) and prevents over-constrained `assume` statements from killing legal behavior.
* **`strong(...)` vs. `weak(...)`:**
  * In IEEE 1800-2009+, properties inside `assert property` default to **`weak`**—meaning if simulation ends while `req |=> ##[1:10] ack` is still waiting for `ack`, it does **not** report a failure at `$finish`.
  * Wrapping in `strong(##[1:10] ack)` forces the property to **fail** if the consequent has not completed before the end of simulation!
