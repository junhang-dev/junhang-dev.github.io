---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 16-why-enterprise-rag-pocs-stall
alt: /posts/16-why-enterprise-rag-pocs-stall/
category: Architecture
title: "The Demo Looked Perfect—So Why Do Enterprise RAG PoCs Stall Before Production?"
subtitle: "A 3-Tier Guide to Vertex AI Search, RAG Engine, and Custom Agents, ACL/Grounding Guardrails, and Exit Criteria That Ship"
date: "2026.12.27"
---

## Introduction: Why One-Week Demos Get Stuck in Six-Month Pilots

Load a few dozen PDFs into a vector database, attach an LLM, and an internal RAG demo looks magical by Friday. Then production review starts—and the project quietly freezes.

This **"PoC purgatory"** rarely happens because foundation models aren't smart enough. Almost always, teams hit four structural gaps they postponed during the demo:

1. **Missing Document ACLs**: Demos index everything into one shared bucket, whereas production cannot mix procurement specs with executive reports.
2. **Untrusted Citations & Silent Guessing**: When a user forgets a required spec and the model confidently guesses anyway, domain experts stop using the tool after a single miss.
3. **No Unit Economics**: Without estimating embedding, reranking, and inference cost per 1,000 queries, budget approval stalls.
4. **Open-Ended Scope Creep**: Without written **Exit Criteria** agreed up front, pilots keep expanding without ever graduating.

In the final post of this four-part series, we cover: **① four constraints to clarify before picking a RAG stack, ② the 3-tier spectrum (Vertex AI Search, RAG Engine, and custom agents), ③ a production blueprint inside VPC-SC with 4-layer debugging, and ④ a 4-step PoC-to-production framework.**

---

## 1. Four Constraints to Check Before Choosing a RAG Stack

Locking four practical answers down first usually settles the architecture before any framework debate starts:

1. **Access Control Boundaries (ACLs)**: Can every employee see the same corpus, or must user/group RBAC filter retrieval results at query time?
2. **Query Mix**: Is it pure unstructured document Q&A, or a hybrid blend of SQL specs/history and unstructured PDFs?
3. **Latency and Unit Cost Targets**: What p95 latency (e.g., under 3 seconds) and cost ceiling per 1,000 queries make the service viable?
4. **Operational Ownership**: Is there a dedicated team to tune chunking, embeddings, and eval pipelines—or should managed tooling carry the indexing burden?

---

## 2. Turnkey to Custom: The 3-Tier Enterprise RAG Spectrum

Google Cloud offers three clear tiers for enterprise RAG. The right choice is rarely *"the most customizable"*—it is **the lowest-toil tier that satisfies real domain constraints.**

<figure>
  <img src="/images/rag-three-tier-spectrum.en.svg" alt="Three-tier enterprise RAG spectrum from turnkey Vertex AI Search through balanced Vertex AI RAG Engine to custom Cloud Run LangGraph/MCP agents" />
  <figcaption>Figure 1. Choosing among turnkey, balanced, and custom enterprise RAG stacks by balancing launch speed, ops toil, and workflow control</figcaption>
</figure>

| Dimension | Tier 1 · Vertex AI Search | Tier 2 · Vertex AI RAG Engine | Tier 3 · Custom Agent (`Cloud Run`) |
| :--- | :--- | :--- | :--- |
| **Model** | Turnkey managed enterprise search | Managed RAG runtime / middleware | `LangGraph / MCP` + Vector Search + Model Garden |
| **Control** | Auto connectors, chunking, ACLs, citations | Choose parsing, chunking, embeddings, vector DB | Full orchestration, **follow-up prompts, tools, multi-model** |
| **Strength** | Fastest launch, lowest ops overhead | Sweet spot of flexibility and low toil | Complex rules (SQL + vector + strict verification) |
| **Best Fit** | Internal knowledge bases, support search | Custom chunking/ranking without infra glue | Multi-step agents, bespoke validation, domain workflows |

---

## 3. Production Enterprise RAG Blueprint & 4-Layer Debugging

Combining Post 13 ([Four-Layer Cloud Defense & Shared VPC](/en/posts/13-iam-is-not-enough-vpc-sc-shared-vpc/)) with Post 9 ([LLM Evals Without Ground Truth](/en/posts/09-llm-eval-without-ground-truth/)) yields a clean production blueprint:

<figure>
  <img src="/images/enterprise-rag-vpcsc-architecture.en.svg" alt="Production enterprise RAG architecture behind SSO and Cloud Armor/IAP inside a VPC-SC perimeter connecting Cloud Run, Vertex AI RAG/Search, Gemini, GCS with CMEK/ACL, and BigQuery" />
  <figcaption>Figure 2. Production RAG pairing structured (BigQuery) and unstructured (GCS) retrieval inside a VPC-SC perimeter, backed by Cloud Logging and regression evals</figcaption>
</figure>

When building a procurement and engineering spec search agent from scratch, the same lesson surfaced immediately. Early PoCs benchmarked Neo4j Graph RAG, LangGraph, CrewAI, and MCP—yet stakeholder interviews revealed the real blockers were much simpler: **guessing past missing specs** and **missing verifiable citations**.

Trimming unnecessary orchestration overhead down to a hybrid SQL + document + reranking pipeline—with **① missing-spec follow-up prompts, ② forced top-5 source citations, and ③ factual consistency checks**—cut lookup time from 30–60 minutes down to 2–3 minutes (**90% faster**) and reached steady daily use by 100+ colleagues.

When RAG quality dips in production, isolate layers in order instead of blindly tweaking prompts:
1. **Retrieval**: Chunk size, metadata filters, hybrid search / Ranking API, and Top-K recall.
2. **Generation**: Strict grounding constraints, mandatory citations, and explicit abstention or follow-up questions when inputs are incomplete.
3. **Data Quality**: Stale versions, duplicates, and broken PDF table extraction.
4. **Eval & Feedback**: Automated regression sets and user feedback loops tracking quality before and after every change.

---

## 4. Four Steps to Escape PoC Purgatory

Even strong architectures stall if the pilot itself has no exit ramp. Four disciplined steps turn experiments into shipped systems:

1. **Discovery & Bottleneck Quantification**: Measure minutes/hours lost today and identify every decision maker (executive sponsor, technical champion, security reviewer).
2. **Time-Boxed PoC (2–4 Weeks) With Written Exit Criteria**: Test only the 1–2 riskiest hypotheses against agreed metrics (e.g., top-5 citation accuracy ≥ 90%, p95 latency ≤ 3s, VPC-SC Dry Run pass, unit cost ceiling per 1,000 queries).
3. **Translate Metrics Into Executive Language**: Swap *"reranking precision rose 15 points"* for *"90% faster spec lookup frees recurring procurement review capacity every year."*
4. **Production Handover & Enablement**: Close the pilot with least-privilege IAM, CI/CD, monitoring, budget alerts, hands-on workshops, and runbooks so teams own the system confidently.

---

## 5. Closing: One Thread Across All Four Posts

Looking back across this four-part series — **13 Security Perimeters (`VPC-SC` · `Shared VPC`) → 14 Multicloud (`Cross-Cloud Interconnect` · `BigQuery FinOps`) → 15 Compute & Triage (`Cloud Run` vs. `GKE` · `502/504`) → 16 Enterprise RAG & PoC Strategy** — one principle ties everything together:

**"Great cloud architecture isn't a diagram packed with product logos. It's a diagram that captures constraints, operational toil, and measurable business value inside clear, verifiable boundaries."**

Next time you open a blank whiteboard, write four lines on the left margin first—*compliance, scale, ownership, and exit criteria*. The boxes and arrows that follow become dramatically simpler.

---

### References & Primary Sources
* Google Cloud Architecture Center, [AI and machine learning resources](https://cloud.google.com/architecture/ai-ml)
* Google Cloud Architecture Center, [Well-Architected Framework: AI and ML perspective](https://cloud.google.com/architecture/framework/perspectives/ai-ml)
* Google Developers Blog (KR), [Vertex AI RAG Engine: A Developer's Tool](https://developers.googleblog.com/ko/vertex-ai-rag-engine-a-developers-tool/)
* Google Cloud Docs, [Vertex AI RAG Engine overview](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview)
