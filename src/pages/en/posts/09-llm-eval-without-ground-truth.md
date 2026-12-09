---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 09-llm-eval-without-ground-truth
alt: /posts/09-llm-eval-without-ground-truth/
category: Architecture
title: "No Ground Truth, No Clean Dataset: How Production Teams Evaluate Open-Ended LLMs"
subtitle: "Policy-First Rubrics, Calibrating LLM-as-a-Judge, and Layered Regression Evals for Agentic Workflows"
date: "2026.12.09"
---

## Introduction: When There Is No Single Correct Answer

No matter how hard a classical ML problem was, one anchor never moved: every sample had a defined target ($y \in \{0, 1\}$ or a scalar). Building an open-ended LLM product or agentic workflow from scratch removes that anchor completely.

Whether you are shipping an internal search agent over decades of messy historical records or a social discovery assistant explaining *why two users might click*, there is no unique pre-existing ground-truth sentence waiting in a database.

Without a disciplined evaluation framework, teams fall into the "vibe-check trap": tweaking prompts to fix three edge cases raised in yesterday's review, only to silently break twenty core cases that worked fine last week.

This final post covers three production practices that turn open-ended LLM behavior into a testable engineering loop: **① policy-first alignment loops, ② designing and calibrating a reliable LLM-as-a-Judge, and ③ layered regression evals across retrieval, grounding, and behavioral stability.**

---

## 1. Why Conference-Room Policies Fail—and the Policy-First Alignment Loop

In Hyperconnect MGAI's engineering breakdown of Tinder's *AI-enabled Discovery* explanation module (built under tight latency and compact ≤8B serving constraints with zero ground-truth data), the team captured a universal early failure mode.

Usually, a PM writes guidelines for a "good response," hands them to an MLE, and asks the model to comply via prompt tuning or light fine-tuning. In practice, static guidelines break for three reasons:

1. **Hidden Taste Divergence**: Even two colleagues disagree on whether a specific trait (e.g., occasional drinking vs. casual cycling) is a positive hook or a liability.
2. **Abstraction vs. Frankenstein Rules**: Broad principles leave gaping loopholes, while patching every edge case turns the prompt into a bloated, brittle list of exceptions.
3. **Writing Guidelines ≠ Model Steerability**: You cannot tell whether a compact LLM can reliably follow nuanced wording until you test real outputs.

<figure>
  <img src="/images/eval-policy-loop.en.svg" alt="Policy-first alignment loop from rough policy through fast steering and blind Pass/Fail critique to human agreement" />
  <figcaption>Figure 1. Rather than perfecting static docs upfront, PMs and engineers run fast steering passes, assign blind Pass/Fail verdicts with critiques, and refine rules until human raters align</figcaption>
</figure>

The fix is turning policy creation into an empirical iteration loop: draft a minimal rough policy, generate real candidate outputs immediately, and have PMs and engineers independently grade **Pass/Fail** based on *product judgment* while writing explicit **critiques**. Reviewing only the disagreements forces implicit intuition into concrete rules—until human experts reach high internal agreement (~85%+) *before* any judge automation begins.

---

## 2. From 60% to 84% Agreement: Designing and Calibrating LLM-as-a-Judge

Human experts cannot hand-grade hundreds of outputs on every prompt edit or model checkpoint. Evaluation eventually becomes the iteration bottleneck—making an automated **LLM-as-a-Judge** essential. Yet simply pasting a policy document and a few examples into a judge prompt often yields **barely ~60% agreement with human experts** on a binary task.

Moving an automated judge to human-expert parity (~84%+ agreement) comes down to four deliberate design choices:

<figure>
  <img src="/images/eval-judge-design.en.svg" alt="Design choices and calibration loop for Pointwise Binary Checklist LLM-as-a-Judge" />
  <figcaption>Figure 2. Combining pointwise binary grading with decomposed policy checklists and step-by-step critiques lifts human alignment and unlocks reuse across debugging and data curation</figcaption>
</figure>

1. **Pointwise + Binary (Pass/Fail)**: Pairwise win rates hide whether a compact model actually clears an absolute production quality bar, while 1–5 Likert scales suffer from arbitrary midpoint drift. Consistent with Airbnb, OpenAI, and Eugene Yan's product-eval playbooks, **binary evaluation against a single clear criterion** maximizes consistency for both human raters and LLM judges.
2. **Decompose Guidelines Into an Explicit Checklist**: Long prose policies cause attention drops in the middle of prompts. Rewriting guidelines into atomic, verifiable checklist items prevents judges from missing subtle constraints.
3. **Structure Tacit Reasoning Before the Verdict**: Copying short human comments (*"nice and unique"*) leaves the LLM guessing *why* it passed. Few-shot examples and outputs should enforce **step-by-step critiques checking explicit facts against checklist rules** prior to emitting Pass/Fail.
4. **Eval the Evaluator & Reuse Critiques**: Calibrate the judge against a curated human golden set (targeting ≥85% agreement matching inter-human consistency) and audit for position or verbosity bias. Once trusted, critique logs become dual-use telemetry: diagnosing systemic failure modes (factual errors vs. vague phrasing) and filtering low-quality training samples.

---

## 3. Layered Regression Evals for Search & Agentic Workflows

Once an LLM sits inside a multi-step RAG or agentic workflow—such as retrieving comparable historical cases across decades of unstructured records—grading only the final prose misses half the failure modes. Is a bad answer caused by missing retrieval, ungrounded hallucination, or failing to ask a clarifying question when input specs are incomplete?

When building an operational retrieval and agentic workflow from scratch with zero pre-existing QA pairs, splitting a representative set of real practitioner queries (including ambiguous and boundary cases) into **three distinct evaluation layers** makes failures immediately actionable:

<figure>
  <img src="/images/eval-agent-layers.en.svg" alt="Three-layer agent evaluation across retrieval precision, grounding and abstention, and policy judge stability" />
  <figcaption>Figure 3. Isolating retrieval hit rate, source grounding &amp; abstention, and repeat-query stability turns qualitative opinions into an architectural decision and regression gate</figcaption>
</figure>

* **Layer 1 · Retrieval Precision**: Before the generator runs, did Top-K retrieval surface the actual comparable historical records?
* **Layer 2 · Grounding & Abstention**: Every claim must trace back to verified source documents; when critical query parameters are missing, the workflow must ask a **clarifying follow-up** instead of guessing.
* **Layer 3 · Judge Pass Rate, Repeat Stability & Latency**: Running identical queries repeatedly must yield consistent evidence and conclusions within acceptable end-to-end latency, logged into an explicit failure taxonomy.

This layered harness pays off beyond prompt tuning—it settles **architectural trade-offs objectively**. Rather than picking a complex Graph RAG prototype over structured hybrid retrieval + reranking by intuition or cherry-picked demos, benchmarking both approaches side by side across Top-K hit rate, repeat consistency, latency, and operational maintainability made the simpler production architecture an evidence-backed decision.

---

## 4. Closing: Put Uncertainty Inside a Regression Harness

Across teams shipping production agents—from Hyperconnect MGAI to Anthropic, Airbnb, and DoorDash—the core lesson is consistent: the hard part is rarely finding a clever prompt, but **bounding stochastic outputs inside repeatable regression checks.**

* **Before tuning prompts, have PMs and engineers forged one shared, concrete policy through real failure disagreements?**
* **Does your automated judge use decomposed binary checklists with step-by-step critiques calibrated against a human golden set?**
* **Are retrieval, source grounding, abstention, and repeat stability measured separately so architectural choices and releases pass a regression gate?**

Engineering works without ground truth for one reason: **you turn subjective taste into explicit rubrics, calibrate your evaluator, and iterate against failures instead of gut feel.**

---

### References & Primary Sources
* Hyperconnect Tech Blog, [Part 1: No Data, No Ground Truth—How Hyperconnect Tames LLMs](https://hyperconnect.github.io/2026/04/22/how-hyperconnect-built-llm-explanation-policy.html)
* Hyperconnect Tech Blog, [Part 2: Policy-Following Evaluators—LLM-as-a-Judge](https://hyperconnect.github.io/2026/04/22/llm-as-a-judge-for-explanation-quality.html)
* Anthropic Engineering, [Demystifying Evals for AI Agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
* OpenAI, [Evaluation Best Practices (Evals Drive the Next Chapter of AI)](https://openai.com/index/evals-drive-next-chapter-of-ai/)
* Airbnb Engineering, [Eval-Driven Development: Lessons from Evaluating GenAI at Scale](https://medium.com/airbnb-engineering/eval-driven-development-lessons-from-evaluating-genai-at-scale-e817e5ae5788)
* DoorDash Engineering, [Building Ask DoorDash Part 3: Evaluation](https://careersatdoordash.com/blog/building-ask-doordash-part-three-evaluation/)
* Eugene Yan, [Product Evals](https://eugeneyan.com/writing/product-evals)
