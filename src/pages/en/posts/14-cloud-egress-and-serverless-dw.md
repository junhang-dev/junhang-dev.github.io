---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 14-cloud-egress-and-serverless-dw
alt: /posts/14-cloud-egress-and-serverless-dw/
category: Architecture
title: "Free to Upload, Painful to Leave: How Cloud Egress Shapes Enterprise Multicloud"
subtitle: "From Cloudflare's Egress Essay and Google's Dremel Paper to Why Enterprises Link Analytics Incrementally Instead of Rewriting Everything"
date: "2026.12.27"
---

## Introduction: Free Going In, Toll Booth on the Way Out

One of the strangest economic rules in cloud computing is **egress pricing**. Uploading terabytes into object storage is usually free. Trying to pull that same dataset back out to the public internet—or to a second cloud—runs straight into a steep exit toll.

Few essays put it more bluntly than Cloudflare's [AWS's Egregious Egress](https://blog.cloudflare.com/aws-egregious-egress/). While underlying bandwidth costs fell steadily over the years, cloud egress fees barely budged, turning large datasets into sticky gravity wells that penalize customers for leaving.

Engineers call this **Data Gravity**. At 100 GB, moving data is effortless. At 100 TB or multiple petabytes, transfer fees, replication time, and consistency risks pull neighboring services toward wherever the data already lives.

Inside real enterprises, pitching *"this platform is better, so let's move everything"* rarely survives the first budget review. A more practical question takes its place:

**"Without relocating all of our data, can we connect the one analytics or AI engine that lowers engineering toil—and is 'pay-per-scan' serverless really always cheaper?"**

---

## 1. Respecting Data Gravity: Selective Links Over Big-Bang Migrations

For an AWS-first company already running EC2, EKS, S3, and RDS reliably, a big-bang migration carries double risk: hefty egress charges plus downtime and retraining costs from rewriting healthy transactional apps.

Pragmatic teams take a reversible path instead: **keep core AWS workloads intact, and attach just one or two high-ROI analytics or AI workloads over private networking first.**

<figure>
  <img src="/images/egress-data-gravity-comparison.en.svg" alt="Horizontal comparison bars showing egress tax and rewrite risk for big-bang full migration vs selective private linkage" />
  <figcaption>Figure 1. As Data Gravity grows, big-bang migrations compound egress and downtime risk. Linking only scoped analytics/AI workloads via private interconnect and caching keeps change reversible.</figcaption>
</figure>

Private connectivity options scale neatly with commitment:
* **Fast PoCs & modest volume**: `HA VPN` builds an encrypted IPsec tunnel quickly over the public internet.
* **Dedicated production bandwidth & SLAs**: Partner or Dedicated Interconnect links on-premises networks, while [Cross-Cloud Interconnect](https://cloud.google.com/network-connectivity/docs/interconnect/concepts/overview) connects AWS and Google Cloud directly over private links.
* **Kubernetes governance without replatforming**: Registering existing Amazon EKS clusters via [GKE Attached Clusters](https://cloud.google.com/kubernetes-engine/multi-cloud/docs) brings policy and configuration baselines under one control plane without moving workloads.

Private links do not erase egress math—they simply make it predictable. Modeling monthly transfer volume and repeat-read caching savings upfront keeps FinOps honest.

---

## 2. From an "Always-On Ledger" to "Instant Insight" — Dremel and Serverless DW

When explaining databases and cloud analytics to non-developers inside my company, one simple analogy always lands fastest:

* **Traditional server DW / RDB**: A ledger sitting under a **24/7 light bulb**. You provision and pay for servers whether anyone runs a query or not, and reshape incoming data before storing it.
* **Serverless analytics (`Athena`, `BigQuery`)**: Keeping raw files in an object-storage warehouse (`S3` / `GCS`) and pulling **instant insight only when you ask**. Almost zero setup, near-zero idle bill.

That mental model traces back to Google's landmark 2010 paper, [Dremel: Interactive Analysis of Web-Scale Datasets](https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets/). The breakthrough was clean separation: **decouple columnar storage from stateless query compute.**

Today, Athena, Snowflake, and Google Cloud [BigQuery](https://cloud.google.com/bigquery/docs/introduction) all inherit that idea. Engineers familiar with `S3 + Athena + Glue` fairly ask what distinguishes BigQuery for day-to-day work. For occasional file queries, both feel similar. The gap opens when **analytics, BI, ML, and generative AI share one pipeline**: BigQuery pairs Dremel compute and Colossus storage directly with BigQuery ML, Vertex AI integrations, and Cross-Cloud Connections with block caching—cutting the glue code teams otherwise maintain by hand.

---

## 3. The "Serverless Means Cheap" Myth — Cost Curves and Four Guardrails

Serverless is convenient, not magically cheap. Leaving queries unguarded can turn a single careless scan into a shocking bill.

<figure>
  <img src="/images/dw-cost-curves-finops.en.svg" alt="Analytics DW cost curves comparing always-on server clusters, serverless on-demand scans, runaway unpartitioned spikes, and capacity slot reservations" />
  <figcaption>Figure 2. On-Demand shines for ad-hoc exploration, yet one unpartitioned SELECT * spikes spend vertically. Steady high-volume workloads cap budgets predictably with slot Reservations.</figcaption>
</figure>

Four practical FinOps guardrails keep serverless analytics predictable:

1. **Ban `SELECT *`**: Columnar engines bill by bytes read—query only the columns you actually need.
2. **Enforce Partitioning and Clustering**: Partition on date/range columns, cluster on common filter keys, and block queries missing partition filters on large tables.
3. **Cache Recurring Aggregations**: Push repetitive dashboard reads into Materialized Views or BI Engine instead of rescanning raw history every five minutes.
4. **Move Steady Scale to Reservations**: Keep exploration on On-Demand, and shift predictable daily pipelines onto capacity-based slot Reservations for a hard budget ceiling.

---

## 4. Closing: Multicloud Is About Gravity and Math, Not Logos

Debating which cloud logo "wins" rarely helps an enterprise sitting on 100 TB of production data. The sharper question is much quieter:

**"Respecting our Data Gravity, where is the lowest-TCO link once we count egress fees and engineering toil honestly?"**

Connecting the single highest-value bottleneck privately—and backing serverless speed with four simple FinOps guardrails—turns multicloud from buzzword sprawl into calm engineering math.

---

### References & Primary Sources
* Cloudflare Blog, [AWS's Egregious Egress](https://blog.cloudflare.com/aws-egregious-egress/)
* Google Research, [Dremel: Interactive Analysis of Web-Scale Datasets (2010)](https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets/)
* Google Cloud Docs, [Cloud Interconnect overview](https://cloud.google.com/network-connectivity/docs/interconnect/concepts/overview)
* Google Cloud Docs, [BigQuery overview](https://cloud.google.com/bigquery/docs/introduction)
* Google Cloud Docs, [GKE Multi-Cloud / Attached Clusters](https://cloud.google.com/kubernetes-engine/multi-cloud/docs)
