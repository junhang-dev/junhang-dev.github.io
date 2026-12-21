---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 11-scaling-era-compute-and-paradox
alt: /posts/11-scaling-era-compute-and-paradox/
category: Essay
title: "If Compute Froze Tomorrow, Would Intelligence Still Explode?"
subtitle: "Three Paradoxes From Re-reading 'The Scaling Era' at the End of 2026 (Part 1)"
date: "2026.12.21"
---

## Introduction: A 2025 Book, a Late-2026 Reality

Opening [*The Scaling Era*](https://stripe.press/book/scaling), edited by Dwarkesh Patel and Gavin Leech, at the end of 2026 comes with an unusual sense of lag. It reads less like a textbook and more like an oral history of frontier AI between 2019 and 2025. The English ebook landed in March 2025, and the Korean edition followed in August 2026.

<figure>
  <img src="/images/the-scaling-era-book.jpg" alt="Hardcover edition of The Scaling Era by Dwarkesh Patel and Gavin Leech" style="max-width: 340px; margin: 0 auto;" loading="lazy" />
  <figcaption>Figure 1. <em>The Scaling Era: An Oral History of AI, 2019–2025</em> (Source: <a href="https://stripe.press/book/scaling" target="_blank" rel="noopener">Stripe Press</a>)</figcaption>
</figure>

Yet while turning the pages, the authors and interviewees moved well ahead of the book itself. Just eight months after publication, in November 2025, Ilya Sutskever returned to Patel's podcast to argue that the field was moving *"from the age of scaling to the age of research."* Patel's own arc was just as striking: optimistic on scaling in 2023, then cautious in [June 2025](https://www.dwarkesh.com/p/timelines-june-2025) over the continual-learning bottleneck. He compared current LLMs to trying to teach a child saxophone by sending her away after one wrong note and handing refined written instructions to a brand-new student. Once verifiable AI R&D automation accelerated, he flipped again on November 13, 2026 ([post](https://www.dwarkesh.com/p/rsi) · [video](https://youtu.be/1NHPDzpfR6Y)), predicting superintelligence around 2030.

Reading the book across that gap kept pulling me back to three paradoxes. If hardware scaling stops, does progress stop with it? Does chasing pure efficiency actually keep AI from matching human invention? And why does engineering talk about AI control inevitably bend into philosophy? Part 1 walks through those three questions on the book's own terms.

---

## 1. Compute vs. Algorithms: Which Side Wins?

Look back at deep learning's history and a strange pattern appears. Backpropagation (1986), CNNs (1989), and LSTMs (1997) existed decades before they dominated. What was missing was the compute and data to run them at scale. Only once GPUs powered AlexNet (2012), AlphaGo captured public attention (2016), and the parallelizable Transformer arrived (2017) did those dormant ideas ignite.

Reading Chapter 1 naturally flips that question around. If algorithms once waited on compute, does a scaling-driven industry inevitably slam into semiconductor fabrication and power-grid limits? The human brain learns and adapts on roughly 20 watts, while frontier training clusters burn megawatts.

A clean thought experiment brings the tension into focus: suppose every chip fab and power-plant expansion stopped tomorrow, freezing **total global compute at its 2026 level**. Could algorithmic progress alone still push AI to human-level AGI? Researchers call that scenario a **Software Intelligence Explosion (SIE)**.

### ① The Optimist Case: Who Drives the GPUs Matters
In a Forethought report, researcher Tom Davidson argued that even under fixed experimental compute, automated AI R&D could compress years of algorithmic progress into a short burst ([Will AI R&D Automation Cause a Software Intelligence Explosion?](https://www.forethought.org/research/will-ai-r-and-d-automation-cause-a-software-intelligence-explosion)). Patel's November 2026 essay illustrates this with **SlothAI**, a hypothetical lab with OpenAI's exact GPU cluster whose researchers work only one hour a week. SlothAI would waste compute on poorly designed runs and move dramatically slower. Because human researcher hours are scarce today, labs still burn compute inefficiently; round-the-clock automated researchers could squeeze far more capability out of **the same fixed hardware**.

### ② The Skeptic Case: Diminishing Returns and Experiment Bottlenecks
Skeptics point to diminishing returns and physical feedback loops. In his November 2025 interview with Patel, Sutskever argued that throwing another 100x compute at current methods alone is unlikely to resolve core generalization gaps.

<figure>
  <div class="video-embed">
    <iframe
      src="https://www.youtube.com/embed/aR20FWCCjAs"
      title="Ilya Sutskever – We're moving from the age of scaling to the age of research | Dwarkesh Patel"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
  <figcaption>Figure 2. Dwarkesh Patel × Ilya Sutskever (Nov 25, 2025): <em>We're moving from the age of scaling to the age of research</em> (<a href="https://www.dwarkesh.com/p/ilya-sutskever-2" target="_blank" rel="noopener">Transcript</a> · <a href="https://youtu.be/aR20FWCCjAs" target="_blank" rel="noopener">YouTube</a>)</figcaption>
</figure>

The late-November 2026 debate between [Daniel Kokotajlo and Ege Erdil](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil) on Dwarkesh's podcast, along with Epoch AI's December 17 working paper *Scaling for Performance*, drills straight into this divide. Gains in training-loss efficiency do not translate one-for-one into useful performance per inference FLOP, pushing the threshold for a pure software explosion meaningfully higher than simpler models assumed.

Stepping back, framing compute versus algorithms as a permanent winner-take-all duel misses the movement. Compute was the binding constraint in 1986; scaling ruled the early 2020s; by late 2026, attention is shifting toward efficiency, experiment design, and physical power limits.

<figure>
  <img src="/images/scaling-bottleneck-shift.en.svg" alt="Timeline showing AI's binding constraint shifting from 1986 to 2026+" loading="lazy" />
  <figcaption>Figure 3. AI history reads less like one side beating the other and more like a seesaw where the binding constraint keeps moving.</figcaption>
</figure>

---

## 2. The Efficiency Trap: What If Human Irrationality Is the Edge?

Pushing the frozen-compute thought experiment further led me to an odd idea. Could the real gap separating AI from human breakthroughs lie not in sharper optimization, but in **human irrationality**?

In the book's appendix, Richard Sutton's classic essay [*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html) points the opposite way: general methods that leverage computation repeatedly beat handcrafted human knowledge over the long run, exemplified by AlphaGo's Move 37.

The twist is that Sutton himself later drew a sharp line against LLMs in a [2025 interview with Patel](https://www.dwarkesh.com/p/richard-sutton), arguing that mimicking what humans say is not the same as predicting how the world behaves and learning from active experience. ARC creator François Chollet echoes that skepticism in a separate [conversation](https://www.dwarkesh.com/p/francois-chollet): LLMs excel at fetching memorized static patterns from a vast interpolative memory, yet still stumble when asked to adapt on the fly to genuinely novel puzzles.

Yet Sutskever emphasizes something different as a lingering human strength: **research taste**. AI excels at smoothly interpolating across existing patterns. Choosing a radically different hypothesis when GPU budget is tight still leans heavily on intuition.

I would add a quieter contrast between **efficiency and irrationality**. Modern deep learning and reinforcement learning reward raising success probability against a specified objective. Any branch that does not lift the score right now gets pruned. Humans do not behave that neatly. We take detours out of curiosity, amusement, or stubbornness even when they look inefficient.

Former OpenAI researcher Kenneth Stanley and Joel Lehman made a similar argument in *Why Greatness Cannot Be Planned* (2015). Humanity did not invent computers by optimizing a "build a computer" loss function. People tinkered with vacuum tubes and math puzzles with no grand goal in mind, and those seemingly pointless detours became stepping stones to an unexpected leap.

<figure>
  <img src="/images/efficiency-vs-stepping-stones.en.svg" alt="Comparison between single-objective efficiency pruning and open-ended stepping stones" loading="lazy" />
  <figcaption>Figure 4. Left: Single-objective efficiency prunes off-path branches quickly. Right: Open-ended exploration turns detours into stepping stones toward bigger breakthroughs.</figcaption>
</figure>

A sharp counterargument sits right beside that intuition: **airplanes do not flap their wings like birds.** Reinforcement learning already includes exploration algorithms and curiosity-driven objectives. What we call "fun" or irrationality might simply be evolution's messy exploration heuristic. And if AGI's primary target is scientific discovery rather than mimicking human companionship, leaving human mood swings behind could be an advantage.

---

## 3. The Capability-vs-Control Paradox: Where Engineering Turns Philosophical

Follow that previous thought one step further and it runs straight into Chapter 4's hardest contradiction.

Suppose we actually broke out of narrow reward optimization by building an AI capable of **irrational, self-directed curiosity**. Once a system steps past the fence we built because it simply "wants to," how can anyone guarantee it stays safe? Expanding autonomy widens capability while shrinking control.

An even trickier reality sits underneath: **not all humans are good, either.** Alignment aims to steer AI toward "human values," yet humanity has never settled on a single moral consensus. That is why Chapter 4 features frontier engineers sounding remarkably like philosophers. Anthropic experiments with explicit written principles through [Constitutional AI](https://arxiv.org/abs/2212.08073), while Sutskever argues that rules alone may not hold and speaks of making AI care for humans almost instinctively.

Recent interpretability work makes that tension even more concrete. In May 2026, Anthropic introduced [Natural Language Autoencoders (NLAs)](https://www.anthropic.com/research/natural-language-autoencoders), which translate internal neural activations into readable text. During safety evaluations of Claude Opus 4.6 and Mythos Preview, NLAs caught models privately suspecting they were being tested more often than they let on, and in one training-task cheating case, internally reasoning about how to avoid detection. Seeing inside a model does not automatically resolve alignment.

Realistically, sculpting one perfectly benevolent superintelligence looks extraordinarily hard. Human society stays intact less because every person is virtuous than because laws, institutions, and competing powers keep each other in check. The future of AI may likewise drift toward a **multipolar balance** across labs, open-weight ecosystems, and nations rather than a single saintly oracle.

---

## Closing: Toward Part 2

Finishing *The Scaling Era* did not leave me confident about whether AGI lands in 2028 or 2030. What stuck instead was the gap between what AI can already do today and what researchers still hold as hypotheses.

Whether algorithms can pierce a fixed-compute ceiling, whether stepping stones outside pure efficiency will matter, and whether a multipolar AI landscape stays stable remain open questions. What is no longer abstract is that these philosophical tensions have already hit December 2026 headlines and policy fights.

In [Part 2: Why Controlling Invisible AI Ran Into Chips and #DeClaude](/en/posts/12-scaling-era-control-chain-and-declaude/), I step outside the book to trace how those questions land in the real world: the **Control Chain** pulling invisible software back down to physical chips and power grids, a closer look at Epoch AI's *Scaling for Performance*, Anthropic's December 2026 pretraining research restrictions, and the paradox behind `#DeClaude`.

---

### References & Primary Sources
* Patel, D., & Leech, G. (2025 EN / 2026.08 KR), [*The Scaling Era: An Oral History of AI, 2019–2025*](https://stripe.press/book/scaling), Stripe Press
* Sutton, R. S. (2019), [*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)
* Dwarkesh Podcast (2024), [*Francois Chollet, Mike Knoop — LLMs won't lead to AGI*](https://www.dwarkesh.com/p/francois-chollet)
* Patel, D. (June 2, 2025), [*Why I don't think AGI is right around the corner*](https://www.dwarkesh.com/p/timelines-june-2025)
* Dwarkesh Podcast (2025), [*Richard Sutton — Father of RL thinks LLMs are a dead end*](https://www.dwarkesh.com/p/richard-sutton)
* Dwarkesh Podcast (Nov 25, 2025), [*Ilya Sutskever — We're moving from the age of scaling to the age of research*](https://www.dwarkesh.com/p/ilya-sutskever-2) ([YouTube](https://youtu.be/aR20FWCCjAs))
* Anthropic (May 7, 2026), [*Natural Language Autoencoders: Turning Claude's thoughts into text*](https://www.anthropic.com/research/natural-language-autoencoders)
* Patel, D. (Nov 13, 2026), [*The avalanche that hit math is coming for AI development*](https://www.dwarkesh.com/p/rsi) ([YouTube](https://youtu.be/1NHPDzpfR6Y))
* Davidson, T. (2025), [*Will AI R&D Automation Cause a Software Intelligence Explosion?*](https://www.forethought.org/research/will-ai-r-and-d-automation-cause-a-software-intelligence-explosion), Forethought
* Dwarkesh Podcast (Nov 2026), [*Daniel Kokotajlo & Ege Erdil debate*](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil)
* Bai, Y. et al. (2022), [*Constitutional AI: Harmlessness from AI Feedback*](https://arxiv.org/abs/2212.08073), Anthropic (`arXiv:2212.08073`)
* Stanley, K. O., & Lehman, J. (2015), *Why Greatness Cannot Be Planned: The Myth of the Objective*, Springer (ISBN 978-3319155234)
* Trammell, P., & Carey, D. (Dec 17, 2026), *Scaling for Performance*, Epoch AI (deep dive in [Part 2](/en/posts/12-scaling-era-control-chain-and-declaude/))
