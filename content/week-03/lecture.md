---
week: 3
phase: "CH1: SV DEEP DIVE"
title: "SystemVerilog OOP, Polymorphism & Copying"
estimated_hours: 6
references:
  - label: "ChipVerify: SV OOP & Polymorphism"
    url: "https://chipverify.com"
  - label: "Verification Guide: SV Classes & Casting"
    url: "https://verificationguide.com"
  - label: "Doulos: Class-Based SystemVerilog"
    url: "https://doulos.com"
---

# Week 3: SystemVerilog OOP, Polymorphism & Copying

## 1. Handles, Objects & Memory Allocation
In SystemVerilog, class variables are **handles** (references), not the objects themselves:
* `Packet p1;` allocates only a `null` handle on the stack—no object exists yet.
* `p1 = new();` allocates the object on the heap and assigns its address to `p1`.
* `Packet p2 = p1;` copies the **handle**, not the object. Modifying `p2.addr` mutates the exact same object `p1` points to.

## 2. Inheritance, `virtual` Methods & Polymorphism
Polymorphism allows a base-class handle to execute an extended-class method at runtime—the exact mechanism behind UVM test overrides and scoreboards.

```systemverilog
virtual class base_pkt; // Abstract class: cannot be instantiated directly
  rand bit [31:0] addr;
  static int total_pkts = 0; // Shared across ALL instances of base_pkt and subclasses

  function new();
    total_pkts++;
  endfunction

  // Must be 'virtual' for dynamic dispatch through a base handle!
  virtual function void display();
    $display("[BASE] addr = 0x%08h", addr);
  endfunction

  // Pure virtual method: forces every concrete subclass to implement it
  pure virtual function bit [31:0] calc_crc();
endclass

class pcie_pkt extends base_pkt;
  rand bit [15:0] req_id;

  function new();
    super.new(); // Must be the very first executable statement if called explicitly
  endfunction

  virtual function void display();
    super.display();
    $display("[PCIE] req_id = 0x%04h", req_id);
  endfunction

  virtual function bit [31:0] calc_crc();
    return addr ^ {16'h0, req_id};
  endfunction
endclass
```

### Classic Interview Traps on Inheritance
1. **Non-`virtual` Method Shadowing:** If `display()` is *not* declared `virtual` in `base_pkt`, calling `b_handle.display()` (where `b_handle` holds a `pcie_pkt`) resolves statically to `base_pkt::display()`. Always declare overridable methods `virtual`.
2. **Constructor Chaining (`super.new`):** If a parent class `new(int id)` requires arguments, the child's `new()` **must** explicitly call `super.new(id)` as its very first line, or compilation will fail.
3. **Encapsulation (`local` vs. `protected`):**
   * `local`: Accessible **only** inside the exact class where it is declared (subclasses cannot access it).
   * `protected`: Accessible inside the declaring class **and** all derived subclasses.

## 3. Upcasting vs. Downcasting (`$cast`)
* **Upcasting (Implicit & Always Legal):** Assigning a child handle to a parent handle:
```systemverilog
  pcie_pkt p_h = new();
  base_pkt b_h = p_h; // Always succeeds
```
* **Downcasting (Explicit & Checked via `$cast`):** Assigning a parent handle back to a child handle:
```systemverilog
  pcie_pkt p_out;
  // p_out = b_h; -> COMPILE ERROR (static type mismatch)
  if (!$cast(p_out, b_h)) begin
    $fatal(1, "Downcast failed: b_h does not point to a pcie_pkt!");
  end
```
  *Note:* `$cast` as a **function** returns `1` on success and `0` on failure (safe runtime check); `$cast` as a **task** throws a runtime fatal error if the underlying object is incompatible.

## 4. Shallow Copy vs. Deep Copy
A subtle scoreboard bug occurs when a monitor pushes a reused transaction object into a queue without cloning it:
* **Shallow Copy (`p2 = new p1;`):** Copies all primitive properties (`int`, `bit`, dynamic arrays) of `p1`, **but** if `p1` contains a nested class handle (e.g., `PayloadHdr hdr`), `p2.hdr` still points to the *same* `PayloadHdr` object as `p1.hdr`!
* **Deep Copy (Custom `copy()` / `clone()` method):** Recursively allocates new objects for every nested class handle:
```systemverilog
  virtual function base_pkt clone();
    pcie_pkt copy_h = new();
    copy_h.copy(this);
    return copy_h;
  endfunction
```
