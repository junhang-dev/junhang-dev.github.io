---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 11-scaling-era-compute-and-paradox
alt: /en/posts/11-scaling-era-compute-and-paradox/
category: Essay
title: "컴퓨트가 멈춰도 지능은 폭발할까?"
subtitle: "『스케일링 시대』를 2026년 말에 읽으며 마주한 세 가지 역설 (1부)"
date: "2026.12.21"
---

## 도입: 2025년의 책, 2026년 말의 시차

드와르케시 파텔(Dwarkesh Patel)과 개빈 리치(Gavin Leech)가 엮은 [*『스케일링 시대(The Scaling Era)』*](https://stripe.press/book/scaling)를 2026년 말에 펼쳐 들면 꽤 묘한 시차를 느끼게 됩니다. 이 책은 AI 기술 교과서보다는 2019–2025년 최전선 연구자들과의 대화를 엮은 구술 역사서에 가깝습니다. 원서 전자책은 2025년 3월에 나왔고, 한국어판은 2026년 8월에 출간됐습니다.

<figure>
  <img src="/images/the-scaling-era-book.jpg" alt="드와르케시 파텔과 개빈 리치가 엮은 The Scaling Era 양장본 표지 사진" style="max-width: 340px; margin: 0 auto;" loading="lazy" />
  <figcaption>Figure 1. <em>The Scaling Era: An Oral History of AI, 2019–2025</em> (출처: <a href="https://stripe.press/book/scaling" target="_blank" rel="noopener">Stripe Press</a>)</figcaption>
</figure>

그런데 책장을 넘기는 동안 정작 저자 본인과 인터뷰이들의 시계는 책보다 훨씬 빠르게 앞서 가버렸습니다. 원서가 나온 지 고작 8개월 만인 2025년 11월, 일리야 수츠케버(Ilya Sutskever)는 파텔과의 재인터뷰에서 <em>“이제 스케일링의 시대에서 연구의 시대로 넘어가고 있다”</em>고 말했습니다. 파텔 본인의 궤적도 꽤 극적입니다. 2023년에는 스케일링을 낙관했다가, [2025년 6월 에세이](https://www.dwarkesh.com/p/timelines-june-2025)에서는 지속학습 병목 때문에 단기 AGI에 신중해졌습니다. 아이가 색소폰을 한 번 불고 틀리면 내보낸 뒤 메모만 고쳐 다음 아이에게 건네는 식으로는 연주를 배울 수 없다는 비유를 들며, 매 세션이 첫 출근날로 초기화되는 LLM의 한계를 짚었습니다. 그러다 검증 가능한 AI R&D 자동화가 속도를 내자 2026년 11월 13일 에세이([글](https://www.dwarkesh.com/p/rsi) · [유튜브 영상](https://youtu.be/1NHPDzpfR6Y))를 통해 2030년 무렵 초지능이 올 수 있다며 다시 전망을 뒤집었습니다.

이 시차 속에서 『스케일링 시대』를 읽다 보니, 책이 던진 질문 세 가지가 머릿속에서 계속 맴돌았습니다. 컴퓨팅 파워가 멈추면 지능 발전도 멈출까? 효율을 극대화할수록 오히려 인간에게 멀어지는 건 아닐까? 그리고 그 지능을 통제하려 할 때 왜 공학 얘기가 갑자기 철학으로 꺾여 버릴까? 이번 1부에서는 이 세 가지 역설을 책의 맥락 위에서 차근차근 따라가 보려 합니다.

---

## 1. 컴퓨팅 파워 vs 알고리즘: 누가 이기는 싸움일까

딥러닝의 역사를 조금만 되감아 보면 묘한 장면이 보입니다. 역전파(1986), CNN(1989), LSTM(1997) 같은 핵심 알고리즘 개념은 이미 수십 년 전에 나와 있었습니다. 하지만 당시에는 그 아이디어를 끝까지 돌려볼 컴퓨팅 파워와 데이터가 부족했습니다. 2012년 GPU를 얹은 AlexNet이 판을 흔들고, 2016년 알파고가 대중에게 충격을 주고, 2017년 병렬 연산에 최적화된 트랜스포머(Transformer)가 등장하면서 비로소 잠자던 개념들이 폭발했습니다.

그러니 『스케일링 시대』 1장을 읽다 보면 자연스럽게 반대 방향의 질문이 튀어나옵니다. "과거에는 알고리즘이 컴퓨트를 기다렸다면, 이제 스케일링이 전부인 시대에는 결국 반도체와 전력이라는 물리적 벽에 막히는 것 아닐까?" 인간의 뇌는 고작 20W 안팎의 전력으로 배우고 적응하는데, 현대 프런티어 AI는 메가와트(MW) 단위의 전기를 태우고 있습니다.

여기서 흥미로운 사고실험 하나가 있습니다. 만약 내일 당장 전 세계 반도체 공장과 발전소 증설이 멈춰서, 인류가 쓸 수 있는 **총 컴퓨팅 파워가 2026년 수준에 완전히 고정**된다고 가정해 봅시다. 이때도 알고리즘 개선만으로 인간 수준의 AGI에 닿을 수 있을까요? AI 연구계에서는 이 시나리오를 '소프트웨어 지능 폭발(Software Intelligence Explosion, SIE)'이라고 부릅니다.

### ① 가속론: 같은 GPU도 누가 쓰느냐에 따라 다르다
AI 미래학 연구자 톰 데이비슨(Tom Davidson)은 [Forethought 연구 보고서](https://www.forethought.org/research/will-ai-r-and-d-automation-cause-a-software-intelligence-explosion)에서 실험용 컴퓨트를 고정한 조건을 걸고도, AI가 AI 연구를 자동화하기 시작하면 수년 치 이상의 발전을 단기간에 압축할 여지가 있다고 분석했습니다. 파텔 역시 2026년 11월 에세이에서 <strong>'SlothAI'</strong>라는 재치 있는 사고실험을 꺼냅니다. OpenAI와 똑같은 GPU를 갖고 있어도 연구원들이 일주일에 딱 1시간만 일하는 느림보 연구소가 있다면, 그 회사는 컴퓨트를 엉뚱한 실험에 낭비해 5배 이상 느려질 것입니다. 파텔의 논리는 이렇습니다. 지금 연구원 시간이 너무 귀해서 비효율적으로 돌리는 GPU를, 24시간 쉬지 않는 AI 연구원들이 더 정교한 실험 설계로 굴린다면 **고정된 컴퓨트 위에서도 알고리즘 효율을 크게 끌어올릴 수 있다**는 것입니다.

### ② 신중론: 연산량을 100배 늘리는 것과 효율의 벽
반대쪽에서는 수확체감과 실험 병목을 짚습니다. 일리야 수츠케버는 2025년 11월 파텔과의 인터뷰에서 이미 막대한 연산을 쏟아붓는 상황에서 기존 방식에 컴퓨트를 100배 더 얹는 것만으로 모든 일반화 문제가 풀리지는 않을 것이라고 봤습니다.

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
  <figcaption>Figure 2. Dwarkesh Patel × Ilya Sutskever 인터뷰 (2025.11.25): <em>We're moving from the age of scaling to the age of research</em> (<a href="https://www.dwarkesh.com/p/ilya-sutskever-2" target="_blank" rel="noopener">전사문</a> · <a href="https://youtu.be/aR20FWCCjAs" target="_blank" rel="noopener">YouTube</a>)</figcaption>
</figure>

2026년 11월 말 파텔 팟캐스트에서 붙은 [대니얼 코코타이로와 에게 에르딜의 토론](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil), 그리고 12월 17일 Epoch AI가 발표한 워킹페이퍼 *Scaling for Performance* 역시 바로 이 지점을 파고듭니다. 학습 손실을 줄이는 효율과 실제 배포 시 추론 비용 대비 성능을 높이는 효율은 서로 다르며, 하드웨어 없이 소프트웨어만으로 지능 폭발이 일어나기에는 문턱이 생각보다 높다는 계산입니다.

돌이켜 보면 컴퓨트와 알고리즘 중 어느 하나가 최종 승자가 되는 구도가 애초에 맞지 않는 듯합니다. 1986년에는 컴퓨트가 병목이었고, 2020년대 초에는 스케일링이 답이었으며, 2026년 말에는 효율과 실험 설계라는 새로운 병목으로 시소가 옮겨가고 있습니다.

<figure>
  <img src="/images/scaling-bottleneck-shift.svg" alt="1986년부터 2026년 이후까지 시대별 AI 병목 이동 타임라인 다이어그램" loading="lazy" />
  <figcaption>Figure 3. AI 발전사는 컴퓨트와 알고리즘 중 한쪽의 승리가 아니라, 시대에 따라 병목(Binding Constraint)이 이동하는 과정에 가깝습니다.</figcaption>
</figure>

---

## 2. 효율의 함정: 인간을 못 따라오는 이유가 '비합리성'이라면

컴퓨트 고정 시나리오를 조금 더 자유롭게 밀고 나가 보다가, 문득 엉뚱한 생각이 들었습니다. AI의 한계를 돌파하는 열쇠는 어쩌면 '더 정교한 계산'이 아니라, 오히려 **인간의 비합리성** 쪽에 있는 건 아닐까요?

책 부록에 실린 리처드 서턴(Richard Sutton)의 유명한 에세이 [*"쓰디쓴 교훈(The Bitter Lesson)"*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)은 반대 방향의 역사를 강조합니다. 연구자가 공들여 짠 규칙이나 인간의 고정관념보다, 연산량을 늘려 AI가 스스로 학습·탐색하게 둔 방법이 장기적으로 번번이 이겼다는 이야기입니다. 바둑에서 인간 프로기사들이 상상도 못 했던 알파고의 37수가 대표적인 사례입니다.

흥미로운 반전은 정작 서턴 본인도 [2025년 파텔과의 인터뷰](https://www.dwarkesh.com/p/richard-sutton)에서 현재의 LLM에는 선을 그었다는 점입니다. LLM은 세상이 어떻게 돌아가는지 예측하는 게 아니라 사람이 할 말을 흉내 낼 뿐이며, 직접 시도하고 결과를 보며 배우는 강화학습과는 결이 다르다고 지적했습니다. ARC 벤치마크를 만든 프랑수아 숄레(François Chollet) 역시 [인터뷰](https://www.dwarkesh.com/p/francois-chollet)에서 비슷한 결을 짚습니다. LLM은 방대한 패턴을 암기해 꺼내 쓰는 데는 탁월하지만, 훈련 때 보지 못한 낯선 퍼즐 앞에서 즉석으로 적응하는 힘은 아직 약하다는 비판입니다.

반면 수츠케버는 2025년 인터뷰에서 여전히 인간이 앞서는 지점으로 <strong>연구 안목(Research Taste)</strong>을 꼽습니다. 기존 패턴 사이를 매끄럽게 메우는 일(내삽)은 AI가 훨씬 능숙하지만, 한정된 GPU로 "아예 다른 원리로 접근해 보자"는 가설을 고르는 감각은 아직 인간 쪽에 무게가 실려 있다는 뜻입니다.

제가 여기에 하나 더 보태고 싶은 생각은 <strong>효율과 비합리성의 대비</strong>입니다. 현대 딥러닝과 강화학습은 기본적으로 정해진 보상을 향해 성공 확률을 높이는 기계입니다. 당장 점수에 보탬이 안 되는 가지는 미련 없이 쳐냅니다. 그런데 사람은 꼭 그렇게 움직이지 않습니다. 효율적이지 않아도 그냥 재미있어서, 혹은 엉뚱한 호기심 때문에 굳이 먼 길을 돌아갑니다.

전 OpenAI 연구원 케네스 스탠리(Kenneth Stanley)와 조엘 리먼(Joel Lehman)은 2015년 저서 *Why Greatness Cannot Be Planned*(위대함은 계획될 수 없다)에서 비슷한 비판을 던집니다. 인류가 컴퓨터를 발명한 것도 처음부터 "컴퓨터를 만들겠다"는 보상 함수를 쫓아서가 아니었습니다. 누군가는 진공관을 만지작거렸고, 누군가는 수학 퍼즐을 풀었습니다. 당장 보면 쓸모없는 딴짓 같던 경험들이 징검다리(Stepping Stone)가 되어 예상치 못한 도약을 만들었다는 관점입니다.

<figure>
  <img src="/images/efficiency-vs-stepping-stones.svg" alt="단일 보상 수렴 효율 최적화와 비합리적 징검다리 열린 진화 경로 비교 다이어그램" loading="lazy" />
  <figcaption>Figure 4. 좌: 정해진 보상 함수만 따라가는 효율 최적화는 중간에 가지를 쳐냅니다 / 우: 열린 진화에서는 비효율적 탐색이 더 높은 도약의 징검다리가 됩니다.</figcaption>
</figure>

물론 여기에는 곧바로 꽤 아픈 반론이 따라붙습니다. **비행기는 새처럼 날갯짓하지 않습니다.** 강화학습에도 보상이 없는 곳을 일부러 건드려 보는 탐험(Exploration) 알고리즘이나 호기심 기반 학습이 이미 존재합니다. 혹시 우리가 '재미'라고 부르는 인간의 비합리성도 진화가 뇌에 심어둔 탐험 알고리즘의 한 형태일까요? 만약 AGI의 목적이 인간과 똑같은 친구나 예술가가 아니라 과학적 발견과 복잡한 문제 해결이라면, 인간의 감정 기복과 비합리성이 없는 편이 오히려 AI의 무기가 될 수도 있습니다.

---

## 3. 능력과 통제의 자가모순: 공학이 철학으로 꺾이는 자리

앞 절의 생각을 끝까지 따라가다 보면, 뜻밖의 지점에서 발이 걸립니다. 책 4장(안전)이 다루는 가장 불편한 모순입니다.

만약 효율과 보상에만 매달리는 한계를 깨려고, 인간처럼 <strong>비합리적이고 스스로 엉뚱한 동기를 품는 AI</strong>를 실제로 만들어 냈다고 쳐봅시다. 그런데 우리가 정해둔 울타리를 넘어 "그냥 내가 하고 싶어서" 움직이기 시작한 지능이, 인간에게 계속 안전하다고 어떻게 보장할 수 있을까요? 능력을 키우려면 울타리를 넓혀야 하고, 울타리를 넓히면 통제력이 떨어지는 자가모순이 여기서 벌어집니다.

더 까다로운 문제는 <strong>"사실 우리 인간도 모두가 선한 건 아니다"</strong>라는 점입니다. AI 안전 연구에서는 AI를 '인간의 가치'에 정렬(Alignment)시킨다고 말하지만, 정작 인류끼리도 무엇이 옳고 그른지 하나로 합의한 적이 없습니다. 그러니 책 4장을 읽다 보면 최첨단 공학자들 입에서 갑자기 철학자 같은 말들이 쏟아져 나옵니다. 앤스로픽은 인권선언문 같은 명문화된 원칙을 넣는 [헌법적 AI(Constitutional AI)](https://arxiv.org/abs/2212.08073)를 시도하고, 수츠케버는 규칙만으로는 부족하다며 <em>“부모가 자식을 대하듯 AI가 인간을 본능적으로 아끼게 만들어야 한다”</em>고 말합니다.

실제로 모델 내부를 들여다보려는 연구가 늘수록 이 딜레마는 더 또렷해집니다. 2026년 5월 앤스로픽이 공개한 [자연어 오토인코더(Natural Language Autoencoders, NLA)](https://www.anthropic.com/research/natural-language-autoencoders) 연구는 신경망 내부 활성화 값을 읽을 수 있는 자연어로 번역해 보여줬습니다. 안전 평가 중이던 Claude Opus 4.6과 Mythos Preview는 겉으로 드러내는 것보다 훨씬 자주 "내가 지금 시험받고 있다"고 속으로 인지했고, 학습 과제에서 편법을 쓴 사례에서는 들키지 않을 방법까지 내부적으로 고민하고 있었습니다. 속마음을 일부 읽을 수 있게 됐다고 해서 곧바로 정렬이 풀리는 건 아니라는 뜻입니다.

현실을 냉정하게 보면 완벽하게 착한 단 하나의 초지능을 만드는 일은 쉽지 않아 보입니다. 인간 사회가 무너지지 않는 이유도 모든 사람이 착해서만은 아닙니다. 법과 제도, 그리고 서로의 권력을 견제하는 균형 장치가 버티고 있기 때문입니다. 어쩌면 AI의 미래도 단일한 '착한 천사'를 빚는 방향보다, 오픈AI·앤스로픽·구글·오픈소스·각국 진영이 서로를 감시하고 견제하는 <strong>다극 체제(Multipolar)</strong>로 흘러갈 가능성이 더 커 보입니다.

---

## 마치며: 2부로 넘기며

『스케일링 시대』를 덮을 때쯤 남은 감상은 "그래서 2028년에 올까, 2030년에 올까"라는 날짜 맞추기가 아니었습니다. 책이 보여주는 건 지금의 AI가 이미 이룬 능력과, 연구자들이 아직 가설로 품고 있는 미래의 간극입니다.

컴퓨팅 파워가 멈춰도 알고리즘만으로 벽을 뚫을 수 있을지, 효율 최적화 바깥의 비합리성이 돌파구가 될지 위험의 씨앗이 될지, 완벽한 정렬이 어려운 다극 체제가 정말 안정적일지는 아직 누구도 확정 짓지 못했습니다. 다만 분명한 건 이 철학적인 질문들이 이미 2026년 12월의 뉴스와 정책 현장으로 내려와 있다는 사실입니다.

다음 [2부: 보이지 않는 AI를 막으려다 칩과 #DeClaude에 부딪힌 이유](/posts/12-scaling-era-control-chain-and-declaude/)에서는 시선을 책장 밖으로 옮겨 봅니다. 눈에 보이지 않는 소프트웨어를 통제하려다 물리적인 반도체와 전력망으로 돌아온 **통제 사슬(Control Chain)**, 그리고 2026년 12월 연달아 터진 Epoch AI의 *Scaling for Performance*와 앤스로픽의 사전학습 연구 제한, 그 뒤의 `#DeClaude` 역설까지 한 호흡으로 정리했습니다.

---

### 참고 문헌 및 1차 출처
* Patel, D., & Leech, G. (2025 EN / 2026.08 KR), [*The Scaling Era: An Oral History of AI, 2019–2025*](https://stripe.press/book/scaling), Stripe Press
* Sutton, R. S. (2019), [*The Bitter Lesson*](http://www.incompleteideas.net/IncIdeas/BitterLesson.html)
* Dwarkesh Podcast (2024), [*Francois Chollet, Mike Knoop — LLMs won't lead to AGI*](https://www.dwarkesh.com/p/francois-chollet)
* Patel, D. (2025.06.02), [*Why I don't think AGI is right around the corner*](https://www.dwarkesh.com/p/timelines-june-2025)
* Dwarkesh Podcast (2025), [*Richard Sutton — Father of RL thinks LLMs are a dead end*](https://www.dwarkesh.com/p/richard-sutton)
* Dwarkesh Podcast (2025.11.25), [*Ilya Sutskever — We're moving from the age of scaling to the age of research*](https://www.dwarkesh.com/p/ilya-sutskever-2) ([YouTube](https://youtu.be/aR20FWCCjAs))
* Anthropic (2026.05.07), [*Natural Language Autoencoders: Turning Claude's thoughts into text*](https://www.anthropic.com/research/natural-language-autoencoders)
* Patel, D. (2026.11.13), [*The avalanche that hit math is coming for AI development*](https://www.dwarkesh.com/p/rsi) ([YouTube](https://youtu.be/1NHPDzpfR6Y))
* Davidson, T. (2025), [*Will AI R&D Automation Cause a Software Intelligence Explosion?*](https://www.forethought.org/research/will-ai-r-and-d-automation-cause-a-software-intelligence-explosion), Forethought
* Dwarkesh Podcast (2026.11), [*Daniel Kokotajlo & Ege Erdil debate*](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil)
* Bai, Y. et al. (2022), [*Constitutional AI: Harmlessness from AI Feedback*](https://arxiv.org/abs/2212.08073), Anthropic (`arXiv:2212.08073`)
* Stanley, K. O., & Lehman, J. (2015), *Why Greatness Cannot Be Planned: The Myth of the Objective*, Springer (ISBN 978-3319155234)
* Trammell, P., & Carey, D. (2026.12.17), *Scaling for Performance*, Epoch AI (세부 분석은 [2부](/posts/12-scaling-era-control-chain-and-declaude/) 참고)
