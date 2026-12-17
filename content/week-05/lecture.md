---
week: 5
phase: "CH1: SV DEEP DIVE"
title: "IPC: Fork/Join, Mailboxes & Semaphores"
estimated_hours: 6
references:
  - label: "ChipVerify: SV Threads, Mailboxes & Semaphores"
    url: "https://chipverify.com"
  - label: "Verification Guide: Fork-Join & Process Control"
    url: "https://verificationguide.com"
  - label: "Doulos: SystemVerilog KnowHow"
    url: "https://doulos.com"
---

# Week 5: IPC: Fork/Join, Mailboxes & Semaphores

## 1. `fork...join`, `join_any` & `join_none`
* **`fork ... join`:** Parent thread blocks until **all** spawned child threads complete.
* **`fork ... join_any`:** Parent thread blocks until **any one** child thread completes, then continues while the remaining child threads keep running in the background.
* **`fork ... join_none`:** Parent thread does **not** block at all—it immediately continues executing while spawned child threads start on the next scheduling suspension point (`#0`, `@`, `wait`).

### Classic Loop Closure Bug (`automatic` Variables)
Spawning threads inside a `for` loop without capturing the loop index in a local `automatic` variable is one of the most common interview coding bugs:
```systemverilog
// BUG: All 4 threads share the single static loop variable 'i' (which equals 4 when they run!)
for (int i = 0; i < 4; i++) begin
  fork
    $display("Thread %0d", i); // Prints 4, 4, 4, 4!
  join_none
end

// FIX: Capture 'i' into a per-iteration automatic variable inside the loop
for (int i = 0; i < 4; i++) begin
  automatic int idx = i;
  fork
    $display("Thread %0d", idx); // Prints 0, 1, 2, 3
  join_none
end
```

---

## 2. Process Control: `disable fork`, `wait fork` & `process` Class
* **`wait fork`:** Blocks the parent thread until **all** active child threads spawned by the current parent process have finished.
* **`disable fork` (Dangerous Trap!):** Terminates **every** active child process spawned by the calling parent thread—not just the most recent `fork` block!
```systemverilog
  // SAFER PATTERN: Isolate 'disable fork' inside a wrapper fork...join block
  // so earlier background threads (like a monitor) are NOT accidentally killed!
  fork begin : timeout_guard
    fork
      wait_for_ack();
      begin
        #1000ns;
        $error("Timeout waiting for ACK");
      end
    join_any
    disable fork; // Only kills the loser inside timeout_guard!
  end join
```
* **Fine-Grained Control with `process` Handle:** When an interview asks *"Launch 4 threads A, B, C, D; if any one finishes, kill ONLY thread B and wait for the rest"*, use `process` handles (`process::self()`, `p_b.kill()`, `p_b.status()`):
```systemverilog
  process p_b;
  fork
    thread_a();
    begin p_b = process::self(); thread_b(); end
    thread_c();
    thread_d();
  join_any
  if (p_b != null && p_b.status() != process::FINISHED) p_b.kill();
  wait fork;
```

---

## 3. Mailboxes (`mailbox #(T)`)
A `mailbox` is a FIFO synchronization channel used to pass transactions safely between generators, drivers, monitors, and scoreboards:
* **Always Parameterize (`mailbox #(Packet) mbx;`):** Unparameterized mailboxes accept any type and can cause runtime type-mismatch errors instead of compile-time checks.
* **Bounded vs. Unbounded:**
  * `mbx = new();` — Unbounded FIFO (`put()` never blocks).
  * `mbx = new(4);` — Bounded FIFO of depth 4 (`put()` blocks when full, providing natural backpressure!).
* **Blocking vs. Non-Blocking Methods:**
  * `mbx.put(pkt)` / `mbx.get(pkt)` — Blocking tasks (suspend until space/item is available; `get()` removes the item).
  * `mbx.try_put(pkt)` / `mbx.try_get(pkt)` — Non-blocking functions returning `1` on success and `0` on failure.
  * `mbx.peek(pkt)` / `mbx.try_peek(pkt)` — Reads the front item **without** removing it from the mailbox.

---

## 4. Semaphores (`semaphore`)
A `semaphore` acts as a bucket of keys used for mutual exclusion (arbitrating shared bus access) or resource counting:
* `semaphore sem = new(1);` — Binary semaphore (mutex) initialized with 1 key.
* `sem.get(1);` — Blocking task; waits until at least 1 key is available and consumes it.
* `sem.put(1);` — Function; returns 1 key to the bucket.
* `sem.try_get(1);` — Non-blocking function returning `1` if key acquired, `0` otherwise.
* **Interview Caveat:** Unlike an OS mutex, SystemVerilog semaphores do **not** enforce ownership—any process can call `sem.put(1)` even if it didn't call `sem.get(1)`, so always pair `get()` and `put()` cleanly inside `try`/wrapper tasks.
