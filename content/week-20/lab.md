---
week: 20
phase: "CH5: AXI/PCIE/CDC"
title: "Lab 20: PCIe Transaction-Layer Credit Tracker, Split-Completion Scoreboard & TLP Constraints"
estimated_hours: 3
---

# Lab 20: PCIe Transaction-Layer Credit Tracker, Split-Completion Scoreboard & TLP Constraints

**Target Platform:** EDA Playground (UVM 1.2) or local simulator.\
**Rule:** Build from an empty file without AI code generation.

## Part A: Constrained-Random PCIe TLP Generator (`pcie_tlp_item`)
Create **`pcie_tlp_item extends uvm_sequence_item`** supporting `MWR` (Posted), `MRD` (Non-Posted), and `CPLD` (Completion):
1. Fields: `rand tlp_type_e fmt_type;`, `rand bit [31:0] addr;`, `rand bit [9:0] length_dw;` (`1..64` DWords, representing `4..256` bytes), `rand bit [7:0] tag;`, `bit [11:0] byte_count;`, `bit [6:0] lower_addr;`, `rand bit [31:0] payload[];`.
2. Constraints:
   * `addr[1:0] == 2'b00` (DWord aligned).
   * **4KB Boundary Rule:** `(addr & 32'h0000_0FFF) + (length_dw * 4) <= 4096`.
   * `payload.size()` equals `length_dw` for `MWR`/`CPLD`, and `0` for `MRD`.

## Part B: Credit-Based Flow Control Gatekeeper & Split-Completion Scoreboard
1. Implement **`pcie_fc_tracker`** tracking available Header (`PH`, `NPH`) and Data (`PD`, `NPD` in 16-byte credit units) credits:
   * Blocks TLP transmission until sufficient credits are available, deducts credits on send, and replenishes credits when `update_fc(...)` is called.
2. Implement **`pcie_split_cpl_scoreboard`**:
   * Tracks active `MRD` tags in an associative array (`in_flight_tags[bit [7:0]]`)—flagging an immediate `UVM_ERROR("TAG_REUSE", ...)` if an `MRD` reuses an already-active `tag`!
   * Accepts **multiple split `CPLD` packets** per `MRD`, verifying `lower_addr` progression and decrementing remaining bytes until the full `MRD` length is satisfied—at which point the `tag` is freed for legal reuse.
   * Verifies in `check_phase()` that zero `in_flight_tags` remain open and prints `[LAB 20 PASS]` in `report_phase`.

## Submission
Push your `.sv` file to `dv-interview-labs/week-20/lab20_pcie_tlp_fc.sv` and paste your code here for a Principal-level review.

## Sign-off Checklist

- [ ] Created `pcie_tlp_item` with the specified TLP types and fields
- [ ] Constrained length, DWord alignment, and 4KB boundaries
- [ ] Constrained payload size according to TLP type
- [ ] Implemented header and data credit accounting in 16-byte data units
- [ ] Blocked transmission on insufficient credits and replenished credits through updates
- [ ] Tracked active read-request tags and detected illegal tag reuse
- [ ] Accepted split completions while checking lower-address progression and remaining bytes
- [ ] Released tags only after all requested bytes were completed
- [ ] End-of-test checks confirm no outstanding tags
- [ ] Clean simulation prints `[LAB 20 PASS]` in `report_phase`
- [ ] Pushed the lab file and submitted it for code review
