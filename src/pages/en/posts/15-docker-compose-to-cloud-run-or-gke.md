---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 15-docker-compose-to-cloud-run-or-gke
alt: /posts/15-docker-compose-to-cloud-run-or-gke/
category: Architecture
title: "Does the Step After Docker Compose Really Have to Be Kubernetes?"
subtitle: "Choosing Between Cloud Run, GKE, and Compute Engine, Redesigning Drone/Plant ML Pipelines, and Debugging 502/504 Layer by Layer"
date: "2026.12.27"
---

## Introduction: The Over-Engineering Reflex After a Single Server

In an earlier post ([Why Are Amazon and Google Talking About Monoliths Again?](/en/posts/04-beyond-msa-modular-monolith/)), we looked at the RPC tax small teams pay when splitting too early into microservices. The exact same reflex shows up when picking a cloud compute runtime.

The moment a Docker Compose pilot heads toward production, someone inevitably says: *"Guess it's time for Kubernetes."* Yet when a lean product or AI team suddenly inherits cluster upgrades, node pools, CNIs, and ingress policies, **hidden engineering toil** rapidly dwarfs the raw VM invoice.

This post covers four practical decisions: **① three questions to ask before choosing a runtime, ② the Cloud Run vs. GKE vs. Compute Engine spectrum, ③ redesigning real-world drone inspection and plant ML pipelines for lower toil, and ④ a 5-step outside-in playbook for `502/504` production outages.**

---

## 1. Three Questions Before Picking a Compute Runtime

Checking three workload signals usually narrows the runtime decision immediately:

1. **Traffic Shape and Idle Time**: Does demand spike during business hours and drop to zero overnight, or do services stay hot 24/7 with dedicated GPUs?
2. **Kubernetes Platform Maturity**: Is there a dedicated platform team operating Helm, RBAC, and upgrades—or does a small app/AI team handle deployments and on-call end to end?
3. **OS, Kernel, or Mesh Constraints**: Do you genuinely require legacy OS licenses, custom kernel modules, DaemonSets, or complex sidecar service meshes?

---

## 2. Start With Lowest Toil, Add Control Only When Needed

A clean cloud principle is simple: **start with serverless containers and earn Kubernetes complexity only when concrete limits show up.** Storing standard Docker images in `Artifact Registry` preserves portability if a workload later graduates from Cloud Run to GKE.

<figure>
  <img src="/images/compute-selection-spectrum.en.svg" alt="Compute selection spectrum from lowest-toil Cloud Run through GKE Autopilot/Standard to highest-control Compute Engine over shared Artifact Registry" />
  <figcaption>Figure 1. Balancing engineering toil against infrastructure control. Keeping container images in Artifact Registry lets workloads move from Cloud Run to GKE without rewrites.</figcaption>
</figure>

| Dimension | Cloud Run / Cloud Run Jobs | GKE (Autopilot / Standard) | Compute Engine (GCE) |
| :--- | :--- | :--- | :--- |
| **Best Fit** | Stateless web/API, bursty traffic, event-driven jobs | Large microservices, Helm/Argo CD/Mesh, steady GPUs | Legacy OS, special licenses, lift-and-shift |
| **Ops Toil** | **Very Low** (fully managed serverless) | Low (Autopilot) to Moderate (Standard) | High (patching, scaling, HA self-managed) |
| **Billing** | Active request time · **Scale-to-zero** | Autopilot pod requests + cluster management fee | Continuous uptime (CUD/SUD discounts) |
| **Migration Tip** | Default starting point for PoC → prod (unified with `Cloud Run functions`) | Natural fit for EKS/K8s platform teams | Phase 1 fast move before modernizing |

---

## 3. Practical Redesign: Drone Inspection Web & Plant ML Pipelines

Re-architecting two real industrial workloads on Google Cloud shows how compute and data choices lock together:

<figure>
  <img src="/images/drone-plant-ml-serverless-pipeline.en.svg" alt="Dual-lane architecture with Lane A separating plant OT batch and real-time ML inference and Lane B showing Cloud Run drone web with Signed URL direct uploads and HITL retraining" />
  <figcaption>Figure 2. Separating daily batch from real-time inference for plant ML (top), and offloading heavy drone media via Signed URLs with an event-driven HITL loop (bottom)</figcaption>
</figure>

### ① Drone Inspection Web Platform (Docker Compose → Cloud Run)
Running Next.js, Node.js, FastAPI, MySQL, and MinIO inside one Compose host accelerates hackathons, but heavy video uploads quickly choke API memory. Moving to managed primitives splits the pressure cleanly:
* **Independent Services**: Deploy Next.js/Node.js and FastAPI as two `Cloud Run` services for separate autoscaling and scale-to-zero savings.
* **Direct Media Uploads**: Issue **Cloud Storage Signed URLs** so browsers upload hundreds of megabytes straight to GCS—completely bypassing the API tier.
* **Async Processing & HITL Loop**: Trigger `Eventarc / Pub/Sub` → `Cloud Run Jobs` for thumbnails and metadata; feed human-verified inspection labels into `Vertex AI Pipelines` for retraining and registry promotion.

### ② Plant Sensor & Catalyst ML (Batch vs. Real-Time Split)
Once-a-day forecasts (like catalyst life prediction) and interactive operator simulation APIs should not share the same always-on serving tier:
* **Batch Forecasts**: Run `Cloud Scheduler + Cloud Run Jobs` (or Vertex AI Batch Prediction) only for the minutes required.
* **Low-Latency Simulation APIs**: Keep interactive inference on `Cloud Run` or Online Endpoints, watched by `Vertex AI Model Monitoring` for drift alerts and retraining triggers.
* **OT Boundaries & Fallbacks**: Pull plant RTDB data one-way over private links inside VPC-SC, keeping deterministic rule fallbacks active if a model endpoint degrades.

---

## 4. Debugging 502/504 Outages: Five Steps Outside-In

Even well-designed architectures eventually slow down or throw `502 / 504`. Isolating layers strictly from the edge inward cuts mean time to recovery sharply:

1. **Scope & Recent Changes**: All users or one region/group? Any fresh deploys, firewall edits, or IAM updates?
2. **DNS & Edge (`Cloud Armor`)**: Did requests reach the load balancer, or did WAF rules drop legitimate traffic?
3. **Cloud Load Balancing**: Separate `5xx` proxy codes from failing backend health checks.
4. **App / Container (`Cloud Run` · `GKE`)**: Inspect `Cloud Logging` and `Cloud Trace` for OOM kills, timeouts, cold starts, or concurrency saturation.
5. **IAM · VPC-SC · DB**: Check `Cloud Audit Logs` for `PERMISSION_DENIED` (IAM or perimeter violations) and inspect `Cloud SQL` connection pools or slow queries.

Always **mitigate before deep-diving**: roll back via `Cloud Run Traffic Split` (or GKE `rollout undo`), raise instance caps, or bypass a bad edge rule first—then follow up with a blameless postmortem to tighten alerts and CI checks.

---

## 5. Closing: Starting Small Is Easier Than Unwinding Complexity

Kubernetes is clearly the right choice when you genuinely need cluster-level control. Just avoid paying Kubernetes ops tax on day one simply because *"we might need it someday."*

* **Default Baseline**: Launch stateless APIs, web apps, and event jobs on `Cloud Run` backed by `Artifact Registry`, moving to `GKE` only when mesh, Helm, or steady GPU workloads justify it.
* **Separate Heavy Paths**: Bypass API servers with `Signed URLs`, and split ML batch jobs from low-latency online endpoints.
* **Systematic Triage**: Isolate `502/504` from Edge → LB → App → IAM/VPC-SC → DB, mitigating via rollback before root-cause analysis.

In our fourth and final installment, we'll examine **why polished RAG demos stall in PoC purgatory before reaching production**—comparing `Vertex AI Search`, `RAG Engine`, and custom agent stacks alongside clear **PoC exit criteria**.

---

### References & Primary Sources
* Google Cloud Docs, [Choose compute options](https://cloud.google.com/docs/compute-area/choose-compute-options)
* Google Cloud Docs, [GKE and Cloud Run](https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run)
* Google Cloud Docs, [Cloud Run functions overview](https://cloud.google.com/run/docs/functions/overview)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
