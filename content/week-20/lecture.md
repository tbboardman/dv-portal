---
week: 20
phase: "CH5: AXI/PCIE/CDC"
title: "PCIe & High-Speed Serial Link Verification Fundamentals"
estimated_hours: 6
references:
  - label: "ChipVerify: PCIe Architecture & TLP Fundamentals"
    url: "https://chipverify.com"
  - label: "Verification Guide: PCIe Layered Protocol & Flow Control"
    url: "https://verificationguide.com"
  - label: "Doulos: High-Speed Serial Protocol KnowHow"
    url: "https://doulos.com"
---

# Week 20: PCIe & High-Speed Serial Link Verification Fundamentals

## 1. The 3-Layer PCIe Packet Architecture
Unlike shared parallel buses, PCIe is a point-to-point, full-duplex, packet-switched serial interconnect organized into **3 distinct layers**:

| Layer | Primary Responsibilities | Key Verification Checkpoints |
| :--- | :--- | :--- |
| **Transaction Layer** | Builds/parses **TLPs** (Transaction Layer Packets), manages **Posted / Non-Posted / Completion** split transactions, enforces **Ordering Rules**, and tracks **Flow Control Credits**. | TLP header decoding, 4KB boundary rules, tag reuse/matching (`Requester ID + Tag`), and credit starvation/deadlock. |
| **Data Link Layer (DLL)** | Guarantees reliable point-to-point delivery via **Sequence Numbers**, **LCRC** (32-bit CRC), **ACK/NAK DLLPs** + Replay Buffer, and **Flow Control Init/Update DLLPs**. | Packet corruption injection -> NAK -> Replay recovery, duplicate sequence number filtering, and Replay Timer/Num rollovers. |
| **Physical Layer (PHY / MAC)** | **LTSSM** (Link Training and Status State Machine), lane striping/deskew across x1/x4/x8/x16 lanes, 8b/10b or 128b/130b scrambling/encoding, and PIPE interface. | `Detect` -> `Polling` -> `Configuration` -> `L0` bring-up, `Recovery` speed/width changes, and `L0s`/`L1` low-power state transitions. |

---

## 2. Posted vs. Non-Posted Transactions & Split Completions (Interview Must-Know!)
PCIe splits request/response operations into two phases so the link never stalls waiting on slow memory reads:
* **Posted Transactions (`Memory Write`, `Message`):** Fire-and-forget from the Transaction Layer perspective—**no Completion TLP (`Cpl` / `CplD`) is returned**.
* **Non-Posted Transactions (`Memory Read`, `I/O Read/Write`, `Config Read/Write`):** Require a **Completion TLP (`Cpl` or `CplD`)** matched by **`{Requester_ID, Tag}`**.
  * **Read Split Completions:** A single large `MRd` (e.g., 512 bytes) can be returned across **multiple `CplD` packets** (on natural Read Completion Boundaries of 64B or 128B), tracked via `Byte_Count` (remaining bytes) and `Lower_Address` until `Byte_Count == Length * 4`.
  * **Tag Management Bug:** Reusing an in-flight `Tag` before all split completions for that tag have arrived causes silent data corruption in the requester!

---

## 3. Credit-Based Flow Control & PCIe Ordering Deadlock Avoidance
* **Credit-Based Flow Control:**
  * A transmitter **cannot** send a TLP unless the receiver has advertised sufficient **Header (`PH`, `NPH`, `CPLH`)** and **Data (`PD`, `NPD`, `CPLD`)** credits via `InitFC1`/`InitFC2` and `UpdateFC` DLLPs.
  * **Infinite Credits (`0`):** Completions (`CPLH`/`CPLD`) often advertise infinite credits (`0`) on endpoints/root complexes because the requester pre-allocated buffer space before issuing the Non-Posted request.
* **Why PCIe Ordering Rules Prevent Deadlock (Classic Interview Question!):**
  * **Posted Writes (`PW`) MUST be allowed to pass Non-Posted Reads (`NPR`) and Completions (`CPL`)** (`PW` cannot be blocked by `NPR` or `CPL`)!
  * *Why?* Suppose Device A sends a `MRd` (Non-Posted) to Device B, and Device B cannot return the `CplD` until a prior `MWr` (Posted) from Device A drains to memory. If `NPR` blocked `PW`, the `MWr` would stall behind the `MRd`, starving the `CplD` forever -> **deadlock!**

---

## 4. LTSSM Link Training & PIPE Interface Verification
* **LTSSM Core States:** `Detect` -> `Polling` -> `Configuration` (lane numbering & width negotiation) -> **`L0`** (normal operational state) <-> `Recovery` (equalization, Gen1->Gen4/Gen5 speed change, or bit-error recovery) / `L0s` / `L1` / `L2` / `Hot Reset`.
* **Verification Acceleration Trick:** Full analog-rate LTSSM timers (e.g., `12ms` / `24ms` timeouts) take forever in RTL simulation—verification environments enable **fast-train / shortened-timer modes** (`+PCIE_FAST_TRAIN`) for functional regressions while running a dedicated full-timer sanity test.
