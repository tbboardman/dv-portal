---
title: "SystemVerilog & UVM Field Reference"
---

# SystemVerilog & UVM Field Reference

Keep this page open beside lectures, homework, and labs. It focuses on the operations that show up most often in interview problems and verification code—not a replacement for the IEEE 1800 standard.

## Quick Mental Model

| Container / API | Best For | Important Behavior |
| :--- | :--- | :--- |
| `T q[$]` | FIFO, scoreboard ordering, work lists | Fast `push_back`/`pop_front`; use `size()` and `delete()` |
| `T assoc[KEY]` | Sparse lookup by ID, address, key, object handle | `exists`, `first`, `next`, `last`, `prev`; integer keys iterate numerically sorted |
| `T dyn[]` | Runtime-sized vectors | `size()`, `new[n]`, `delete()`; indexing is positional |
| `T fixed[N]` | Compile-time packed/unpacked arrays | No allocation; useful for bit vectors and register arrays |
| `T set[$]` or `bit seen[KEY]` | Membership/deduplication | Use queues for insertion-ordered sets; associative arrays for sparse keys |
| `uvm_event` | Cross-process notification | `wait_trigger`, `trigger`, `wait_on`, `reset` |
| `mailbox` | Blocking producer/consumer handoff | `put`, `get`, `try_put`, `try_get`, `num`, `peek` |
| `semaphore` | Resource ownership and mutual exclusion | `get`, `put`, `try_get`; keys release in FIFO order |

## Queues (`q[$]`)

```systemverilog
int q[$] = '{4, 1, 8};

q.push_back(9);      // Append -> {4,1,8,9}
q.push_front(0);     // Prepend -> {0,4,1,8,9}
first = q.pop_front(); // Remove and return 0
last  = q.pop_back();  // Remove and return 9
q.insert(1, 5);      // Insert before index
q.delete(1);         // Delete index 1
q.delete();          // Clear whole queue
n = q.size();
```

Common patterns:

```systemverilog
// FIFO scoreboard
exp_q.push_back(expected.clone());
actual = exp_q.pop_front();

// Unique insertion order
if (!(value inside {seen_q})) seen_q.push_back(value);

// Find and erase first matching item
foreach (q[i]) begin
  if (q[i] == target) begin
    q.delete(i);
    break;
  end
end
```

## Queue Array Methods

SystemVerilog queue methods return queues or values depending on the method:

```systemverilog
int q[$] = '{4, -2, 9, 1, 9};
int evens[$], rev[$], indexes[$];
int smallest, largest, total;

evens   = q.find(x) with (x % 2 == 0);      // All matches
rev     = q.find(x) with (x > 3);           // Filter
indexes = q.find_index(x) with (x == 9);    // Matching indices
smallest = q.min();
largest  = q.max();
total    = q.sum();
uniq     = q.unique();                      // First occurrence of each value
q.sort();                                  // Ascending
q.rsort();                                 // Descending
q.reverse();                               // Reverse order
q.shuffle();                               // Randomized order
```

Locator/ordering methods:

| Method | Returns | Typical Use |
| :--- | :--- | :--- |
| `find(x) with (expr)` | Queue of matching elements | Filter scoreboard packets |
| `find_index(x) with (expr)` | Queue of matching indices | Locate entries to delete/update |
| `find_first` / `find_last` | Single-element queue of first/last match | Oldest/newest matching item |
| `min()` / `max()` | Element value | Smallest/largest pending item |
| `sum()` / `product()` | Arithmetic result | Data totals or checksums |
| `unique()` | Queue with duplicates removed | Preserve first-seen distinct values |
| `sort()` / `rsort()` | Reordered queue | Ordering pending transactions |

## Associative Arrays (`assoc[key]`)

```systemverilog
typedef bit [7:0] tag_t;
packet_t pending[tag_t][$];       // tag -> queue of packets
packet_t tr;
tag_t key = 8'h05;

pending[key].push_back(tr);
if (pending.exists(key)) begin
  n = pending[key].size();
  if (pending[key].size() == 0) pending.delete(key);
end

if (pending.first(key)) do begin
  tr = pending[key].pop_front();
end while (pending.next(key));

n = pending.num();
pending.delete(key);   // Remove one key
pending.delete();      // Remove all keys
```

Useful iterator order:

```systemverilog
int ids[int];
int first_id, idx = -1;

if (ids.first(idx)) first_id = idx;          // Smallest key for int indices
if (ids.last(idx))  last_id  = idx;          // Largest key
if (ids.next(idx))  next_id  = idx;          // Next key after current idx
if (ids.prev(idx))  prev_id  = idx;          // Prior key before current idx
```

Interview reminders:

- Integer associative-array indices iterate in numerically sorted order.
- `first()` and `next()` are common ways to inspect the oldest or next pending key.
- Associative-array iteration is deterministic for integer/string keys; do not assume it for class-handle keys.
- `$cast(copy, tr.clone())` before storing transaction handles in scoreboards.

## Dynamic, Packed & Multi-Dimensional Arrays

```systemverilog
int dyn[];
dyn = new[16];             // Allocate
dyn = new[16](dyn);        // Resize and preserve old values
dyn.delete();

logic [7:0] byte_q[$];     // Queue of bytes
logic [15:0] packed_v;     // Packed vector
int rows[4][8];            // Fixed 2D unpacked array
int tagged[int][$];        // Assoc array of queues
int by_tag[tag_t][$];
```

Aggregation and reduction:

```systemverilog
logic [15:0] x = 16'b0000_0111_1100_0000;

ones  = $countones(x);
any   = |x;
all   = &x;
least = $countbits(x, 1'b1); // Same style for '0', 'x', 'z'
pos   = $ffs(x);             // First set bit (tool support varies)
msb   = $clog2(16);
```

For contiguous-run constraints:

```systemverilog
class run_t;
  rand logic [15:0] mask;
  rand int unsigned size, s_gap;

  constraint c_run {
    size inside {[1:16]};
    s_gap inside {[0:16-size]};
    mask == ((16'hFFFF >> (16 - size)) << s_gap);
  }
endclass
```

## Strings

```systemverilog
string s = "AXI_ERR";
s.len();                   // Length
s.toupper(); s.tolower();
s.substr(0, 2);            // "AXI"
s.getc(0);                 // ASCII code
s.putc(0, "x");            // Replace char
if (s != "") $display(s);
$sformatf("%s_%0d", s, id); // Formatted string without immediate print
```

## File I/O & Text Parsing

```systemverilog
int fd;
string line;

fd = $fopen("results.csv", "w");
if (!fd) $fatal(1, "open failed");
$fdisplay(fd, "%0d,%h,%s", seed, addr, status);
$fclose(fd);

fd = $fopen("trace.log", "r");
while ($fgets(line, fd)) begin
  // Parse with $sscanf / string methods / DPI-Python tooling.
end
$fclose(fd);
```

Common formatting/display calls:

```systemverilog
$display  ("INFO %0t", $time);      // Print + newline
$write    ("partial");              // Print without newline
$displayh ("hex=%h", value);
$sformatf ("msg=%0d", code);        // Return formatted string
$time, $realtime, $stime            // Simulation times
$finish, $stop, $exit
$fatal, $error, $warning, $info
```

## Randomization Helpers

```systemverilog
obj.randomize() with { addr inside {[32'h1000:32'h1FFF]}; };
std::randomize(value);
$urandom(seed);                    // Per-process seeded random source
$urandom_range(max, min);           // Inclusive range
randcase ... endcase               // Weighted choices
dist { low := 8, mid :/ 80, high := 12 };
```

Constraint idioms:

```systemverilog
constraint c_basic {
  burst inside {FIXED, INCR, WRAP};
  len inside {[1:16]};
  (burst == WRAP) -> len inside {2,4,8,16};
  addr % (1 << size) == 0;
  foreach (payload[i]) payload[i] != 8'hFF;
}
```

## Concurrency & IPC

```systemverilog
fork
  driver_thread();
  monitor_thread();
join_any        // join, join_any, join_none

disable fork;   // Kill children spawned by this process
process::self().kill();

mailbox #(txn) mbx = new();
semaphore key = new(1);
key.get(); work(); key.put();
```

Use named blocks carefully: `disable thread_B;` targets the named block, while `process p = process::self(); p.kill();` targets the specific process instance.

## UVM Factory & Registration Macros

```systemverilog
`uvm_object_utils(my_txn)
`uvm_component_utils(my_driver)
`uvm_object_param_utils(my_txn #(WIDTH))
`uvm_component_param_utils(my_env #(WIDTH))

my_txn::type_id::create("tr");
base_t::type_id::set_type_override(ext_t::get_type());
base_t::type_id::set_inst_override(ext_t::get_type(), "env.agent.*");
factory.print();
```

## UVM Reporting Macros

```systemverilog
`uvm_info   ("ID", "message", UVM_MEDIUM)
`uvm_warning("ID", "message")
`uvm_error  ("ID", "message")
`uvm_fatal  ("ID", "message")
```

Verbosity control:

```systemverilog
set_report_verbosity_level(UVM_HIGH);
set_report_id_verbosity("MY_TAG", UVM_DEBUG);
set_report_severity_action(UVM_ERROR, UVM_COUNT | UVM_DISPLAY);
```

Field automation (prefer explicit `do_*` for clarity in interviews):

```systemverilog
`uvm_field_int (data,  UVM_DEFAULT)
`uvm_field_enum(type_e, kind, UVM_DEFAULT)
`uvm_field_queue_int(bytes, UVM_DEFAULT)
`uvm_field_object(cfg, UVM_DEFAULT)
```

## UVM Sequences & Handshake Macros

```systemverilog
start_item(req); req.randomize() with {...}; finish_item(req);
seq.start(sqr, parent_seq);
get_response(rsp);
sqr.lock(this); sqr.unlock(this);
sqr.grab(this); sqr.ungrab(this);
```

Common convenience macros (usually avoided in interview production code because they hide handshakes):

```systemverilog
`uvm_do(req)
`uvm_do_with(req, { addr == 32'h1000; })
`uvm_do_on(req, sqr)
`uvm_do_pri(req, 100)
```

## UVM TLM & Callback Macros

```systemverilog
uvm_analysis_port #(txn) ap;
uvm_analysis_imp  #(txn, consumer) imp;
uvm_tlm_analysis_fifo #(txn) fifo;

`uvm_analysis_imp_decl(_in)
`uvm_analysis_imp_decl(_out)

`uvm_register_cb(driver_t, cb_t)
`uvm_do_callbacks(driver_t, cb_t, method(this, tr))
uvm_callbacks#(driver_t, cb_t)::add(drv, cb_inst);
```

Scoreboard patterns:

```systemverilog
function void write_in(txn tr);
  txn copy;
  $cast(copy, tr.clone());
  exp_map[tr.id].push_back(copy);
endfunction
```

## UVM Config & Register Access

```systemverilog
uvm_config_db#(virtual bus_if)::set(null, "uvm_test_top.env.*", "vif", vif);
uvm_config_db#(cfg_t)::set(this, "env.agent", "cfg", cfg);

uvm_config_db#(cfg_t)::get(this, "", "cfg", cfg);
+UVM_CONFIG_DB_TRACE
+UVM_OBJECTION_TRACE
+UVM_TESTNAME=test_name
```

RAL calls:

```systemverilog
reg_model.CTRL.write(status, 32'h1);
reg_model.CTRL.read(status, value, UVM_FRONTDOOR);
reg_model.CTRL.mirror(status, UVM_CHECK);
reg_model.CTRL.poke(status, 32'hDEADBEEF);
reg_model.CTRL.peek(status, value);
reg_model.update(status);
reg.get_mirrored_value();
```

## Objection Pattern

```systemverilog
task test::run_phase(uvm_phase phase);
  phase.raise_objection(this, "start");
  vseq.start(null);
  phase.phase_done.set_drain_time(this, 200ns);
  phase.drop_objection(this, "done");
endtask
```

## Python DV Helpers

```python
from collections import Counter, defaultdict
from pathlib import Path

# Character/field frequency
counts = Counter(ch.lower() for ch in text if ch.isalnum())
first, second = counts.most_common(2)

# Bucket by first error signature
buckets = defaultdict(list)

# Stream large logs in O(1) memory
with Path("sim.log").open("r", errors="replace") as f:
    for line in f:
        pass
```

## Official References

- [IEEE SystemVerilog LRM / Accellera UVM](https://www.accellera.org/downloads/ieee)
- [SystemVerilog Standard 1800-2017 (IEEE)](https://standards.ieee.org/ieee/1800/6700/)
- [UVM Reference Implementation (Accellera)](https://www.accellera.org/downloads/standards/uvm)
- [Python Standard Library](https://docs.python.org/3/library/)
