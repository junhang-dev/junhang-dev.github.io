---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 17-saved-photo-missing-ai-job-outbox
alt: /posts/17-saved-photo-missing-ai-job-outbox/
category: Architecture
title: "The Photo Was Clearly Saved—So Why Did the AI Never Start Analyzing It?"
subtitle: "From Pub/Sub to Dual Writes, Transactional Outbox, and Idempotency: Preventing Silent Job Loss"
date: "2026.12.31"
---

## Introduction: The Queue Reads Zero, Yet One Photo Vanished

In [Post 4](/en/posts/04-beyond-msa-modular-monolith/), I wrote about deciding where to draw service boundaries while building a drone inspection platform solo: one backend API for web workflows, and a separate container for the Python inference model.

When I redrew that setup on a whiteboard assuming enterprise customers would rely on it, the first idea felt obvious. If the AI server goes down briefly, field engineers should still be able to upload photos—so put Google Cloud Pub/Sub in between.

Then the next question stopped me:

* What if publishing to Pub/Sub itself fails?
* If the photo is already saved but the message never went out, who still knows that photo needs analysis?

Put into a hypothetical outage dashboard, it looks uncomfortable. All numbers below are assumed for illustration:

| Operations Screen | Status |
| --- | --- |
| Photos uploaded | 100 |
| AI analyses completed | 99 |
| AI server health | Healthy |
| Pub/Sub subscription backlog | 0 |

The worker is healthy and the queue is empty. Where did that last photo go?

Over the next three posts, I erase arrows on the whiteboard one by one to see what breaks when a personal project has to run real business operations. Post 17 focuses on **missing jobs**, Post 18 on **recovery**, and Post 19 on **throughput**.

---

## 1. Async Decoupling and Jobs That Disappear Before Entering the Queue

If an upload API waits synchronously for AI inference, any slowdown on the model server stalls field uploads too. Decoupling with messaging splits the path: the API saves the photo and returns promptly, a publisher sends an event to a topic, and a subscription delivers it to the AI consumer.

Trouble starts when two storage writes and a message publish are stitched together sequentially:

1. Save raw photo to object storage.
2. Save inspection record to DB.
3. Process crashes right before publishing to Pub/Sub.

That gap is the **Dual Write Problem**: when updating two separate systems without a shared transaction, one can succeed while the other never happens.

The blind spot shows up in monitoring too. Subscription backlog metrics in [Google Cloud Pub/Sub monitoring](https://cloud.google.com/pubsub/docs/monitoring) track messages **already published** and waiting to be acknowledged. A job that died before publish never entered the topic, so a backlog of zero raises no alarm.

Reversing the order only flips the bug. If you publish first and the DB transaction rolls back, the AI worker receives a ghost message referencing a job ID that does not exist.

---

## 2. My Platform Already Had a Job List

Stepping back from Pub/Sub, I re-read my own drone inspection codebase. The confirmed current design looks like this:

| Component | Verified Behavior |
| --- | --- |
| Object Storage (MinIO) | Stores raw drone photos |
| Relational DB (MySQL) | Stores inspection records and grading state |
| Upload Completion | Checks incomplete upload state and existing objects, then writes photo metadata (`pending`) and upload-completed status in one DB transaction |
| Background Processing | When enabled, polls pending jobs every 1.5 seconds |
| Restart Recovery | Checks in-progress jobs on restart and applies recovery logic |

Even without a message broker, the `pending` rows in MySQL were already serving as a durable to-do list.

That reframes when Pub/Sub is actually worth the extra moving parts. Comparing patterns in the [Pub/Sub overview](https://cloud.google.com/pubsub/docs/overview):

| Scenario | Design Choice | Operational Cost |
| --- | --- | --- |
| One photo consumed only by the AI service | Keep DB job list | Periodic polling and claim locking |
| AI grading, alerts, and thumbnails each need the event independently | Consider Pub/Sub with separate subscriptions | Publishing, retries, and deduplication |
| Multiple workers share the same job type | One subscription with competing consumers | Concurrency and rate-limit tuning |

It echoes the lesson from Post 4: when there is only one consumer, a DB-backed queue keeps complexity low. Messaging pays off once several downstream workflows need the same event at different speeds.

---

## 3. Transactional Outbox—and the Object Storage Gap Outside It

Assume we do add multiple independent subscriptions and bring in Pub/Sub. The standard way to close the DB-to-publish gap is the [Transactional Outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html).

Instead of calling Pub/Sub from the upload handler, the API writes **both the inspection record (`pending`) and a pending event row (outbox) inside a single MySQL transaction**. A separate relay polls unpublished outbox rows, publishes them to Pub/Sub, and marks them sent. If the API dies right after committing—or Pub/Sub is briefly unavailable—the intent remains safely recorded in MySQL for retry.

<figure>
  <img src="/images/outbox-dual-write-flow.en.svg" alt="Diagram combining current drone inspection setup, proposed Pub/Sub and Transactional Outbox extension, and three failure seams across object storage, DB commit, and post-publish acknowledgement" />
  <figcaption>Figure 1. Current setup (grey), proposed extension (blue), and the three seams that still need reconciliation (red dashed). Outbox protects only what lives inside the same DB transaction.</figcaption>
</figure>

There is one boundary worth calling out explicitly:

> The raw photo lives in MinIO (or GCS). Does the DB transaction protect that file too?

No. Outbox atomically pairs rows inside **the same database**. Object storage and MySQL remain separate systems.

Writing the **raw file first, then committing the DB row** is usually safer than marking the DB complete first (which risks claiming a photo exists when the file write failed). Even so, crashing after object upload leaves an **orphan file** unreferenced by any DB row. That is why incomplete-upload checks, existing-object reuse, and periodic orphan cleanup remain necessary alongside Outbox.

---

## 4. What If the Relay Publishes the Same Event Twice?

Outbox prevents silent loss, but introduces a different failure point: what if the relay publishes successfully to Pub/Sub and crashes before marking the outbox row as sent?

On restart, the relay publishes the same event again. Because delivery is at-least-once, consumers need **idempotency**—handling duplicate messages without duplicating business effects.

* Assign a unique job ID when an upload is accepted.
* Have the inference worker or result writer skip or reuse results for an already-completed job ID.
* When a user intentionally triggers re-analysis, issue a fresh job ID rather than reusing the old one.

That keeps retries from overwriting state twice or billing duplicate GPU runs.

---

## 5. Whiteboard Follow-Ups & Fault-Injection Plan

Explaining this design on a whiteboard usually draws four direct questions:

* **"If Pub/Sub goes down for two hours, do field uploads stop?"** No. The API commits only object storage plus the DB transaction (record + outbox). The relay drains pending events once Pub/Sub recovers.
* **"If a message arrives twice, do we pay for AI inference twice?"** Deduplicating by job ID before calling inference prevents duplicate work.
* **"Why add a broker if DB polling already works?"** Keep the DB queue while AI is the sole consumer; introduce Pub/Sub once independent subscriptions or decoupled teams appear.
* **"How do we prove zero photos were missed?"** Reconcile by job ID across upload-completed rows, aging `pending` rows, unpublished outbox rows, and final grading records—never by queue backlog alone.

To verify the implementation, a 100-photo fault-injection test should check four failure points. The pass criterion is being able to account for the final state of **all 100 accepted jobs**:

| Injection Test | What to Verify |
| --- | --- |
| Kill process right after object upload | Orphan files are detected for reuse or cleanup |
| Block publish right after DB commit | Unpublished outbox rows drain once unblocked |
| Kill relay after publish, before mark-sent | Republished event causes no duplicate result |
| Stop AI server temporarily | Uploads continue and pending jobs remain intact |

---

## Closing: The Work Left After Recovery

While reading about delivery failures, I also read AWS's [October 2025 `us-east-1` post-event summary](https://aws.amazon.com/message/101925/). There, an internal Lambda subsystem responsible for polling SQS queues was restored at 4:40 AM PDT, yet clearing the accumulated message backlogs took until 6:00 AM PDT.

That incident is not an example of pre-publish loss. It illustrates a separate reality: **even after systems recover, the backlog still takes time to drain.** I will run the math on that in Post 19.

First comes an even harsher question: if we dutifully stored our pending work in the DB, what happens when the DB and photo store fail together? Post 18 turns to recovery and business continuity.

**Where does my service remember work it has not finished yet?**

---

### References & Primary Sources
* AWS Prescriptive Guidance, [Transactional outbox pattern](https://docs.aws.amazon.com/prescriptive-guidance/latest/cloud-design-patterns/transactional-outbox.html)
* Google Cloud Docs, [Pub/Sub overview](https://cloud.google.com/pubsub/docs/overview)
* Google Cloud Docs, [Monitor Pub/Sub](https://cloud.google.com/pubsub/docs/monitoring)
* AWS, [Summary of the Amazon DynamoDB Service Disruption in the Northern Virginia (US-EAST-1) Region (Oct 2025)](https://aws.amazon.com/message/101925/)
