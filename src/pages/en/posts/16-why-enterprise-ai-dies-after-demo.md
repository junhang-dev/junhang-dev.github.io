---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 16-why-enterprise-ai-dies-after-demo
alt: /posts/16-why-enterprise-ai-dies-after-demo/
category: Architecture
title: "We Wired Up an LLM API—So Why Did Everyone Stop Using It After a Week?"
subtitle: "From Google's Zanzibar Paper and Anthropic's Agent Guide to ACLs, Build vs. Buy, and Three Axes That Ship PoCs"
date: "2026.12.27"
---

## Introduction: Connecting Data, Permissions, and Existing Systems Was the Hard Part

One blunt takeaway sticks from rolling out generative AI inside a real enterprise: **"Wiring up an LLM API does not create a useful product. How you connect internal data, permissions, and existing systems matters far more."**

Drop a few dozen PDFs into a vector database and a flashy demo earns applause by day three. A week later, the browser tab quietly closes for good. Rarely is the model "too dumb." Almost always, the tool trips over **three production gates left out of the demo**.

<figure>
  <img src="/images/enterprise-rag-poc-funnel.en.svg" alt="Attrition funnel narrowing from Day-3 vector DB demo through ACL sync, missing-spec follow-ups and citations, and unit cost/perimeter sign-off to Month-6 production" />
  <figcaption>Figure 1. Glossy demos stall before production because of ACLs, trust guardrails, unit economics, and missing exit criteria—not foundation-model benchmarks.</figcaption>
</figure>

---

## 1. The Gate Demos Always Skip: Document ACLs and Google Zanzibar

The single fastest way for an internal RAG pilot to stall is **document-level access control (ACL)**.

Demos pour procurement specs, HR policies, and executive decks into one index. Real enterprises must filter every query by *who is allowed to see each chunk right now*. When org charts shift or sharing rights get revoked while stale vector entries linger, the helpful chatbot turns into an unintended leak channel.

Google's 2019 [Zanzibar paper](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/) shows why this is deeply hard. Evaluating consistent, low-latency permissions across billions of changing documents and nested groups is a distributed-systems challenge far thornier than prompt tuning. In enterprise AI design, **"how do we sync and enforce existing IdP/document ACLs at query time?"** belongs before any model debate.

---

## 2. Simple Composition Beats Complex Agents — Anthropic's Guide & Build vs. Buy

The second trap is over-building with heavy multi-agent frameworks. In [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents), Anthropic notes a clear empirical pattern: **the most successful production teams start with simple, composable workflows rather than sprawling abstractions.**

The exact same rule guides RAG Build vs. Buy decisions: choose **the lowest-toil tier that satisfies real domain constraints.**

<figure>
  <img src="/images/rag-build-vs-buy-matrix.en.svg" alt="Build vs Buy scorecard matrix comparing Turnkey Vertex AI Search/Bedrock KB, Vertex AI RAG Engine, and custom Cloud Run LangGraph/MCP agents across speed, low toil, tool control, and SQL rules" />
  <figcaption>Figure 2. Build vs. Buy scorecard. Turnkey wins for general knowledge search; reach for custom agents only when follow-up rules or SQL joins genuinely demand it.</figcaption>
</figure>

* **Tier 1 · Turnkey (`Vertex AI Search` · `AWS Bedrock Knowledge Bases`)**: Managed connectors, chunking, ACL filtering, and citations out of the box—ideal for standard internal knowledge search.
* **Tier 2 · Managed Middleware ([Vertex AI RAG Engine](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview))**: Flexible chunking, embeddings, and vector storage without rebuilding the serving runtime.
* **Tier 3 · Custom Agent (`Cloud Run + LangGraph / MCP`)**: Worth the maintenance only when you must blend structured SQL queries with strict business rules and multi-step tool calls.

When I built an internal search agent so non-developers could query past specs and documents, early prototypes tested Graph RAG and multiple agent frameworks. What actually killed user trust during trials wasn't weak reasoning—it was **guessing past missing parameters instead of asking back**, and **omitting verifiable source links**. Stripping back the orchestration to a lean hybrid search pipeline with **missing-spec follow-up prompts and mandatory citations** cut lookup times by roughly 90% and earned daily adoption. *(For evaluating open-ended outputs once live, see [Post 9](/en/posts/09-llm-eval-without-ground-truth/).)*

---

## 3. Three Axes That End "Forever Pilots": Value, Toil, and Risk

Even solid engineering stalls if leadership and security cannot approve it. Moving from a slick demo to production consistently hinges on explaining three axes together:

1. **Business Value & Exit Criteria**: Scope a **2–4 week time-boxed PoC** around one painful workflow rather than the entire company. Agree in writing upfront on clear exit criteria (time saved, citation accuracy target, and cost ceiling per 1,000 queries) to shrink decision risk and prevent scope creep.
2. **Operational Overhead**: Answer *"who runs this after launch?"* Lean IT teams win with serverless/managed defaults (`Cloud Run`, `Vertex AI RAG Engine`) paired with hands-on guides and workshops that build self-sufficiency.
3. **Risk & Compliance**: Address leaks and lock-in head-on with document ACLs, enterprise no-training guarantees, CMEK encryption, and **VPC-SC Dry Run logs** (from [Post 13](/en/posts/13-why-cloud-data-leaks-past-iam/)) so security teams approve based on shared evidence.

---

## 4. Closing: One Thread Across Posts 13–16

Wrapping up this four-part journey—**13 Data Perimeters → 14 Data Gravity & FinOps → 15 Toil & Incident Triage → 16 ACLs, Build vs. Buy & Three Approval Axes**—one lesson stands out:

Enterprise cloud and AI engineering is rarely about memorizing the biggest product catalog. It is about designing systems that carry **clear business value, sustainable operational toil, and verifiable security boundaries**—and explaining those trade-offs plainly enough that teams still trust the tool on Monday morning.

---

### References & Primary Sources
* Anthropic Engineering, [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)
* Google Research, [Zanzibar: Google's Consistent, Global Authorization System (2019)](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/)
* Google Cloud Docs, [Vertex AI RAG Engine overview](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview)
* Google Cloud Architecture Center, [Well-Architected Framework: AI and ML perspective](https://cloud.google.com/architecture/framework/perspectives/ai-ml)
