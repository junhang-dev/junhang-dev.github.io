---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 06-two-sided-matching-market
alt: /posts/06-two-sided-matching-market/
category: Architecture
title: "Why Can't a Dating App Just Use Netflix's Recommender?"
subtitle: "Reciprocal Probability, Popularity Collapse, and Controlling Rivalrous Attention in Two-Sided Matching Markets"
date: "2026.12.09"
---

## Introduction: Offline AUC Hit 0.85—So Why Is the Marketplace Drying Up?

At 10 PM on a Friday night, two people open the same dating app. User A sees a `99+` badge of incoming likes—far too many to read, let alone reply to meaningfully. At the exact same moment, User B has spent a week swiping with zero matches. User A closes the app out of fatigue; User B uninstalls it out of frustration.

Judged purely by a textbook recommender evaluation, that model might look stellar. It predicted who User A would be attracted to and accurately surfaced profiles User B wanted to swipe right on. Offline AUC on historical clicks and swipes could easily clear 0.85.

Yet in production, the marketplace collapses from both ends. The structural rules governing **two-sided matching marketplaces** break the assumptions baked into conventional **single-sided consumption recommenders** like Netflix or Spotify.

Framing two-sided matching merely as *"more accurate personalization"* leads straight into that collapse. At its core, a matching engine is not just predicting taste—it is a **real-time supply-demand controller allocating a scarce, rivalrous resource: human attention and reply capacity.**

---

## 1. Movies Never Reject You: Rivalrous Attention and the Limits of Probability Multiplication

Classical recommender systems begin with **Collaborative Filtering** and **Matrix Factorization**, modeling a giant user-item interaction matrix $Y$ as a low-rank product of latent user and item embeddings ($U, I$):

$$Y \approx U I^T, \qquad \text{rank}(Y) = k \ll \min(n, m)$$

That formulation thrives in streaming and e-commerce because the recommended goods are **non-rivalrous** or infinitely replicable. Watching a film does not prevent a million other subscribers from pressing play on the exact same film at the exact same second. More importantly, a movie never declines the viewer. Predicting a one-way preference score $\hat{y} = P(A \text{ likes } B)$ is sufficient.

Drop that logic into a dating app or a marketplace like Airbnb, and two structural constraints take over immediately:

1. **Mutual Consent Is Required**: Even if User A has a 95% probability of liking User B, if User B only has a 1% probability of liking User A back, the connection never happens. The atomic prediction shifts from one-way interest to **reciprocal joint probability**: $P(A \to B) \times P(B \to A)$.
2. **Human Attention Has a Hard Capacity Cap**: One person can only sustain a small number of real conversations per day. Every like sent to an overloaded profile consumes attention capacity without creating a viable match.

A common first fix engineers try is simply replacing the ranking score with $P(A \to B) \times P(B \to A)$. In production, however, naive probability multiplication still triggers **Popularity Collapse**. Because profiles in the top 1–5% earn exceptionally high $P(A \to B)$ across nearly the entire user pool, their product scores remain systematically higher than tail profiles—even when they already sit far past their human reply ceiling. Once inbound volume crosses that capacity cap, offline match probability and real-world conversation rates diverge sharply.

<figure>
  <img src="/images/matching-exposure-collapse.en.svg" alt="Exposure Distribution With vs. Without Marketplace Balancing" />
  <figcaption>Figure 1. Popularity collapse under unconstrained ranking (left) vs. capacity-aware exposure balancing across the user pool (right)</figcaption>
</figure>

This is why platforms such as Airbnb (in its KDD marketplace ranking work) and Hinge (adapting the Nobel-winning Gale–Shapley stable matching framework for *Most Compatible*) formulate matching not as independent top-$K$ accuracy, but as **constrained optimization over global market liquidity and exposure equity**.

---

## 2. Why Hundreds of Thousands of Rules Rot (Staleness) and What Two-Tower Actually Buys You

Global matching platforms rarely start with deep neural recommenders. As Hyperconnect's engineering team documented around Azar, early matching engines typically begin as **hand-crafted heuristic scoring rules**:
* Shared language: `+10`, same age bracket: `+25`
* Recent abuse report: `-10,000`
* Incompatible device languages: $-\infty$ (hard block)

At small scale, heuristics are transparent and fast to ship. As the product expands across dozens of countries and user acquisition channels shift, those rules swell into **hundreds of thousands of lines of brittle logic** and suffer from **staleness**. Incoming cohorts behave differently from last quarter's cohort; tuning a weight to rescue match rates in Japan unexpectedly breaks exposure balance in another region.

The decisive reason teams move from rule engines to ML pipelines is not algorithmic elegance—it is building a **continuous training pipeline** that absorbs distribution shift automatically without manual threshold tuning.

Inside that pipeline, **Two-Tower architectures** serve a specific systems role. Pure matrix factorization struggles with brand-new users (cold start) and shifting session context. Separating representations into a **User Tower (Sender)** and a **Peer Tower (Receiver)** allows each side to fuse latent IDs, side profile attributes, and **live behavioral sequences** independently—computing reciprocal compatibility across millions of candidates within milliseconds via vector inner products ($\otimes$) or interaction layers.

---

## 3. Not All `Like = 1` Labels Weigh the Same: Decoupling Selectivity Bias

Switching to a Two-Tower network does not automatically produce calibrated preference signals. One of the subtlest failure modes in two-sided matching data is **asymmetric label weight across users**:

* **User X (Low Selectivity)**: Swipes right on 90 out of 100 profiles without reading bios.
* **User Y (High Selectivity)**: Reads carefully and sends likes to only 3 out of 100 profiles.

Both actions log `like = 1` in the interaction table. If the model treats those labels as equal ground truth without decoupling **outgoing selectivity bias** from **peer latent attractiveness**, training loss gets dominated by noisy high-volume swipers while high-precision signals from selective users get drowned out.

<figure>
  <img src="/images/matching-two-tower-bias.en.svg" alt="Decoupling Selectivity Bias and Latent Attractiveness in Two-Tower Matching" />
  <figcaption>Figure 2. Separating sender selectivity bias from receiver attractiveness and reply capacity inside a Two-Tower matching model</figcaption>
</figure>

Production systems also have to reconcile the gap between **stated preferences** and **revealed preferences**. As Hinge's recommendation design highlights, users frequently configure explicit filters that contradict whom they actually linger on, like, and message in practice. A robust matcher discounts noisy binary swipes and weights **high-signal behavioral sequences**—dwell time, specific photo/prompt likes, and conversation initiation—while explicitly calibrating each sender's baseline like rate.

---

## 4. The Three-Stage Funnel—And the Controller That Intentionally Breaks Local Optima

Scoring every possible pair ($N \times N$) across tens of millions of active users in real time is computationally impossible. Instead, production matching systems split latency budget and marketplace governance across a **three-stage funnel**.

<figure>
  <img src="/images/matching-three-stage-funnel.en.svg" alt="Three-Stage Two-Sided Matching Funnel" />
  <figcaption>Figure 3. Splitting millisecond retrieval and real-time reciprocal ranking (Stages 1–2) from global marketplace balancing (Stage 3)</figcaption>
</figure>

### Stage 1 · Retrieval (Millions → Thousands)
Geospatial indexing, hard constraints (age range, language, blocklists), and Approximate Nearest Neighbor (ANN) search over cached Two-Tower embeddings prune the global pool down to a few thousand candidates per user in milliseconds.

### Stage 2 · Two-Sided Ranking (Thousands → Tens)
Freshness dominates here. Three-day-old batch profile summaries cannot tell you whether a candidate opened the app two minutes ago and is actively replying. As Hyperconnect demonstrated with its Apache Flink real-time stream-join architecture, combining live session events with long-term embeddings lets GBDTs, cross-networks, or reciprocal models (such as CUPID) score **$P(A \to B) \times P(B \to A)$** alongside expected conversation quality—calibrated for selectivity bias.

### Stage 3 · Marketplace Balancing (The Global Controller)
The most counterintuitive layer sits at the very end. Serving Stage 2's top-ranked candidates straight to the UI immediately recreates the head overload shown in Figure 1. Stage 3 intentionally **overrides local rank order to protect global marketplace equilibrium**:
* **Inbound Exposure Caps**: Dynamically throttling exposure for profiles whose pending inbound queue already exceeds human reply capacity.
* **Cold-Start Exploration Slots**: Reserving controlled feed slots for newer or under-exposed profiles so the system gathers reciprocal feedback before starving them out.

From User A's local viewpoint, their #1 theoretical match might shift down a few slots. Across the ecosystem, however, throttling dead-end queues raises real reply probability and prevents the tail of the marketplace from draining away.

---

## 5. Closing: Control Loops Before Model Complexity

When first exploring two-sided matching systems, deep cross-networks and real-time embedding pipelines steal the spotlight. Yet in production, whether a marketplace thrives or stalls usually hinges on three control questions sitting outside the neural architecture:

* **Is local score maximization starving tail liquidity by overflowing top profiles' reply capacity?**
* **Are all `Like = 1` events treated as equal truth, letting low-selectivity noise drown out selective intent?**
* **How much local ranking optimality is the system willing to trade at Stage 3 to sustain global match equity?**

Single-sided recommenders solve an **inference problem over user taste**. Two-sided matching engines solve a **control problem over finite, mutual human attention**.

Still, Stage 2's ranker has to optimize *something*. Why does boosting swipe or match counts—and even offline AUC—so often correlate with worse long-term retention after launch? In [Part 2 (Offline AUC Went Up—So Why Did Revenue Drop?)](/en/posts/07-ml-objective-and-utility-modeling/), I unpack proxy metric failure, business problem relaxation, and how teams align training objectives with true ecosystem **utility modeling**.

---

### References & Primary Sources
* Hyperconnect Tech Blog, [Beyond Collaborative Filtering: ML Modeling at Hyperconnect AI](https://hyperconnect.github.io/2024/10/21/beyond-collaborative-filtering.html)
* Hyperconnect Tech Blog, [Inside Azar's Recommendation Model (CUPID)](https://hyperconnect.github.io/2024/11/19/azar-recommendation-model.html)
* Hyperconnect AI (ICDM Workshops 2024 Oral), [CUPID: A Real-Time Session-Based Reciprocal Recommendation System](https://arxiv.org/abs/2410.18087)
* Hyperconnect Tech Blog, [Building a Flink-Based Real-Time Stream Join Service for AI Recommendations](https://hyperconnect.github.io/2025/06/11/azar-flink-real-time-stream-join-service.html)
* Airbnb Engineering, [Airbnb Engineering and Data Science at KDD](https://medium.com/airbnb-engineering/airbnb-engineering-and-data-science-at-kdd-2018-1f53a97b896e)
* Tinder Tech Blog, [Meet the Tinder Machine Learning Team](https://medium.com/tinder/meet-the-tinder-machine-learning-team-carlos-gutierrez-742b8e2d749f)
* Gale, D., & Shapley, L. S. (1962), *College Admissions and the Stability of Marriage*, The American Mathematical Monthly (foundational matching theory adapted by Hinge's *Most Compatible* engine)
