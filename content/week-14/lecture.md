---
week: 14
phase: "CH4: ADV UVM + PY"
title: "Virtual Sequencers, Virtual Sequences & Multi-Agent Coordination"
estimated_hours: 6
references:
  - label: "ChipVerify: UVM Virtual Sequence & Sequencer"
    url: "https://chipverify.com"
  - label: "Verification Guide: UVM Virtual Sequencer"
    url: "https://verificationguide.com"
  - label: "Doulos: UVM Virtual Sequences KnowHow"
    url: "https://doulos.com"
---

# Week 14: Virtual Sequencers, Virtual Sequences & Multi-Agent Coordination

## 1. Why Virtual Sequences Exist (Decoupling VIPs)
In a real SoC or subsystem testbench, you rarely have just one interface—you have APB/CSR configuration agents, AXI/PCIe datapath agents, and interrupt/sideband agents operating concurrently.
* **Anti-Pattern:** Having an AXI sequence reach hierarchically into `uvm_top.find("*.apb_sqr")` to configure CSR registers—this destroys horizontal VIP reuse!
* **Clean Solution:** A **Virtual Sequence** acts as a top-level conductor that launches and synchronizes sub-sequences across multiple target agent sequencers (`apb_sqr`, `axi_sqr`, `irq_sqr`).

---

## 2. Two Architectural Patterns: `uvm_virtual_sequencer` vs. Sequencer-less Virtual Sequence
Interviewers frequently ask *"Do you actually need a `uvm_virtual_sequencer` class, or can you start a virtual sequence on `null`?"* Know both patterns and their trade-offs:

### Pattern A: Dedicated `uvm_virtual_sequencer` + `` `uvm_declare_p_sequencer ``
A `virtual_sequencer extends uvm_sequencer` holds **handles** (references, *not* newly created instances!) to the real agent sequencers, wired up in `env::connect_phase`:

```systemverilog
class soc_virtual_sequencer extends uvm_sequencer;
  `uvm_component_utils(soc_virtual_sequencer)

  apb_sequencer apb_sqr;
  axi_sequencer axi_sqr;

  function new(string name, uvm_component parent);
    super.new(name, parent);
  endfunction
endclass

// Inside soc_env::connect_phase:
v_sqr.apb_sqr = apb_ag.sqr;
v_sqr.axi_sqr = axi_ag.sqr;

// Virtual sequence binds to soc_virtual_sequencer via `uvm_declare_p_sequencer
class dma_xfer_vseq extends uvm_sequence;
  `uvm_object_utils(dma_xfer_vseq)
  `uvm_declare_p_sequencer(soc_virtual_sequencer)

  task body();
    apb_cfg_seq  cfg_s = apb_cfg_seq::type_id::create("cfg_s");
    axi_data_seq dat_s = axi_data_seq::type_id::create("dat_s");

    // Step 1: Configure DMA registers over APB
    cfg_s.start(p_sequencer.apb_sqr);

    // Step 2: Run two AXI data streams in parallel after config finishes
    fork
      dat_s.start(p_sequencer.axi_sqr);
      poll_status_reg();
    join
  endtask
endclass
```

### Pattern B: Sequencer-less Virtual Sequence (`vseq.start(null)`)
Instead of creating a `uvm_virtual_sequencer` component, the virtual sequence declares public sequencer handles (`apb_sequencer apb_sqr; axi_sequencer axi_sqr;`), `uvm_test` populates them (or passes a config object), and `vseq.start(null)` is called:
* **Trade-off Comparison:**
  * **`vseq.start(null)`:** Less boilerplate; zero extra component in the hierarchy; easy vertical reuse when migrating block-level tests to SoC-level tests.
  * **`uvm_virtual_sequencer`:** Provides a single centralized hub in `env` where sub-sequencer handles are wired once in `connect_phase`, so tests don't have to manually assign 6 sequencer handles every time they instantiate a virtual sequence.

---

## 3. Virtual Sequence Rules & Common Bugs
1. **Never call `start_item()` / `finish_item()` directly on a `uvm_virtual_sequencer`:** A virtual sequencer is not connected to any `uvm_driver` (`seq_item_port` is unbound), so calling `start_item(req)` on it will hang forever! Virtual sequences **only** call `sub_seq.start(target_sqr)`.
2. **Pass `this` as Parent Sequence (`sub_seq.start(sqr, this)`):** Passing `this` as the second argument links the sub-sequence to the parent virtual sequence so `grab()`/`lock()`, priority inheritance, and `kill()` propagate cleanly down the sequence tree.
3. **Never instantiate (`::type_id::create`) sub-sequencers inside `virtual_sequencer::build_phase`:** `virtual_sequencer` only stores pointers to the existing sequencers owned by each `uvm_agent`!
