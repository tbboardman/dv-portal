---
week: 17
phase: "CH4: ADV UVM + PY"
title: "Homework: Full-Stack Architecture Design & Integration Debugging"
estimated_hours: 2
---

# Week 17 Homework (No AI Code Generation)

Write out your solutions by hand or in a blank `.sv` file, then paste your answers into our tutor session for review.

### Problem 1: End-to-End Whiteboarding Exercise
You are asked to verify a **4-Channel Packet Filter & Prioritizer**:
* **Control Interface:** APB slave (`0x00`: `GLOBAL_EN` `[0]`, `0x04`: `CH_MASK[3:0]` where `1` = drop channel packets, `0x08`: `DROP_CNT` `"RO"` hardware counter).
* **Data Ingress:** Valid/Ready streaming bus (`in_valid`, `in_ready`, `in_ch[1:0]`, `in_data[31:0]`).
* **Data Egress:** Valid/Ready streaming bus (`out_valid`, `out_ready`, `out_ch[1:0]`, `out_data[31:0]`).

Draw (in ASCII text) the complete UVM testbench block diagram showing every component, TLM connection (`analysis_port`, `uvm_reg_predictor`, `seq_item_port`), virtual sequencer handle, and `bind` SVA checker.

### Problem 2: Mid-Stream Dynamic Reconfiguration Race
Suppose `CH_MASK` is updated dynamically via `reg_model.CH_MASK.write(status, 4'b0010)` *while* packets are actively streaming on `in_valid && in_ready`.
1. Explain why simply reading `reg_model.CH_MASK.get_mirrored_value()` inside `scoreboard::write_ingress()` can suffer from a 1-cycle boundary race if the scoreboard doesn't account for bus latency.
2. How would you verify `DROP_CNT` (`"RO"` register) at the end of a randomized traffic run using RAL?

### Problem 3: Channel 1–4 Readiness Self-Audit
Review your completed labs from **Weeks 1–16**. List:
1. Any 2 topics where you still needed to look up syntax (e.g., `clocking` blocks, `bind`, `uvm_config_db`, `uvm_reg_adapter`, `uvm_analysis_imp_decl`).
2. Write a 5-line code snippet from memory for each of those 2 constructs without looking at notes.

## Checklist

- [ ] Problem 1: Drew the complete testbench architecture in ASCII
- [ ] Problem 1: Included agents, TLM connections, register prediction, virtual-sequencer handles, and bound checkers
- [ ] Problem 2: Explained configuration-update timing at ingress acceptance boundaries
- [ ] Problem 2: Described an end-of-run RAL check of the hardware drop counter
- [ ] Problem 3: Identified two topics needing syntax practice
- [ ] Problem 3: Wrote both five-line snippets from memory
- [ ] Reviewed answers against the lecture and submitted for tutor review
