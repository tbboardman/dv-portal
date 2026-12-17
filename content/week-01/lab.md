---
week: 1
phase: "Phase 1: SystemVerilog Deep Dive"
title: "Lab: Transaction Scoreboard with Queues"
estimated_hours: 4
---

# Lab: Transaction Scoreboard with Queues

**Platform:** [EDA Playground](https://www.edaplayground.com) — select *Aldec Riviera-PRO* or *Synopsys VCS*, language **SystemVerilog/Verilog**.

## Objective

Build a self-checking testbench around a simple 4-entry FIFO. Use a **queue** as the reference model and an **associative array** to collect per-opcode statistics.

## DUT (provided)

```systemverilog
module fifo4 #(parameter W = 8) (
  input  logic         clk, rst_n,
  input  logic         push, pop,
  input  logic [W-1:0] din,
  output logic [W-1:0] dout,
  output logic         full, empty
);
  logic [W-1:0] mem [4];
  logic [2:0]   count;
  logic [1:0]   wr_ptr, rd_ptr;

  assign full  = (count == 4);
  assign empty = (count == 0);
  assign dout  = mem[rd_ptr];

  always_ff @(posedge clk or negedge rst_n) begin
    if (!rst_n) begin
      count <= 0; wr_ptr <= 0; rd_ptr <= 0;
    end else begin
      if (push && !full) begin mem[wr_ptr] <= din; wr_ptr <= wr_ptr + 1; end
      if (pop && !empty) rd_ptr <= rd_ptr + 1;
      count <= count + (push && !full) - (pop && !empty);
    end
  end
endmodule
```

## Tasks

1. **Reference model** — maintain `byte model_q[$]`; on every accepted push call `push_back`, on every accepted pop compare `dout` against `pop_front()`.
2. **Stimulus** — drive 200 cycles of random `push`/`pop` with `$urandom_range`.
3. **Statistics** — count operations in `int stats[string]` with keys `"push"`, `"pop"`, `"push_full"`, `"pop_empty"`.
4. **Report** — at end of test, print each stats entry with `foreach` and a final `[STATUS: PASS]` / `[STATUS: FAIL]` line.

## Starter Testbench

```systemverilog
module tb;
  logic clk = 0, rst_n = 0, push, pop;
  logic [7:0] din, dout;
  logic full, empty;
  byte  model_q[$];
  int   stats[string];
  int   errors;

  fifo4 dut (.*);
  always #5 clk = ~clk;

  initial begin
    repeat (2) @(posedge clk);
    rst_n = 1;
    // TODO: stimulus + checking loop
    // TODO: report
    $finish;
  end
endmodule
```

## Stretch Goal

Write a tiny Python script that parses the simulator log and prints a summary of the `stats` lines:

```python
import re, sys

stats = {}
for line in open(sys.argv[1]):
    m = re.match(r"\s*(\w+)\s*->\s*(\d+)", line)
    if m:
        stats[m.group(1)] = int(m.group(2))
print(stats)
```

## Sign-off Checklist

- [ ] Testbench compiles with no warnings
- [ ] Scoreboard catches an injected bug (e.g. change `rd_ptr + 1` to `rd_ptr + 2`)
- [ ] Stats report printed with all four keys
- [ ] Final `[STATUS: PASS]` with the correct DUT
- [ ] (Stretch) Python log parser works
