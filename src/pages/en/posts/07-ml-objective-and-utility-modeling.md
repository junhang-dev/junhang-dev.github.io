---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 07-ml-objective-and-utility-modeling
alt: /posts/07-ml-objective-and-utility-modeling/
category: Architecture
title: "Offline AUC Went Up—So Why Did Revenue Drop?"
subtitle: "Proxy Metric Traps, Business Problem Relaxation, and Moving from Event Prediction to Utility Modeling"
date: "2026.12.09"
---

## Introduction: The Model Didn't Lie—We Asked the Wrong Question

In Kaggle competitions or academic benchmarks, machine learning has clean boundaries. The dataset is fixed, the loss function is given, and the evaluation metric (AUC, RMSE, NDCG) is settled before you write a line of code. Your job is to push that number up.

In production, almost every ML team eventually hits a sobering wall. You spend weeks adding features and scaling model capacity; offline AUC climbs cleanly. Then you ship an online A/B test, and **click-through rate rises while retention stays flat—or retention hits an all-time high while paying-user conversion (PUR) drops.**

It is Goodhart's Law playing out in real traffic:

> *When a measure becomes a target, it ceases to be a good measure.*

A trained model optimizes the loss function you hand it with ruthless honesty. When offline gains fail to move business outcomes, the culprit is rarely a weak neural architecture. Far more often, **a hidden assumption baked into the translation from "business goal" to "trainable loss function" silently broke in production.**

In [Part 1 (Controlling Rivalrous Attention in Two-Sided Matching Markets)](/en/posts/06-two-sided-matching-market/), I examined the outer marketplace control loop. Here, I focus on the heart of the ranker itself: **objective alignment**—why proxy metrics betray you mathematically, how explicit **problem relaxation** turns failure into a debugging map, and why mature production teams move from **event prediction** to **utility modeling**.

---

## 1. Two Mathematical Reasons Proxy Metrics Betray You

Even with spotless feature pipelines and strong offline validation, two structural traps repeatedly break the link between offline accuracy and online impact.

### ① Selection Bias and Simpson's Paradox Baked Into Logged Data

Suppose you want to select the **primary attribute** of an item that maximizes user conversion—such as choosing the best thumbnail for a video or the strongest first profile photo on a dating app. The intuitive baseline is straightforward supervised learning: collect historical logs of primary attribute $A$ and conversion $C \in \{0, 1\}$, then fit $f_\theta(A) \approx \mathbb{E}[C \mid A]$.

The flaw is that production logs are never collected under uniform random exposure. Existing recommendation logic routes different items to different user cohorts. As Hyperconnect AI illustrated in an adapted Match Group collaboration case study, a simple 2×2 split reveals how completely naive supervised learning can fail:

| Attribute Type | User Group X (High Base CR) | User Group Y (Low Base CR) | True Advantage |
| --- | --- | --- | --- |
| Attribute A | 40% | 20% | Inferior |
| **Attribute B** | **50%** | **30%** | **Wins in every group** |

Attribute B beats Attribute A by 10 percentage points in **both** cohorts. Yet if the live recommender mostly exposes Attribute A to Group X and Attribute B to Group Y, the observed conversion rate in the training table flips: Attribute A averages 40%, while Attribute B averages 30%.

<figure>
  <img src="/images/objective-simpson-confounder.en.svg" alt="Simpson's Paradox between true group-level conversion rates and observed biased logs" />
  <figcaption>Figure 1. Attribute B outperforms Attribute A in every user group (left), yet non-random exposure bias inverts the observed log ranking to A &gt; B (right)</figcaption>
</figure>

No amount of model scaling or hyperparameter tuning fixes $\mathbb{E}[C \mid A]$ on that dataset—a better-trained model simply becomes more confident in the **exact wrong ranking**. Escaping this trap requires redesigning the training objective step by step:

1. **User-Wise Pairwise Ranking**: Comparing converted vs. non-converted attributes within the *same user* ($p(C_1 > C_2 \mid A_1, A_2, U_1 = U_2)$) cancels out user baseline differences. However, it is still confounded when a user converts because of the *overall item profile* rather than the primary attribute itself.
2. **Item-Wise Attribute Ranking**: Comparing different primary attributes on the *same item* ($p(\bar{C}_1 > \bar{C}_2 \mid A_1, A_2, I_1 = I_2)$) removes item-level quality effects.
3. **Eliminating Hidden Confounders (RCT Exploration)**: Even within the same item, time drift or ranking updates act as hidden confounders shifting which users see each attribute. Ultimately, small **randomized controlled exposure slices (RCT)** are required to verify causal lift rather than trusting raw observational AUC.

### ② The Correlation Trap: Even Bad Experiences Correlate With Retention

Long-term retention and lifetime revenue are notoriously hard to optimize directly via gradient descent—the feedback loop is delayed, sparse, and noisy. Teams therefore look for a **leading proxy metric** (clicks, dwell time, or chat duration) that moves faster.

The trap is picking whichever historical action correlates most strongly with retention. As Hyperconnect documented when searching for Azar's *Aha Moment*, observational logs often show that **even encountering abusive users or repeatedly failing to find a match correlates positively with retention.**

Bad matches obviously do not make users stay. Rather, an unobserved **confounder**—the user's baseline intent and activity level—drives *both* event volume and retention upward simultaneously.

To filter causal proxies from spurious correlations without burning A/B test traffic on dozens of guesses, teams use a three-stage sieve:
* **Stage 1 (Candidate Pruning)**: Treat each candidate rule (*"perform action $Y$ at least $Z$ times within $X$ days"*) like a binary classifier predicting retention, and extract top candidates along the **Precision–Recall Pareto frontier**.
* **Stage 2 (Confounder Stratification & Trend Checks)**: Stratify users by country, acquisition channel, and cohort, then apply a Granger-style time-series check to cheaply discard candidates whose trend diverges from retention over time.
* **Stage 3 (Online Causal Proof)**: Embed only the surviving proxy into the recommender's training objective and validate real retention lift through a **randomized online A/B test**.

---

## 2. Business Problem Relaxation: Turning Hidden Assumptions Into a Debugging Map

Even with a causally validated proxy, translating an open-ended business goal into a differentiable loss function relies on a chain of approximations. If those approximations remain unspoken, a failed online test leaves the team guessing in the dark.

Optimization theory provides the clearest lens here: **Convex Relaxation**. Solving sparse linear regression under an exact $\ell_0$ cardinality constraint ($\|\beta\|_0 \le k$) is NP-hard. Lasso relaxes the non-convex $\ell_0$ constraint into a convex $\ell_1$ penalty so gradient-based solvers can find a global optimum:

$$
\underbrace{\arg\min_{\beta} \| y - X\beta \|_2^2 \ \text{s.t. } \|\beta\|_0 \le k}_{\text{Original intractable problem}} \quad \longrightarrow \quad \underbrace{\arg\min_{\beta} \| y - X\beta \|_2^2 + \lambda \|\beta\|_1}_{\text{Relaxed solvable problem}}
$$

The crucial lesson of Lasso is not simply that relaxation makes optimization tractable—it is that **the relaxed solution only matches the original solution when explicit assumptions (such as the Restricted Isometry Property) hold.**

Translating *"maximize long-term revenue"* into a real-time matching loss follows the exact same structure:

$$
\begin{aligned}
\max \; \text{Long-Term Revenue}
&\xrightarrow{\text{Assumption 1: Steady State}} \max \; (\text{DAU}_N \times \text{PUR}_N \times \text{ARPPU}_N) \\
&\xrightarrow{\text{Assumption 2: PUR \& ARPPU invariant}} \max \; \text{DAU}_N \;\longrightarrow\; \max \; \text{Retention} \\
&\xrightarrow{\text{Assumptions 3–9: Aha Moment \& greedy matching}} \min \sum_{(u, p, c) \in \mathcal{D}} \mathcal{L}\big(c, f(u, p)\big)
\end{aligned}
$$

At the end of the chain sits a familiar model: predicting expected chat duration $c$ between two users. Yet the production outcome reported by Match Group AI Director Joonyoung Yi illustrates why spelling out every assumption matters.

<figure>
  <img src="/images/objective-relaxation-chain.en.svg" alt="Business problem relaxation chain from long-term revenue to trainable loss and reformulation loop" />
  <figcaption>Figure 2. Explicit relaxation chain from long-term revenue to training loss—and how a broken invariance assumption (PUR drop) guides immediate problem reformulation</figcaption>
</figure>

When launched in production on Azar, the model pushed **retention to an all-time high**—confirming that Assumptions 3–9 (duration prediction → Aha Moment → retention) held in reality. **Yet Purchase User Rate (PUR) declined.**

Without an explicit relaxation chain, a team might waste months tuning architectures or adding features. Because the assumptions were written down explicitly, the team immediately pinpointed **Assumption 2 (PUR remains invariant as DAU/matching shifts)** as the broken link. They replaced the decomposition $\text{DAU} \times \text{PUR} \times \text{ARPPU}$ with **$\text{Paying Users} \times \text{ARPPU}$** and re-relaxed the training objective directly around paying-user retention and experience.

Problem relaxation is not academic ceremony—it is a **production root-cause map** telling you exactly *which assumption failed* when online metrics diverge.

---

## 3. From Event Prediction to Utility Modeling

The final shift separating textbook ML from mature production systems is moving beyond **isolated event prediction** toward **system-level utility modeling**.

Conventional models predict standalone binary probabilities:
* Will User A like User B? → $P(\text{like})$
* Will the user click this card? → $P(\text{click})$
* Will this interaction trigger a report? → $P(\text{report})$

In a live ecosystem, events carry wildly asymmetric value and cost. A low-effort swipe is not worth the same as a sustained conversation; a 2% boost in clicks that increases abuse reports, reply fatigue, or churn by 0.5% destroys long-term platform value.

Instead of ranking by a single predicted event probability, production rankers combine multiple event heads into **expected net utility**:

$$
U(u, v) = \sum_{k} w_k \, P(e_k \mid u, v) \;-\; \sum_{m} c_m \, P(h_m \mid u, v)
$$

Here $P(e_k)$ captures positive downstream outcomes (reciprocal match, sustained conversation, return visit, conversion), while $P(h_m)$ penalizes negative externalities (safety reports, churn risk, or the opportunity cost of consuming a high-demand user's scarce reply capacity).

<figure>
  <img src="/images/objective-utility-modeling.en.svg" alt="Comparison between single-event prediction and system-level utility modeling with online guardrails" />
  <figcaption>Figure 3. Ranking by an isolated event probability (top) vs. optimizing composite net utility guarded by multi-metric online experiments (bottom)</figcaption>
</figure>

This shift transforms both offline evaluation and online experimentation:

* **Debiased Offline Evaluation**: Rather than trusting raw logged AUC, teams evaluate utility ranking lift on randomized exploration slices or inverse-propensity-weighted (IPS) holdouts.
* **Multi-Metric Online Guardrails & Fast Iteration**: No single proxy decides a launch. Retention, monetization (PUR/ARPPU), and Trust & Safety rates act as simultaneous guardrails, backed by configuration-driven experiment platforms (Policy Engines) that let engineers adjust utility weights $(w_k, c_m)$ and iterate without waiting on full code redeploys.

---

## 4. Closing: Audit the Assumptions Before Scaling the Model

When offline validation and online KPIs pull in opposite directions, the most tempting instinct is to reach for a bigger backbone, richer embeddings, or more features. Yet optimizing a misaligned loss function more accurately only accelerates the system away from real business value.

Before launching the next training run, three questions carry far more leverage than any architectural tweak:

1. **Is the live exposure distribution injecting selection bias or Simpson's Paradox into my training labels?**
2. **Along the relaxation chain from business goal to loss function, which metrics am I silently assuming stay constant?**
3. **Is this model predicting isolated event probabilities, or maximizing net system utility after subtracting harm and opportunity cost?**

In production AI engineering, the neural network is only the solver. The real craft lies in **defining the objective, diagnosing which assumption broke in live traffic, and looping back to reformulate the problem.**

---

### References & Primary Sources
* Hyperconnect Tech Blog, [Why Doesn't It Work in Production? Designing ML Train/Eval Aligned With Target Metrics](https://hyperconnect.github.io/2025/11/28/how-to-set-ml-objective.html)
* Hyperconnect Tech Blog, [How to Relax a Business Problem Into an AI Problem](https://hyperconnect.github.io/2026/01/12/how-to-relax-a-business-problem.html)
* Hyperconnect Tech Blog, [Setting Target Metrics for Azar's AI Recommender (feat. Aha Moment)](https://hyperconnect.github.io/2024/04/26/azar-aha-moment.html)
* Hyperconnect Tech Blog, [One-Click Experimentation: Building a Recommendation Experimentation Platform](https://hyperconnect.github.io/2025/08/26/azar-recsys-experiment-framework.html)
* Airbnb Engineering, [Airbnb Engineering and Data Science at KDD](https://medium.com/airbnb-engineering/airbnb-engineering-and-data-science-at-kdd-2018-1f53a97b896e)
* Goodhart, C. A. E. (1975) / Strathern, M. (1997), *Goodhart's Law* (Proxy metric over-optimization)
* Tibshirani, R. (1996), *Regression Shrinkage and Selection via the Lasso*, Journal of the Royal Statistical Society: Series B (Convex relaxation foundation)
