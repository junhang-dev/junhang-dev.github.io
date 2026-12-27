---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 15-code-firewall-or-iam-cloud-toil-and-triage
alt: /posts/15-code-firewall-or-iam-cloud-toil-and-triage/
category: Architecture
title: "When Production Breaks, Why Can't You Tell If It's Your Code, the Firewall, or IAM?"
subtitle: "Applying Google SRE's Toil Concept and AWS Builders' Library to Serverless Compute Choices, Batch vs. Real-Time ML, and 60-Second Incident Triage"
date: "2026.12.27"
---

## Introduction: Half a Day Lost—and the Code Was Fine

When you deploy an ML API inside a large enterprise cloud where central teams own IAM and networking, a red error screen rarely points straight at the real culprit. Half a day vanishes trying to tell three completely different problems apart:

* **A bug in your Python application code**
* **A missing outbound/inbound firewall rule (TCP 443) toward a Private API Gateway VPC Endpoint**
* **A missing permission inside your temporary `AssumeRole` credential**

Having lost hours to that exact ambiguity in production, one lesson sticks: spinning up a container takes half a day; the real cost shows up the next morning in **operational toil and blind debugging.**

---

## 1. Launching Containers Is Easy—The Hidden Bill Is Toil

Google's SRE Book chapter [Eliminating Toil](https://sre.google/sre-book/eliminating-toil/) defines **toil** cleanly: *manual, repetitive, automatable operational work with no enduring value that scales linearly with service growth.*

When a Docker Compose pilot graduates toward production, teams often jump reflexively to *"now we need Kubernetes."* Yet without a dedicated platform team, cluster upgrades, node pools, and CNI troubleshooting silently consume far more engineering budget than raw compute bills.

<figure>
  <img src="/images/compute-toil-control-quadrant.en.svg" alt="2x2 matrix plotting Cloud Run/Fargate, GKE Autopilot, GKE Standard/EKS, and Compute Engine/EC2 by Operational Toil vs Infrastructure Control" />
  <figcaption>Figure 1. Balancing operational toil against infrastructure control. Keeping container images in Artifact Registry / ECR lets workloads move right only when concrete limits appear.</figcaption>
</figure>

A calmer starting rule cuts out guesswork:
* **Start Bottom-Left**: For bursty web apps, APIs, and scheduled jobs, default to serverless containers such as **AWS ECS Fargate / Lambda** or **Google Cloud [Cloud Run / Run Jobs](https://cloud.google.com/docs/compute-area/choose-compute-options)** with scale-to-zero billing.
* **Step Gently to the Middle**: Need Kubernetes APIs without managing nodes? [GKE Autopilot](https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run) shifts node toil off your team.
* **Earn the Right Side**: Reach for `GKE Standard / EKS` when Helm, service mesh, steady GPU pools, and a dedicated platform team already exist; use `Compute Engine / EC2` for legacy OS or licensing pins.

---

## 2. Split Batch From Real-Time ML to Contain Blast Radius

Working on internal MLOps pipelines highlights a simple separation rule: **never trap scheduled batch forecasts and interactive simulation APIs on the same serving path.**

* **Batch Path**: A timer (`EventBridge` / `Cloud Scheduler`) wakes a `Batch Worker` (`Lambda` / `Cloud Run Jobs`) to score sensor histories and write results to the DB—zero reason to keep expensive always-on servers hot for once-a-day outputs.
* **Real-Time Path**: Interactive operator calls route strictly through `Private API Gateway → Realtime Worker → Online Endpoint`.
* **Bypass APIs for Heavy Media**: Issue **Signed / Pre-signed URLs** so browsers upload large videos or images straight into object storage instead of choking API container memory.

Pair that split with sane timeouts. As [AWS Builders' Library (Timeouts, retries, and backoff with jitter)](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/) explains, unbounded retries against a slowing endpoint trigger cascading *retry storms* that drag healthy callers down too.

---

## 3. Outside-In Triage: Separating 403 From 502/504 in 60 Seconds

When an outage hits, checking HTTP status class first and walking strictly outside-in ends aimless log hunting:

<figure>
  <img src="/images/cloud-error-triage-tree.en.svg" alt="Decision tree splitting production incidents into Branch A 403/AccessDenied and Branch B 502/504/Timeout, ending in rollback mitigation and blameless postmortem" />
  <figcaption>Figure 2. Outside-in triage tree separating permission denials (403) from path/latency failures (502/504). Always restore service via rollback before chasing root cause.</figcaption>
</figure>

1. **Scope & Recent Change**: Everyone impacted or one segment? Any fresh deploy, firewall change, or IAM update?
2. **Branch A · `403 / AccessDenied`**: Packets arrived and were rejected. Inspect Edge WAF (`Cloud Armor`) logs → `IAM / AssumeRole` expiration or policy → `VPC-SC` Audit Logs.
3. **Branch B · `502 / 504 / Timeout`**: Traffic failed to connect or backends stalled. Walk `Private Endpoint` and two-way firewall (`443/TCP`) → LB health checks → container OOM / timeout / cold start → DB connection pool / slow queries / retry storms.
4. **Mitigate First**: Restore traffic via `Cloud Run Traffic Split` rollback or revision undo before running a blameless postmortem to strengthen alerts.

---

## 4. Closing: Choose Architectures That Fail Loudly and Clearly

Product catalogs are dazzling, yet day-two engineering boils down to two quiet questions: **who absorbs the recurring toil**, and **can we pinpoint a failure in five minutes instead of five hours?**

Start serverless with portable container images, separate batch from real-time inference, and keep the `403` vs. `502/504` triage tree close at hand—your next error screen gets a lot less stressful.

---

### References & Primary Sources
* Google SRE Book, [Eliminating Toil](https://sre.google/sre-book/eliminating-toil/)
* AWS Builders' Library, [Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
* Google Cloud Docs, [Choose compute options](https://cloud.google.com/docs/compute-area/choose-compute-options)
* Google Cloud Docs, [GKE and Cloud Run](https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
