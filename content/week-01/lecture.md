---
week: 1
phase: "Phase 1: SystemVerilog Deep Dive"
title: "Data Types, Queues & Associative Arrays"
estimated_hours: 6
references:
  - label: "ChipVerify: SV Queues"
    url: "https://www.chipverify.com/systemverilog/systemverilog-queue"
  - label: "ChipVerify: Associative Arrays"
    url: "https://www.chipverify.com/systemverilog/systemverilog-associative-array"
  - label: "ChipVerify: Dynamic Arrays"
    url: "https://www.chipverify.com/systemverilog/systemverilog-dynamic-array"
  - label: "Python collections.deque"
    url: "https://docs.python.org/3/library/collections.html#collections.deque"
---

# Data Types, Queues & Associative Arrays

Verification code is software that happens to talk to hardware. Before you can build a reusable testbench, you need fluent control of SystemVerilog's data types — especially the **dynamic containers** that make scoreboards, reference models, and stimulus generators possible.

## 1. 2-State vs 4-State Types

| Type      | States     | Width   | Signed | Typical use                        |
| --------- | ---------- | ------- | ------ | ---------------------------------- |
| `logic`   | 0, 1, X, Z | user    | no     | RTL signals, interface wires       |
| `bit`     | 0, 1       | user    | no     | Testbench data, fast simulation    |
| `byte`    | 0, 1       | 8       | yes    | Byte-oriented payloads             |
| `int`     | 0, 1       | 32      | yes    | Loop counters, indices             |
| `integer` | 0, 1, X, Z | 32      | yes    | Legacy Verilog code                |
| `longint` | 0, 1       | 64      | yes    | Timestamps, large counters         |

> **Rule of thumb:** use `logic` anywhere you need to observe X/Z from the DUT; use 2-state types in pure testbench code. Assigning a 4-state value with X into a 2-state variable silently converts X → 0, which can **hide real bugs**.

```systemverilog
logic [7:0] dut_bus;   // can capture X from an uninitialised flop
bit   [7:0] tb_byte;   // X becomes 0 — careful!

initial begin
  dut_bus = 8'bx;
  tb_byte = dut_bus;           // tb_byte == 8'h00
  if ($isunknown(dut_bus))
    $error("DUT bus is driving X");
end
```

## 2. Fixed-Size Arrays: Packed vs Unpacked

- **Packed** dimensions (left of the name) form one contiguous vector — you can slice and do arithmetic on them.
- **Unpacked** dimensions (right of the name) are a collection of separate elements.

```systemverilog
bit [3:0][7:0] word;      // packed: 32-bit vector, 4 bytes
bit [7:0]      mem [256]; // unpacked: 256 separate bytes

initial begin
  word        = 32'hDEAD_BEEF;
  $display("byte 3 = %h", word[3]); // de
  mem[0]      = word[0];            // ef
end
```

## 3. Dynamic Arrays

Size is set at runtime with `new[]`. Ideal for packet payloads whose length is randomised.

```systemverilog
byte payload[];

initial begin
  payload = new[4];                 // 4 elements, all 0
  payload = '{8'h01, 8'h02, 8'h03, 8'h04};
  payload = new[8](payload);        // grow to 8, keep old contents
  $display("size=%0d", payload.size());
  payload.delete();                 // size becomes 0
end
```

## 4. Queues

A queue (`[$]`) is a variable-size, ordered collection with **O(1)** push/pop at both ends — the workhorse of scoreboards.

```systemverilog
int q[$];          // unbounded queue
int bq[$:15];      // bounded: max 16 entries

initial begin
  q.push_back(10);
  q.push_back(20);
  q.push_front(5);           // q = '{5, 10, 20}
  q.insert(1, 7);            // q = '{5, 7, 10, 20}
  $display("front=%0d", q.pop_front()); // 5
  $display("size=%0d", q.size());       // 3
  foreach (q[i]) $display("q[%0d]=%0d", i, q[i]);
end
```

**Scoreboard pattern** — expected transactions are pushed by the reference model, popped and compared when the monitor observes actual output:

```systemverilog
class simple_scoreboard;
  bit [31:0] expected_q[$];

  function void write_expected(bit [31:0] data);
    expected_q.push_back(data);
  endfunction

  function void write_actual(bit [31:0] data);
    bit [31:0] exp;
    if (expected_q.size() == 0) begin
      $error("Unexpected output %h", data);
      return;
    end
    exp = expected_q.pop_front();
    if (exp !== data) $error("MISMATCH exp=%h act=%h", exp, data);
  endfunction
endclass
```

## 5. Associative Arrays

Sparse storage indexed by any type. Memory is only allocated for entries that are written — perfect for modelling a 4 GB address space.

```systemverilog
bit [31:0] mem_model [bit [31:0]];   // index by 32-bit address
int        hit_count [string];        // index by string

initial begin
  mem_model[32'h1000_0000] = 32'hCAFE_F00D;
  hit_count["read"]++;

  if (mem_model.exists(32'h1000_0000))
    $display("found: %h", mem_model[32'h1000_0000]);

  foreach (hit_count[key])
    $display("%s -> %0d", key, hit_count[key]);

  $display("entries=%0d", mem_model.num());
end
```

Reading a non-existent key returns the type's default value (and many simulators print a warning) — always guard with `.exists()`.

## 6. Array Methods

SystemVerilog provides built-in reduction, locator and ordering methods:

```systemverilog
int d[] = '{9, 1, 8, 3, 4, 4};
int found[$];

initial begin
  $display("sum=%0d", d.sum());                 // 29
  found = d.find with (item > 3);               // '{9, 8, 4, 4}
  found = d.find_first_index with (item == 4);  // '{4}
  found = d.unique();                           // '{9, 1, 8, 3, 4}
  d.sort();                                     // '{1, 3, 4, 4, 8, 9}
  d.reverse();
end
```

## 7. Python Parallel

When you later automate with Python (cocotb, pyuvm), the mental mapping is direct:

| SystemVerilog         | Python                         |
| --------------------- | ------------------------------ |
| Dynamic array `[]`    | `list`                         |
| Queue `[$]`           | `collections.deque`            |
| Associative array     | `dict`                         |

```python
from collections import deque

expected = deque()
expected.append(0xCAFE)           # push_back
actual = 0xCAFE
assert expected.popleft() == actual  # pop_front + compare
```

## Key Takeaways

- Choose 4-state `logic` for DUT-facing signals, 2-state types for testbench-internal data.
- Queues are the default structure for in-order scoreboards.
- Associative arrays model sparse memories efficiently — always check `.exists()`.
- Array locator methods (`find`, `unique`, `sum`) replace hand-written loops and reduce bugs.
