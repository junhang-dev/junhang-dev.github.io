---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 19-scaling-servers-kills-db-connection-pool-backpressure
alt: /posts/19-scaling-servers-kills-db-connection-pool-backpressure/
category: Architecture
title: "Traffic Grew 100x—So Why Does Scaling Servers 100x Crash Faster?"
subtitle: "From Cloud Run Autoscaling to DB Connection Pool Budgets, Backpressure, and Post-Outage Backlog Math"
date: "2026.12.31"
---

## Introduction: Ten Instances × Pool of Ten Means How Many Connections?

This post started from a real pause while studying Cloud Run. Imagine setting minimum instances to `0` and maximum instances to `10`.

Scaling to zero when idle and bursting to ten under load made sense. Then I hit a database snippet recommending a **"connection pool of 10."** There is only one database—so what does a pool of 10 actually mean, and what happens once Cloud Run scales to 10 instances?

Users, concurrent HTTP requests, and open DB connections are three different numbers. Separating them is the starting point for sizing a system safely.

---

## 1. DB Connection Pools and Cloud Run Concurrency

When building a small app against one DB, it is easy to picture one connection per request. In practice, opening a fresh TCP session and authenticating every request is expensive, so apps keep a **connection pool** ([Cloud SQL for MySQL connection guide](https://cloud.google.com/sql/docs/mysql/manage-connections)): a small set of reusable connections checked out briefly per query and returned immediately.

Layer Cloud Run **concurrency** on top and the picture clicks. One Cloud Run instance can serve dozens of HTTP requests at once (80 by default), while its pool holds only, say, 6 DB connections. Extra queries wait briefly for a returned connection. Because typical SQL queries finish in a few milliseconds, 6 connections can serve far more than 6 concurrent HTTP requests.

---

## 2. The 10 Instances × Pool 10 Trap

Here is a quick back-of-the-envelope budget (all numbers assumed for illustration):

| Parameter | Assumed Value |
| --- | --- |
| DB max connections | 100 |
| Reserved for admin & other services | 20 |
| Web API connection budget | 80 |
| Cloud Run max instances | 10 |

With one pool per instance, worst-case demand is `instances × pool_size`:

| Instances | Pool Size | Max Demand | vs. 80 Web Budget |
| --- | --- | --- | --- |
| 1 | 10 | 10 | Safe |
| 5 | 10 | 50 | Safe |
| 10 | 10 | 100 | **Over budget (+20 short)** |
| 10 | 6 | 60 | 20 headroom |
| 100 | 6 | 600 | **Exceeds DB limit** |

Real budgets need extra margin. As documented in [Cloud Run instance autoscaling](https://cloud.google.com/run/docs/about-instance-autoscaling), sharp bursts or revision rollouts can briefly push active instances past the configured maximum.

Once connections saturate, autoscaling feeds the fire:

> More requests → more instances → DB contention → slower queries → longer waits → more scaling and retry pressure

[Post 15](/en/posts/15-code-firewall-or-iam-cloud-toil-and-triage/) covered retry storms; here, even well-behaved traffic plus autoscaling alone can tip a shared DB over.

*"Why not bump DB max connections to 1,000?"* Each open connection reserves DB memory, and heavy concurrency triggers CPU context switching and lock contention that can *lower* throughput. **Connection count is not throughput.**

---

## 3. Holding a DB Connection During a 10-Second AI Call (A Hypothesis to Measure)

Applied to the drone inspection platform, here is a hypothesis worth load-testing—not a claim of an existing bug:

| Design A (Risk Hypothesis) | Design B (Candidate Fix) |
| --- | --- |
| Acquire DB connection | Acquire DB connection |
| Read inspection row | Read inspection row |
| **Wait 10s for AI inference (held)** | **Release DB connection** |
| Write result | Wait 10s for AI inference |
| Release DB connection | Re-acquire, verify state, write result |

Design B cuts connection hold time back to milliseconds. Because another user could update the job state during those 10 seconds, the write step must re-check that the state is still valid before saving.

One tie-in to [Post 17](/en/posts/17-saved-photo-missing-ai-job-outbox/): the current platform polls pending jobs every 1.5 seconds when background processing is enabled. If dropped directly into **Cloud Run with `min-instances=0`**, nothing wakes a sleeping instance when no HTTP request arrives. Moving off always-on polling requires an explicit trigger such as Cloud Scheduler, Cloud Tasks, or a Pub/Sub push subscription.

---

## 4. Why Services Slow Down Again After Recovery

AWS's [October 2025 `us-east-1` post-event summary](https://aws.amazon.com/message/101925/) highlights a classic recovery choice. While EC2 launch impairment left some Lambda internal systems under-scaled, AWS **throttled Event Source Mappings and asynchronous invocations to protect latency-sensitive synchronous calls**. After capacity recovered at 11:27 AM PDT, throttles were lifted gradually until backlogs cleared at 2:15 PM PDT.

A simple assumed model shows why opening the floodgates backfires (constant inflow, no retry failures):

* Steady new inflow: 100 jobs/s
* Outage duration: 10 min (0 jobs/s) → **Backlog: 60,000 jobs**
* Safe total capacity after recovery: 120 jobs/s

Dividing `60,000 ÷ 120` suggests ~8 minutes, but 100 new jobs/s keep arriving. Net drain capacity is only `120 − 100 = 20 jobs/s`. Clearing 60,000 jobs takes `60,000 ÷ 20 = 3,000 s`—**a 10-minute outage lingers for 50 minutes.**

<figure>
  <img src="/images/db-pool-and-backlog-drain.en.svg" alt="Top panel compares pool 10 versus pool 6 across 10 Cloud Run instances against an 80-connection DB web budget. Bottom panel shows 100 jobs/s new inflow plus 60,000 queued jobs draining at 20 jobs/s net capacity over 50 minutes." />
  <figcaption>Figure 1. Top: DB connection budget. Bottom: post-outage throughput budget (all numbers assumed). Track both separately rather than converting one into the other.</figcaption>
</figure>

| Safe Total Capacity | New Inflow | Net Backlog Change | Time to Clear |
| --- | --- | --- | --- |
| 80 jobs/s | 100 jobs/s | +20/s **growing** | Never clears |
| 100 jobs/s | 100 jobs/s | 0/s | Stuck flat |
| 120 jobs/s | 100 jobs/s | −20/s | 50 min |
| 150 jobs/s | 100 jobs/s | −50/s | 20 min |
| 200 jobs/s | 100 jobs/s | −100/s | 10 min |

---

## 5. Backpressure and Deciding What to Scale

Keeping systems upright during catch-up calls for **backpressure**—feeding work only as fast as downstream DBs and models can safely absorb it, a core theme in AWS Builders' Library's [Avoiding insurmountable queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/):

* Protect headroom for live field uploads and reads first.
* Rate-limit queued AI backfill jobs.
* Ramp throughput upward gradually while watching DB latency and error rates.
* Throttle backfill first if live latency climbs again.

Before bumping instance limits, match the symptom to the bottleneck:

| Observed Signal | First Action to Investigate |
| --- | --- |
| High API CPU, healthy DB headroom | Scale API instances |
| Long wait to borrow a DB connection | Check pool size, hold time, and leaks |
| Rising DB CPU and query latency | Check slow queries, indexes, DB tier |
| Only AI inference queue wait grows | Scale AI workers / inference capacity |
| Backfill slows live requests | Add rate limits and priority separation |
| New inflow persistently exceeds capacity | Add capacity or shed/shape inflow |

Planned load tests vary instances (`1→5→10`), pool size (`3→6→10`), AI delay (`1→5→10s`), steady inflow during recovery, and rate-limiting on/off. Alongside averages, watch **p95 latency** (the 95th fastest out of 100 requests) to spot the actual inflection point where adding servers stops raising throughput.

---

## Closing: One Thread Across Posts 17–19

Erasing arrows on the whiteboard left three plain questions:

* **[Post 17 · Durability](/en/posts/17-saved-photo-missing-ai-job-outbox/)**: Where does my service remember work it has not finished yet?
* **[Post 18 · Recovery](/en/posts/18-daily-backups-three-day-outage-rto-rpo/)**: If everything stopped right now, when could field teams actually get back to work?
* **Post 19 · Throughput**: How many jobs per second can my service safely handle today?

All three began with cloud-study puzzles and ended back at concrete numbers for a system I built myself. The next step is replacing the assumed numbers above with real load-test and drill measurements.

---

### References & Primary Sources
* Google Cloud Docs, [About instance autoscaling (Cloud Run)](https://cloud.google.com/run/docs/about-instance-autoscaling)
* Google Cloud Docs, [Manage database connections (Cloud SQL for MySQL)](https://cloud.google.com/sql/docs/mysql/manage-connections)
* AWS Builders' Library, [Avoiding insurmountable queue backlogs](https://aws.amazon.com/builders-library/avoiding-insurmountable-queue-backlogs/)
* AWS, [Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region (Oct 2025)](https://aws.amazon.com/message/101925/)
