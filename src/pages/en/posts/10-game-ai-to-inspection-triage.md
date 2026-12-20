---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 10-game-ai-to-inspection-triage
alt: /posts/10-game-ai-to-inspection-triage/
category: Architecture
title: "Why Did the AI Upgrade Basic 'Defend'?"
subtitle: "From Win-Condition Design in Slay the Spire AI to Triage Policies for Drone Inspection"
date: "2026.12.20"
---

## Introduction: Skipping Flashy Combos for Basic 'Defend'

In late 2026, an odd clip started making the rounds across gaming communities and YouTube. When players handed *Slay the Spire 2* at its highest difficulty (Ascension 10) over to AI, it began spending campfire upgrades on **basic `Defend` cards**, the very starter cards experienced humans usually try to remove first.

The same tendency surfaced both in the reinforcement learning paper *AlphaDefect* and in a viral Japanese YouTube run powered by a frontier LLM agent (`GPT-6.1 Sol`), titled *"I let AI play Slay the Spire 2, and it started duplicating upgraded Defends with a mirror."* Instead of chasing flashy synergy decks, the AI calmly banked block and preserved HP turn after turn.

Watching that felt familiar. It echoed the eerie moment from the 2016 AlphaGo versus Lee Sedol match. People were not startled simply because the machine played well. They were startled because it calmly placed a move that human pros would instinctively discard out of habit, style, or hesitation.

That raised two questions. Ten years after Go fell to AlphaGo, why are turn-based card games and direct computer-use agents suddenly drawing attention again? And why does this strange card-game behavior feel so close to what I keep running into while tuning a 1-to-5 severity grading model for drone pipe inspection photos?

---

## 1. Ten Years After Go, Two Different Breakouts Are Happening at Once

The feeds lump every "AI beats a game" clip together, yet two quite different breakthroughs are overlapping right now. Mixing them up makes it easy to misread what has actually been solved.

The first is **harder environments and longer decision horizons**. In 2016, Go was a perfect-information board game where every stone sat in plain sight.

<figure>
  <img src="/images/alphago-seoul-2016.jpg" alt="Demis Hassabis and Lee Sedol holding a signed Go board in Seoul, March 2016" loading="lazy" />
  <figcaption>Figure 1. Commemorating the 2016 Seoul AlphaGo match. Go gave both players complete visibility of every stone on the board. (Source: <a href="https://blog.google/technology/ai/what-we-learned-in-seoul-with-alphago/" target="_blank" rel="noopener">Google Official Blog</a>)</figcaption>
</figure>

*Slay the Spire 2* hides upcoming draws, leans heavily on randomness (RNG), and weaves combat choices together with macro choices across an entire run (map routing, card rewards, shops, and rest sites).

Published in November 2026, [*AlphaDefect*](https://arxiv.org/abs/2611.31076) (Chen, Yu, and Komiyama) tackles that structure head-on with dedicated reinforcement learning. One PPO network per character trains over 1.3 to 6.7 billion decisions, reaching **62–77% win rates with greedy play and 68–80% with test-time search** on unseen Ascension 10 seeds. On the same difficulty, uploaded human runs average 11–20%, and only 0.9–5.1% of players with 20+ logged runs clear 80% or more.

<figure>
  <div class="figure-grid-2 wide">
    <img src="/images/sts2-map-official.jpg" alt="Official Slay the Spire 2 map screen showing Legend and Cowardice vs Greed paths" loading="lazy" />
    <img src="/images/sts2-alphadefect-combat.png" alt="Slay the Spire 2 Defect Ascension 10 boss combat screenshot from the AlphaDefect paper" loading="lazy" />
  </div>
  <figcaption>Figure 2. Left: Official <em>Slay the Spire 2</em> map view showing node legend (Unknown, Merchant, Treasure, Rest, Enemy, Elite) and pathing tradeoffs (<a href="https://www.megacrit.com/news/2024-11-07-neowsletter-issue-4/" target="_blank" rel="noopener">Mega Crit</a>). Right: Ascension 10 Defect boss fight from <em>AlphaDefect</em>, with two starter Defend cards in hand (<a href="https://arxiv.org/abs/2611.31076" target="_blank" rel="noopener">arXiv:2611.31076</a>).</figcaption>
</figure>

The second breakout is **interface generality**: general-purpose computer-use agents that look at the same screen a human sees and move the mouse and keyboard directly. Epoch AI's [*SpireClimb*](https://epoch.ai/benchmarks/spireclimb) benchmark tests frontier models through a human-like visual harness rather than wiring into a fast headless game engine. Meanwhile, real-time desktop agents like OpenAI's [*ChatGPT Skydive*](https://openai.com/index/meet-skydive) replace slow screenshot-and-wait loops with live video streaming, cutting action times by a reported 10x to 26x.

<figure>
  <div class="video-embed">
    <iframe
      src="https://www.youtube.com/embed/suIHOhNhgao"
      title="Introducing Skydive in ChatGPT: Use your computer at the speed of thought"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
  <figcaption>Figure 3. Official OpenAI demo: <em>Introducing Skydive in ChatGPT</em> (<a href="https://www.youtube.com/watch?v=suIHOhNhgao" target="_blank" rel="noopener">Watch on YouTube</a>)</figcaption>
</figure>

Watching a real-time computer-use agent read a live screen and act almost instantaneously is genuinely striking. The lag between perceiving and clicking shrinks to the point where raw reaction speed no longer feels like a human advantage. Even so, operating a UI quickly and internalizing long-horizon expected value across billions of trials remain two very different problems. Looking at *AlphaDefect* and Skydive side by side keeps the picture much clearer.

---

## 2. What Remains Without Human Hesitation: Rewards and State Representation

Back to the original puzzle: why does *AlphaDefect* willingly take lines that humans dismiss? Section 2.3 of the paper gives a blunt clue.

> *"There is no shaping for HP, relics or upgrades."*

When humans design reinforcement learning, it is tempting to coach the agent along the way with bonus points for remaining HP, relics collected, or rare upgrades. *AlphaDefect* strips that coaching out. Aside from tiny progress signals (+0.02 per floor and 0.1–1.5 for Act bosses), most of the reward lands on actually winning the run (+4, out of roughly 7 total).

That lines up closely with DeepMind's 2021 position paper [*"Reward is Enough"*](https://doi.org/10.1016/j.artint.2021.103535) by Silver et al. Once the objective narrows strictly to clearing the run rather than building stylish combos, pick rates polarize. In Appendix C, the agent's card rankings correlate moderately with human players (ρ = 0.47–0.76), yet its actual selections swing hard toward nearly 0% or nearly 100%. Cards popular with human Silent players (such as `Knife Trap` or `Fan of Knives`, drafted over a third of the time) are almost never touched. By contrast, upgrading a plain starter `Defend` incurs zero emotional regret if it stabilizes early damage thresholds.

The paper's ablation study struck me even more than the reward rule. When the authors continued training Ironclad after removing entity identities (learned embeddings for cards, relics, and enemies), the network failed to win **a single game across 1,000 test seeds and tens of thousands of routine evaluation runs**. Dropping only the engine-computed consequences of public information (such as exact damage and block outcomes for the current state) cut win rate by 8.3 percentage points, mostly in Act 3.

<figure>
  <img src="/images/game-ai-reward-ablation.en.svg" alt="Illustrative human vs AlphaDefect card pick-rate polarization and state-encoding ablation results" loading="lazy" />
  <figcaption>Figure 4. Left: Conceptual view of card pick-rate polarization under a single win-rate objective. Right: Drop in Ascension 10 win rate when removing explicit state inputs (<a href="https://arxiv.org/abs/2611.31076" target="_blank" rel="noopener">AlphaDefect</a>).</figcaption>
</figure>

A clean reward function defines the target, yet state representation sets the agent's eyesight. Without clear signals showing what each card is and what a move implies, long-horizon optimization stalls.

---

## 3. Moving to Drone Pipe Inspection: The Trap of Uniform Accuracy

Reading that paper immediately brought my current drone inspection platform to mind. The system ingests field photos of pipes and equipment, assigns a 1-to-5 condition grade, and routes maintenance follow-ups.

In an earlier post ([When Your Labels Lie](/en/posts/08-noisy-labels-and-data-integrity/)), I covered silent join bugs that corrupt labels and the basics of asymmetric error costs. Seeing game AI optimize strictly for survival pushed me one step upstream: **what does "winning the game" actually mean for this inspection system?**

Out of habit, teams reach for 5-class Exact Accuracy first. Even on a small field dataset, it is easy to start by setting uniform accuracy gates across all five grades. Yet the actual maintenance rules are nowhere near evenly spaced:

* **Grades 1–2:** No follow-up action (excluded from the default repair queue)
* **Grade 3:** Coating replacement
* **Grades 4–5:** Pipe replacement (high-risk, high-cost repair)

Under those rules, a model that guesses all five grades equally well matters far less than knowing where to save human review time and where a miss is unacceptable. On a strict held-out split with a lightweight frozen vision model, exact 5-class match missed an initial accuracy target. When sliced along operational boundaries, though, the story shifted: **separating no-action (1–2) from action-required (3–5) held up much better, and severe high-grade defects (4–5) were never heavily downgraded into normal (1–2).**

Conversely, trying to force rare high-grade recall upward by slapping naive class weights (square-root or inverse-frequency weighting) onto the loss function actually dragged overall validation accuracy down noticeably. Twisting intermediate penalties to chase individual numbers pulled the system further away from its real job: reducing routine review while keeping serious defects in front of an engineer.

<figure>
  <img src="/images/inspection-triage-spectrum.en.svg" alt="Comparison between uniform 5-class exact match and 3-zone triage policy" loading="lazy" />
  <figcaption>Figure 5. Moving from uniform 5-class exact matching (top) to a 3-zone triage policy that routes inspections by confidence and operational risk boundary (bottom).</figcaption>
</figure>

---

## 4. From "Guess Every Grade" to "Know When to Escalate"

Research has explored this problem for decades. Paper titles can sound heavy, yet each maps cleanly to one simple operational question.

### ① Skip the Guess and Hand It to a Human (Learning to Defer)
A multiple-choice exam forces you to pick an answer even when clueless. An inspection pipeline does not. C. K. Chow (1970) formalized giving classifiers a **reject option** ([*On Optimum Recognition Error and Reject Tradeoff*](https://doi.org/10.1109/TIT.1970.1054406)) so uncertain cases pause instead of guessing.

Madras, Pitassi, and Zemel (2018, [*Predict Responsibly*](https://arxiv.org/abs/1711.06664)) and Mozannar and Sontag (2020, [*Consistent Estimators for Learning to Defer to an Expert*](https://arxiv.org/abs/2006.01862)) went further: defer not merely when the model lacks confidence, **but when a human expert is more likely to get that specific case right**. In drone inspection, that turns a rigid 5-way classifier into a 3-zone funnel: high-confidence grades 1–2 pass lightly, while borderline 2–3 cases and ambiguous shots route straight to an engineer.

### ② Put a Statistical Ceiling on What Cannot Slip Through (Conformal Risk Control)
Before retraining a model from scratch for another point of overall accuracy, you can wrap an existing model's outputs in a **calibrated risk boundary**. Angelopoulos et al. (ICLR 2024, [*Conformal Risk Control*](https://arxiv.org/abs/2208.02814)) tune thresholds on a calibration set to bound the expected value of a monotone risk metric, such as severe-defect miss rate. Once that ceiling is locked, reducing human review volume becomes the clean optimization target inside it.

### ③ Fix What the Model Sees Before Swapping the Backbone
This echoes the *AlphaDefect* ablation directly. Shrinking an entire wide-angle pipe frame down to a small square hides corrosion patterns even from experienced humans. Isolating regions of interest (ROI), pairing images with equipment context, and logging raw AI outputs separately from human overrides and reasons turn every deferred edge case into clean training signal down the line.

| Field Question | Core Idea | Key Literature |
| --- | --- | --- |
| Who checks ambiguous shots? | Abstain and defer to an expert instead of guessing | Chow (1970) · Madras et al. (2018) · Mozannar & Sontag (2020) |
| How do we cap severe misses? | Bound monotone risk via calibrated thresholds | Angelopoulos et al. (ICLR 2024) |
| What should the model see? | ROI and asset context plus separate audit logs | Mirrors *AlphaDefect* Ablation (2026) |

---

## Closing

Watching a *Slay the Spire 2* AI upgrade basic `Defend` cards looks quirky on YouTube, yet from an engineering perspective it feels completely honest. It is easy to start tuning under the vague hope that a "good" model should classify all five grades equally well. Game AI is a sharp reminder that real performance tracks how faithfully we write down **the actual condition the system has to survive and win**.

Before kicking off the next experiment on the drone inspection platform, I plan to write one line above `Exact Accuracy`: am I tuning a five-choice quiz, or a defensive triage system that saves engineers' time while reliably surfacing borderline risks? Most likely, the next useful gains will come from calibrating those deferral thresholds and costs rather than tweaking loss weights again.

---

### References & Primary Sources
* Chen, Q., Yu, T., & Komiyama, J. (2026), [AlphaDefect: Expert-Level AI for Slay the Spire 2](https://arxiv.org/abs/2611.31076) (`arXiv:2611.31076`)
* Epoch AI (2026), [SpireClimb Benchmark](https://epoch.ai/benchmarks/spireclimb)
* OpenAI (2026), [Meet Skydive: Real-time Computer Use in ChatGPT](https://openai.com/index/meet-skydive) · Official Demo: [Introducing Skydive in ChatGPT](https://www.youtube.com/watch?v=suIHOhNhgao)
* Silver, D., Singh, S., Precup, D., & Sutton, R. S. (2021), [Reward is Enough](https://doi.org/10.1016/j.artint.2021.103535), *Artificial Intelligence*, 299, 103535
* Chow, C. K. (1970), [On Optimum Recognition Error and Reject Tradeoff](https://doi.org/10.1109/TIT.1970.1054406), *IEEE Transactions on Information Theory*, 16(1), 41–46
* Madras, D., Pitassi, T., & Zemel, R. (2018), [Predict Responsibly: Improving Fairness and Accuracy by Learning to Defer](https://arxiv.org/abs/1711.06664), *NeurIPS 2018*
* Mozannar, H., & Sontag, D. (2020), [Consistent Estimators for Learning to Defer to an Expert](https://arxiv.org/abs/2006.01862), *ICML 2020*
* Angelopoulos, A. N., Bates, S., Fisch, A., Lei, L., & Schuster, T. (2024), [Conformal Risk Control](https://arxiv.org/abs/2208.02814), *ICLR 2024*
* Mega Crit (2024), [Neowsletter Issue 4](https://www.megacrit.com/news/2024-11-07-neowsletter-issue-4/) (official map screenshot source)
* Google Official Blog (2016), [What we learned in Seoul with AlphaGo](https://blog.google/technology/ai/what-we-learned-in-seoul-with-alphago/)
* YouTube reference video: ノアのAIゲーム部, *"AIにスレスパ2を任せたら、育てた守りを鏡で増やし始めた【ディフェクトA10／GPT-6.1 Sol】"*
