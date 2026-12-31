---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 18-daily-backups-three-day-outage-rto-rpo
alt: /posts/18-daily-backups-three-day-outage-rto-rpo/
category: Architecture
title: "We Backed Up Every Day—So Why Was Operations Frozen for Three Days?"
subtitle: "Lessons from GitHub's 43-Second Outage and 24-Hour Recovery: RTO/RPO, HA vs. DR, and Cross-Store Skew"
date: "2026.12.31"
---

## Introduction: The Backups Survived, Yet Shipping Stopped

[Post 17](/en/posts/17-saved-photo-missing-ai-job-outbox/) focused on keeping pending jobs safe inside the database. The next question is blunt: what happens if the database and photo store fail together?

Consider a hypothetical Manufacturer A (all timestamps and assumptions below are for illustration). Daily backups ran cleanly. At 3:00 AM Monday, a major outage hit.

| System | Last Recoverable Point |
| --- | --- |
| Raw inspection photos | Monday 00:00 |
| Inspection DB & grading records | Monday 02:00 |
| Outage start | Monday 03:00 |

When the DB came back, grading records finished at 01:30 reappeared—but clicking those records showed missing photos. Release engineers cannot approve shipment without inspecting the originals.

* **Day 1**: Restore servers, database, and object storage backups.
* **Day 2**: Pull surviving originals off field devices and reconcile row by row against the DB.
* **Day 3**: Re-inspect unrecoverable lots and re-run approval.

Every backup log was green. So why did shipping sit idle for three days?

---

## 1. How a 43-Second Network Cut Became a 24-Hour Incident

A real-world version of this gap appears in [GitHub's October 21, 2018 post-incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/). Connectivity between GitHub's US East Coast network hub and its primary data center was restored in **43 seconds**, yet degraded service lasted **24 hours and 11 minutes**.

GitHub backed up MySQL every four hours and tested restores daily. Even so, rebuilding an entire cluster from remote blob storage took hours—downloading multiple terabytes, decompressing, checksumming, loading new MySQL hosts, syncing replicas, and resolving inconsistencies all consumed real wall-clock time.

"Backups exist" and "operations are back" are two very different milestones.

---

## 2. Ask Two Questions Before Picking Hardware: RTO and RPO

Before debating cloud topologies, customer alignment starts with two numbers:

| Metric | Question for the Customer |
| --- | --- |
| **RTO** (Recovery Time Objective) | How long can this workflow stay down? |
| **RPO** (Recovery Point Objective) | How many minutes of recent data can we afford to lose? |

Different workflows inside the same plant rarely share the same tolerance. Assume Manufacturer A agrees on:

| Workflow | Assumed RTO | Assumed RPO | Rationale |
| --- | --- | --- | --- |
| Production orders & logs | 30 min | 5 min | Stops the line directly |
| Inspection photos & grading | 4 hr | 1 hr | Partial manual fallback possible |
| Monthly analytics reports | 24 hr | 24 hr | Safe to recompute the next day |

Dependencies override isolated numbers. If inspection sign-off is required before shipping, a four-hour inspection outage stalls shipping for four hours too. In the opening scenario, raw photos rolled back three hours (to 00:00)—already missing the assumed 1-hour RPO.

---

## 3. HA and DR Protect Against Different Failures

On a whiteboard, **High Availability (HA)** and **Disaster Recovery (DR)** often get blurred together:

| Dimension | HA (High Availability) | DR (Disaster Recovery) |
| --- | --- | --- |
| Goal | Minimize downtime on localized faults | Restore operations after major disasters |
| Typical cause | Single host or zone failure | Regional outage, widespread corruption |
| Mechanism | Redundancy, automatic failover | Separate recovery site, backup restore, runbooks |
| Catch | Accidental deletes replicate too | Restore speed must be proven by drills |

One question clarifies the boundary instantly:

> If an admin accidentally drops the inspection table and replication copies that drop to the standby DB, what saves you?

HA keeps running when hardware dies, not when data is logically corrupted. Backups and point-in-time recovery (PITR) rewind mistakes, at the cost of restore downtime. Replication and backups solve separate classes of failure.

---

## 4. Restoring Photos and DB Separately Created Two Different Realities

The real three-day drag came from **point-in-time skew between stores**.

<figure>
  <img src="/images/dr-rto-rpo-skew-timeline.en.svg" alt="Recovery timeline for hypothetical Manufacturer A showing 00:00 photo backup, 02:00 DB backup, 03:00 outage, 07:00 inspection RTO target, and operational dependency chain to resume shipping" />
  <figcaption>Figure 1. Top: recovery points and the 2-hour skew zone. Bottom: operational dependency chain required before shipping actually resumes. All numbers are assumed.</figcaption>
</figure>

When two stores recover to different timestamps, three mismatches appear:

1. Grading row exists, raw photo is missing.
2. Raw photo exists, inspection row is missing.
3. AI prediction survives, but subsequent human sign-off is gone.

The third case connects straight back to [Post 10](/en/posts/10-game-ai-to-inspection-triage/). Re-running the model reproduces AI scores, not a human engineer's final approval.

A natural pushback is: *"Why not rewind the DB via PITR to 00:00 to match the photo store?"* That aligns the timestamps—at the price of **discarding two hours of valid DB records and human approvals (00:00–02:00)**. Choosing between reconciling skew versus rolling everything back is a business-loss decision, not purely a technical one.

Recording photo ID, inspection ID, content checksum, and human approval history upfront makes post-recovery reconciliation mechanical instead of guesswork.

---

## 5. Manual Fallbacks, Boundaries, and Cost Trade-Offs

Field teams cannot simply freeze while servers rebuild. Practical DR plans specify **manual fallback procedures** alongside infrastructure steps:

* Issue temporary inspection IDs and keep raw photos safely on field devices.
* Continue only steps covered by pre-approved manual procedures.
* Hold shipments missing mandatory verification records.
* Reconcile temporary logs after recovery without duplicates, with a named approver for resuming normal ops.

Cost follows the three tiers in Google Cloud's [Disaster recovery planning guide](https://cloud.google.com/architecture/dr-scenarios-planning-guide):

| Strategy | Steady-State Cost | Recovery Profile |
| --- | --- | --- |
| Cold (backup & rebuild on demand) | Low | Slowest; provisioning + restore time |
| Warm / Pilot Light (scaled-down standby) | Medium | Moderate; scale-up + cutover needed |
| Hot (active separate environment) | High | Best suited for tight RTOs |

Two earlier posts apply directly here: verify that the DR environment keeps the same **IAM and data perimeter** ([Post 13](/en/posts/13-why-cloud-data-leaks-past-iam/)), and factor in **cross-region replication storage plus egress fees** ([Post 14](/en/posts/14-cloud-egress-and-serverless-dw/)) before promising a five-minute recovery target.

---

## 6. Whiteboard Follow-Ups & Recovery Drill Checklist

Four common questions and concise answers:

* **"We back up daily—why can't we meet a 1-hour RPO?"** Backup cadence defines maximum data loss; tighter RPOs require incremental logs or continuous replication.
* **"If we keep a server in another region, are accidental deletes solved?"** Not by live replication alone—immutable backups or PITR are still needed.
* **"Do we measure RTO when the DB boots or when work resumes?"** When the actual business action (e.g., shipment approval) works again.
* **"Can we recover only production in 30 minutes and delay the rest?"** Only if no hard dependency blocks it; mandatory inspection gates tie their targets together.

Following the spirit of Google Cloud's [data-loss recovery testing guide](https://cloud.google.com/architecture/framework/reliability/perform-testing-for-recovery-from-data-loss), one test drill should intentionally restore photos and DB to mismatched timestamps and measure five items:

| Drill Metric | Criterion |
| --- | --- |
| DB restore time | Restore start until basic query works |
| Business recovery time | Outage start until real sign-off resumes |
| Actual data loss | Gap between last intact record and outage start |
| Consistency mismatches | Count of broken photo / DB / approval links |
| Manual log re-entry | Temporary records merged with zero drops or dupes |

---

## Closing: When Recovery Triggers the Next Surge

Daily backup logs feel reassuring, yet recovery time remains a guess until measured once in a drill.

Once the servers finally come back, a different wave hits: tens of thousands of photos queued in the field during the outage start arriving at once. Can we just crank autoscaling to the ceiling? Post 19 runs the numbers on connection pools and throughput limits.

**If everything stopped right now, when could field teams actually get back to work?**

---

### References & Primary Sources
* GitHub Blog, [October 21 post-incident analysis](https://github.blog/news-insights/company-news/oct21-post-incident-analysis/)
* Google Cloud Architecture Center, [Disaster recovery planning guide](https://cloud.google.com/architecture/dr-scenarios-planning-guide)
* Google Cloud Well-Architected Framework, [Perform testing for recovery from data loss](https://cloud.google.com/architecture/framework/reliability/perform-testing-for-recovery-from-data-loss)
