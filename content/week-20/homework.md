---
week: 20
phase: "CH5: AXI/PCIE/CDC"
title: "Homework: PCIe Split Completions, Flow Control & Ordering Deadlocks"
estimated_hours: 2
---

# Week 20 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: Split Completion Reassembly & Tag Tracking
A PCIe Requester (`Requester_ID = 16'h0100`) issues a **256-byte Memory Read (`MRd`, `Length = 64 DW`)** starting at byte address `0x0000_1000` with `Tag = 8'd5`. The Completer splits the response into **two 128-byte `CplD` packets**.
1. For **Packet 1** and **Packet 2**, determine the exact values of:
   * `Length` (in DWords)
   * `Lower_Address` (`[6:0]`)
   * `Byte_Count` (`[11:0]` — remaining bytes *including* the current packet)
2. What bug occurs if the Requester's tag allocator frees `Tag = 8'd5` immediately upon receiving Packet 1?

### Problem 2: PCIe Transaction Ordering & Deadlock Scenario
Explain why **Posted Memory Writes (`MWr`) must be permitted to pass stalled Non-Posted Memory Reads (`MRd`)** in a PCIe switch or endpoint ingress queue. Walk through the exact 4-step circular dependency that causes deadlock if `MRd` blocks `MWr`.

### Problem 3: Data Link Layer ACK/NAK Replay Verification
Suppose a PCIe transmitter sends TLPs with Sequence Numbers `10, 11, 12, 13`.
1. A bit error flips a bit in TLP `11` on the serial link. What does the receiver's Data Link Layer do when it receives corrupted TLP `11`, and what does it do when TLP `12` arrives next?
2. Upon receiving a `NAK` DLLP specifying `AckNak_Seq_Num = 10`, which exact TLPs does the transmitter re-send from its Replay Buffer?

## Checklist

- [ ] Problem 1: Determined Length, Lower_Address, and Byte_Count for both completions
- [ ] Problem 1: Explained the consequences of releasing a tag before all completions arrive
- [ ] Problem 2: Explained posted-write bypass and the four-step deadlock dependency
- [ ] Problem 3: Described receiver behavior for corrupted and subsequent TLPs
- [ ] Problem 3: Identified the replay-buffer TLPs retransmitted after the specified NAK
- [ ] Reviewed answers against the lecture and submitted for tutor review
