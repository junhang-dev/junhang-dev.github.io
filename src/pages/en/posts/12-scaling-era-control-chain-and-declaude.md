---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 12-scaling-era-control-chain-and-declaude
alt: /posts/12-scaling-era-control-chain-and-declaude/
category: Essay
title: "Why Controlling Invisible AI Ran Into Chips and #DeClaude"
subtitle: "'The Scaling Era' Part 2: The Control Chain, Scaling for Performance, and the Transparency Paradox"
date: "2026.12.21"
---

## Introduction: Ten Days When Philosophy Hit Policy and Markets

In [Part 1](/en/posts/11-scaling-era-compute-and-paradox/), I looked at three philosophical paradoxes left hanging after reading *The Scaling Era*: whether algorithms alone can bypass frozen compute, whether human irrationality matters outside pure efficiency, and why controlling autonomous intelligence turns engineering into philosophy.

Over roughly ten days in December 2026, those abstractions collided directly with policy and markets. On December 10, Anthropic raised its risk rating for automated AI R&D. On December 17, Epoch AI released *Scaling for Performance*, raising the bar for a software intelligence explosion. One day later, on December 18, Anthropic announced it would block public models from assisting with LLM pretraining research, sparking the `#DeClaude` backlash across social media.

Part 2 traces the **two-layer Control Chain** that forms when governments and labs try to govern infinitely copyable software, and why every defense layer creates a new paradox.

---

## 1. Layer 1: When Software Cannot Be Recalled, Control Returns to Silicon and Power

AI governance starts from an uncomfortable physical truth: **weights and algorithms can be copied endlessly and cannot be recalled once leaked.** Unlike enriched uranium, software leaves no faint chemical trail. So policymakers turned outward toward the heaviest, most visible chokepoints: leading-edge semiconductors and gigawatt-scale power grids.

<figure>
  <img src="/images/silicon-wafer-physical.jpg" alt="Close-up photograph of a reflective silicon wafer" loading="lazy" />
  <figcaption>Figure 1. Even invisible AI software still depends on physical silicon wafers and massive electrical grids. (Source: <a href="https://commons.wikimedia.org/wiki/File:Silicon_Wafer_20190210.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, CC BY-SA 2.0)</figcaption>
</figure>

This approach, known as **Compute Governance**, mirrors nuclear non-proliferation monitoring: track cutting-edge chip shipments and multi-hundred-megawatt campuses. According to Epoch AI's [data center tracker](https://epoch.ai/data/ai-data-centers), individual sites have already crossed nuclear-reactor power scales by late 2026, including xAI's `Colossus 2` (1,246 MW of estimated operational IT power) and the Anthropic–Amazon `New Carlisle` campus (1,037 MW).

That giant physical footprint creates an unexpected brake. Dramatic talk of physically attacking data centers would backfire badly, handing governments and labs an excuse to classify frontier AI behind even thicker secrecy. In reality, what is actually slowing expansion down is far more mundane: **local politics and grid limits.**

Across Europe, coalitions like *Stop Dirty Data Centres* have staged coordinated protests over water use, noise, and power demand. In Ireland, data centers consume roughly 23% of metered electricity, pushing sections of the grid into constraint. Between community opposition, permitting fights, and grid bottlenecks, more than USD 42 billion in proposed European data center projects have been delayed, reworked, or canceled. The gap between lab speed and real-world speed shows up plainly at substations and city council votes.

---

## 2. Bypass Pressure: *Scaling for Performance* Splits Two Kinds of Efficiency

The catch with Layer 1 is that chip controls buy time rather than absolute walls. Algorithmic efficiency keeps squeezing stronger results from fewer FLOPs. Meanwhile, as Dwarkesh Patel argued in November 2026, turning AI inward onto AI research could accelerate progress even on constrained hardware.

<figure>
  <div class="video-embed">
    <iframe
      src="https://www.youtube.com/embed/1NHPDzpfR6Y"
      title="Recursive self-improvement has started | Dwarkesh Patel"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
  <figcaption>Figure 2. Dwarkesh Patel (Nov 13, 2026): <em>Recursive self-improvement has started</em> (<a href="https://www.dwarkesh.com/p/rsi" target="_blank" rel="noopener">Essay</a> · <a href="https://youtu.be/1NHPDzpfR6Y" target="_blank" rel="noopener">YouTube</a>)</figcaption>
</figure>

On December 17, 2026, Philip Trammell and Daniel Carey (Epoch AI / Stanford Digital Economy Lab) dropped a timely cold shower in their working paper *Scaling for Performance*. The paper separates **two metrics of algorithmic efficiency** that prior debates (such as the [Kokotajlo and Erdil debate](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil)) routinely lumped together:

* **Loss-oriented training efficiency ($A^L$):** Cutting the training compute needed to hit a target prediction loss. Lowering training loss via better data or optimizers does not guarantee proportionally cheaper inference after deployment.
* **Performance-oriented efficiency ($A^P$):** Raising useful capability per inference FLOP at runtime. Running more capable AI researchers on a fixed pool of GPUs depends primarily on $A^P$, not just $A^L$.

<figure>
  <img src="/images/al-vs-ap-efficiency-gap.en.svg" alt="Comparison separating loss efficiency A_L and performance efficiency A_P and showing the 41 percent higher SIE threshold" loading="lazy" />
  <figcaption>Figure 3. <em>Scaling for Performance</em> (Dec 2026) separates loss efficiency (<em>A</em><sup>L</sup>) from performance per inference FLOP (<em>A</em><sup>P</sup>), raising the estimated bar for a software intelligence explosion by roughly 41%.</figcaption>
</figure>

Once plugged separately into scaling-law accounting, the threshold required for a pure software intelligence explosion jumps **roughly 41% higher** than simpler models suggested. Trammell and Carey also note that separating sample efficiency ($A_D$) from parameter efficiency ($A_N$) and runtime performance efficiency ($A^P$) clarifies why cutting training loss does not automatically translate into explosive capability per inference FLOP. That does not rule out faster AI R&D, yet it restores real weight to inference compute and physical hardware constraints.

---

## 3. Layer 2: Blocking AI R&D and the `#DeClaude` Paradox

If chip controls leak around the edges, the next defensive lever is restricting **a model's ability to accelerate the next generation of AI.** Anthropic's mid-December 2026 announcements put that second layer into public view.

Independent audits a month earlier helped frame the shift. In a [November 5, 2026 assessment of Anthropic](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/), METR estimated that by October 2026 Anthropic was improving model capabilities on well-specified tasks at roughly **2x** its 2024–2025 pace (1.3–3x uncertainty range), with a majority likely tied to internal AI use in R&D. Crucially, Anthropic redacted a majority of the most informative underlying evidence to avoid accelerating rivals, leaving outsiders unable to inspect it directly. A follow-up [Q4 capability report on November 20](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) added that public models are doubling roughly every 3.6 months on verifiable optimization tasks while still lagging human experts on long-feedback, hard-to-verify judgment.

First, on December 10, Anthropic published [updates to its August Risk Report](https://www.anthropic.com/news/risk-report-updates), shifting automated AI R&D risk from "low" to "uncertain." Eight days later, on December 18, Co-founder and Responsible Scaling Officer Sam McCandlish announced in [*Expanding our safeguards on AI research*](https://www.anthropic.com/news/expanding-safeguards-ai-research) that public versions of its next Opus model will **block LLM pretraining research** (covering data, tokenizers, architectures, optimizers, and scaling laws), alongside training adjustments to slow how fast public models improve at LLM R&D. *(The same month, Anthropic also joined a [cryptography statement](https://www.anthropic.com/news/joint-statement-cryptography) drawing clearer boundaries around cryptographic attack risks.)*

Almost immediately, **`#DeClaude`** cancellation posts surged across social media, amplified by open-source advocates and former Meta chief AI scientist Yann LeCun. Viewed from a step back, three interlocking paradoxes explain why the reaction burned so hot:

1. **Ladder-pulling fears and subscriber frustration:** Crucially, Anthropic's **internal research models remain exempt** from the block. Most paying subscribers joining `#DeClaude` are not training foundation models themselves, yet restricting paid tools while keeping unrestricted versions in-house fed both frustration and accusations of regulatory capture.
2. **The transparency paradox:** Rival labs can quietly hold back stronger internal models or filter prompts silently without writing a headline policy post. Openly codifying the restriction drew concentrated fire onto the company that said it out loud.
3. **A second prisoner's dilemma:** Just like chip controls, unilateral R&D brakes collide with competitors and open-weight ecosystems operating without them. As long as labs fear falling behind, voluntary slowdowns face fierce structural pressure.

In a [December 2, 2026 essay](https://www.dwarkesh.com/p/no-internal-external-gap), Dwarkesh Patel sharpens that asymmetry into a governance critique. He considers restricting public models from frontier ML research defensible, yet attacks the gap between secret internal models and public releases with a blunt analogy: saying a model is too dangerous for public use while trusting it to build its own successor is *"like saying your pit bull is too dangerous to bring along to the park, so you're leaving it home alone with your baby."* Keeping frontier RSI behind closed doors denies governments and the public the visibility needed to act.

<figure>
  <img src="/images/ai-control-chain-paradox.en.svg" alt="Two-layer control chain diagram showing physical compute governance, AI R&D limits, bypass pressures, and #DeClaude backlash" loading="lazy" />
  <figcaption>Figure 4. The two-layer defense chain around copyable software, alongside the bypass pressures and market paradoxes triggered at each layer.</figcaption>
</figure>

---

## Closing: Stepping Back From Both Parts

Placed side by side, Part 1's philosophy and Part 2's December 2026 headlines balance each other out. Read only lab announcements and an intelligence explosion sounds imminent. Look at *Scaling for Performance* and stalled power-grid permits, and real-world friction remains remarkably thick. Labor markets show a similar lag: according to [Anthropic's December 15, 2026 Economic Index report](https://www.anthropic.com/research/economic-index-december-2026-report), US labor productivity in AI-exposed industries rose over 20% since late 2022 (versus 3% elsewhere), yet headline unemployment and wages show little visible divergence so far, even as early undercurrents like slower junior hiring and a nearly 20% drop in US four-year computing-major enrollments since 2024 begin to appear.

The habit worth keeping after *The Scaling Era* is simple: **always separate what research demos show is possible from what power grids, laws, and markets allow to deploy.** In a moment when rhetoric oscillates between alarm and acceleration, tracking the actual physical bottlenecks and separated metrics stays far more grounding than chasing headlines.

*(Read Part 1: [If Compute Froze Tomorrow, Would Intelligence Still Explode?](/en/posts/11-scaling-era-compute-and-paradox/))*

---

### References & Primary Sources
* Epoch AI (Dec 2026), [Data on AI data centers](https://epoch.ai/data/ai-data-centers) (`Colossus 2`, `New Carlisle` IT power estimates)
* Trammell, P., & Carey, D. (Dec 17, 2026), *Scaling for Performance*, Epoch AI / Stanford Digital Economy Lab
* METR (Nov 5, 2026), [*Independent Assessment of AI R&D Acceleration at Anthropic in October 2026*](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/)
* Patel, D. (Nov 13, 2026), [*The avalanche that hit math is coming for AI development*](https://www.dwarkesh.com/p/rsi) ([YouTube](https://youtu.be/1NHPDzpfR6Y))
* METR (Nov 20, 2026), [*AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure*](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)
* Dwarkesh Podcast (Nov 2026), [*AI researchers debate what we should do next — Daniel Kokotajlo & Ege Erdil*](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil)
* Patel, D. (Dec 2, 2026), [*Anthropic & OpenAI should release their secret internal models*](https://www.dwarkesh.com/p/no-internal-external-gap)
* Anthropic (Dec 10, 2026), [*Updating the alignment and AI R&D risk assessments from our August Risk Report*](https://www.anthropic.com/news/risk-report-updates)
* Anthropic (Dec 15, 2026), [*Anthropic Economic Index report: Undercurrents*](https://www.anthropic.com/research/economic-index-december-2026-report)
* Anthropic (Dec 18, 2026), [*Expanding our safeguards on AI research*](https://www.anthropic.com/news/expanding-safeguards-ai-research) (Sam McCandlish)
* Anthropic (Dec 2026), [*Joint statement on cryptography*](https://www.anthropic.com/news/joint-statement-cryptography)
* Wikimedia Commons, [*File:Silicon Wafer 20190210.jpg*](https://commons.wikimedia.org/wiki/File:Silicon_Wafer_20190210.jpg) (CC BY-SA 2.0)
