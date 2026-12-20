---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 10-game-ai-to-inspection-triage
alt: /en/posts/10-game-ai-to-inspection-triage/
category: Architecture
title: "AI는 왜 기본 '방어' 카드를 강화했을까?"
subtitle: "슬레이 더 스파이어 AI의 승리 조건 설계부터, 드론 설비 판독의 트리아지 정책까지"
date: "2026.12.20"
---

## 도입: 화려한 덱 대신 기본 '방어'를 집어 든 AI

2026년 하반기 게임 커뮤니티와 유튜브에서 꽤 묘한 장면이 화제가 됐습니다. 로그라이크 덱빌딩 게임 *Slay the Spire 2*(이하 슬더스 2) 최고 난이도(Ascension 10)를 AI에게 맡겨봤더니, 사람이라면 가장 먼저 지워버리려 드는 **기본 '방어(Defend)' 카드**를 모닥불에서 강화하기 시작한 것입니다.

강화학습 논문 *AlphaDefect*의 플레이 기록은 물론이고, 범용 LLM 에이전트(`GPT-6.1 Sol`)로 돌린 일본 유튜브 영상(*"AI에 슬더스 2를 맡겼더니, 키운 방어 카드를 거울로 복사하기 시작했다"*)까지 비슷한 기류를 보였습니다. 고인물 유저들이 즐겨 쓰는 화려한 시너지 덱을 짜는 대신, 매 턴 얄미울 정도로 체력을 아끼고 버티는 쪽을 고른 셈입니다.

이 장면을 보다가 자연스럽게 2016년 이세돌 9단과 알파고의 대국이 떠올랐습니다. 그때 사람들이 놀랐던 이유도 AI가 완벽한 수를 뒀기 때문만은 아니었습니다. 인간 프로기사라면 감각적으로나 습관적으로 후보에서 지워버렸을 수를, 기계는 어떤 아쉬움도 미련도 없이 확률만 따져 툭 올려놓았기 때문입니다.

문득 두 가지 의문이 들었습니다. 바둑 AI가 세계 챔피언을 이긴 지 벌써 10년이 지났는데, 왜 2026년 말에 와서야 턴제 카드 게임과 화면을 직접 조작하는 AI가 다시 눈길을 끌고 있을까요? 그리고 이 기묘한 플레이 방식이, 제가 현장에서 드론 설비 사진의 1–5등급 판독 모델을 튜닝하며 부딪힌 고민과 왜 이렇게 닮아 보일까요?

---

## 1. 바둑 이후 10년, 지금 주목받는 AI는 두 갈래다

요즘 피드에 올라오는 "AI가 게임을 잘한다"는 소식은 겉으로 보면 비슷해 보여도, 실제로는 성격이 꽤 다른 두 가지 진전이 겹쳐 있습니다. 이 둘을 섞어 보면 어디까지가 풀렸고 어디가 아직 비어 있는지 헷갈리기 쉽습니다.

첫 번째는 **환경과 의사결정 구조의 확장**입니다. 2016년의 바둑은 모든 돌의 위치가 공개된 완전 정보 게임이었습니다.

<figure>
  <img src="/images/alphago-seoul-2016.jpg" alt="2016년 3월 서울 대국 직후 이세돌 9단의 사인이 담긴 바둑판을 함께 든 데미스 하사비스와 이세돌 9단" loading="lazy" />
  <figcaption>Figure 1. 2016년 서울 알파고 대국 기념 사진. 바둑은 모든 돌이 공개된 완전 정보 게임이었습니다. (출처: <a href="https://blog.google/technology/ai/what-we-learned-in-seoul-with-alphago/" target="_blank" rel="noopener">Google Official Blog</a>)</figcaption>
</figure>

반면 슬더스 2는 다음 드로우가 가려져 있고 무작위성(RNG)이 강하며, 한 판 내내 전투 선택과 비전투 선택(이동 경로, 카드 보상, 상점, 휴식)이 길게 맞물립니다.

2026년 11월 공개된 [*AlphaDefect*](https://arxiv.org/abs/2611.31076)(Chen, Yu, Komiyama)는 이 환경을 정면으로 푼 전용 강화학습 시스템입니다. 캐릭터마다 하나의 신경망을 PPO(Proximal Policy Optimization)로 13억에서 67억 번의 의사결정에 걸쳐 학습시켰고, 학습 때 보지 못한 테스트 시드의 Ascension 10에서 **별도 탐색 없이 모델이 가장 높게 본 수만 곧바로 고를 때(Greedy) 62–77%, 테스트 시점에 몇 수 앞을 더 계산하면(Test-Time Search) 68–80%의 승률**을 기록했습니다. 같은 난이도에 업로드된 인간 플레이 평균 승률이 11–20%이고, 20판 이상 올린 유저 중 80% 이상을 이긴 비율이 0.9–5.1%에 그친다는 점을 생각하면 꽤 큰 격차입니다.

<figure>
  <div class="figure-grid-2 wide">
    <img src="/images/sts2-map-official.jpg" alt="슬레이 더 스파이어 2 공식 이동 경로 맵 화면과 범례, 안정과 욕심 경로 화살표" loading="lazy" />
    <img src="/images/sts2-alphadefect-combat.png" alt="AlphaDefect 논문에 실린 슬레이 더 스파이어 2 Defect Ascension 10 보스 전투 화면" loading="lazy" />
  </div>
  <figcaption>Figure 2. 좌: 이동 경로와 노드 범례(Unknown, Merchant, Treasure, Rest, Enemy, Elite)가 보이는 <em>Slay the Spire 2</em> 실제 맵 화면 (<a href="https://www.megacrit.com/news/2024-11-07-neowsletter-issue-4/" target="_blank" rel="noopener">Mega Crit</a>) / 우: <em>AlphaDefect</em> 논문의 Ascension 10 Defect 보스 전투 화면. 손패에 기본 Defend 카드 2장이 보입니다 (<a href="https://arxiv.org/abs/2611.31076" target="_blank" rel="noopener">arXiv:2611.31076</a>).</figcaption>
</figure>

두 번째는 인터페이스의 확장, 즉 사람이 보는 화면을 그대로 읽고 마우스·키보드를 움직이는 범용 Computer Use 에이전트입니다. Epoch AI의 [*SpireClimb*](https://epoch.ai/benchmarks/spireclimb) 벤치마크는 전용 엔진 API에 직접 연결하는 대신, 사람처럼 화면을 보고 클릭하는 하네스로 슬더스 1·2의 최고 난이도를 풀게 합니다. 여기에 OpenAI의 [*ChatGPT Skydive*](https://openai.com/index/meet-skydive)처럼 스크린샷을 한 장씩 주고받으며 멈칫거리던 기존 루프를 실시간 화면 스트리밍으로 바꾼 데스크톱 에이전트가 등장하면서, 클릭과 입력 속도가 이전보다 10배에서 26배가량 빨라졌다는 보고도 이어지고 있습니다.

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
  <figcaption>Figure 3. OpenAI 공식 데모 영상: <em>Introducing Skydive in ChatGPT</em> (<a href="https://www.youtube.com/watch?v=suIHOhNhgao" target="_blank" rel="noopener">YouTube에서 보기</a>)</figcaption>
</figure>

실제로 실시간 컴퓨터 조작 에이전트가 화면을 읽고 반응하는 속도를 보면 꽤 인상적입니다. 판단과 클릭 사이의 텀이 체감상 거의 사라져서, 단순 조작 속도 자체는 이미 사람이 따라가기 어려운 구간에 들어선 듯합니다. 다만 빠르게 화면을 다룰 수 있다는 것과, 수십억 판의 경험으로 장기 기대값을 꿰뚫는 일은 아직 다른 영역입니다. *AlphaDefect* 같은 전용 강화학습이 보여준 냉정한 확률 계산과, 범용 에이전트가 보여주는 즉각적인 실행력을 함께 놓고 봐야 지금 AI가 어디까지 왔는지 덜 헷갈립니다.

---

## 2. 인간의 '아까움'을 지웠을 때 남는 것: 보상 설계와 상태 표현

그럼 다시 첫 질문으로 돌아가 보겠습니다. *AlphaDefect*는 왜 인간들이 흔히 버리던 카드 선택지까지 계산에 넣었을까요? 논문 2.3절의 보상(Rewards) 설계를 읽어보면 힌트가 꽤 단순하게 적혀 있습니다.

> *"There is no shaping for HP, relics or upgrades."* (체력, 유물, 카드 강화에 대한 중간 보상 셰이핑은 없다.)

보통 사람이 강화학습을 설계하면 자꾸 훈수를 두고 싶어집니다. "체력이 많이 남으면 가산점을 주자", "유물을 많이 먹으면 좋겠지", "강화할 때는 희귀 카드를 고르게 유도하자" 같은 식으로 중간 보상을 잘게 쪼개 넣습니다. 그런데 *AlphaDefect*는 그런 훈수를 과감히 뺐습니다. 층을 오를 때 +0.02, 막 보스를 넘길 때마다 0.1–1.5 수준의 작은 진행 신호만 두고, 최종 승리(+4, 전체 약 7점)에 보상의 대부분을 몰았습니다.

딥마인드의 데이비드 실버 등이 2021년 발표한 에세이 [*"Reward is Enough"*](https://doi.org/10.1016/j.artint.2021.103535)의 직관과 맞닿아 있는 지점입니다. 목표가 "멋진 콤보를 완성해 재미있게 이기기"가 아니라 "어쨌든 클리어 확률을 높이기" 하나로 고정되자, 에이전트의 선택은 인간이 보기에 극단적으로 변했습니다. 논문 부록 C를 보면 인간과 AI의 카드 평가 순위 상관은 0.47–0.76으로 꽤 닮았지만, 실제 픽률은 거의 매번 집거나 거의 절대 집지 않는 양극화 패턴을 보입니다. 예컨대 사일런트(Silent) 플레이어들이 3분의 1 이상 확률로 집어 드는 인기 단검 시너지 카드(`Knife Trap`, `Fan of Knives`)를 AI는 거의 거들떠보지도 않았습니다. 반대로 초반에 맞고 나가떨어지는 최악의 패를 막아준다면, 볼품없는 기본 '방어' 카드에 강화를 쓰는 일도 전혀 아까워하지 않습니다.

여기에 하나 더 눈에 띄는 실험 결과가 있습니다. 논문 뒤쪽에서 모델에 넣어 주던 입력 정보를 하나씩 빼보며(Ablation) 성능을 다시 재봤는데, 카드나 유물·적이 각각 무엇인지 구분해 주는 정보를 빼고 학습하자 아이언클래드는 **테스트 시드 1,000판은 물론이고 일상 평가 수만 판에서도 단 한 판도 이기지 못했습니다.** 또 지금 카드를 내면 피해와 방어가 어떻게 바뀌는지 게임 엔진이 미리 계산해 넘겨주던 값만 빼봐도 승률이 8.3%p 내려앉았습니다. 특히 후반부인 3막에서 격차가 크게 벌어졌습니다.

<figure>
  <img src="/images/game-ai-reward-ablation.svg" alt="인간과 AlphaDefect의 카드 선택률 양극화 개념 비교와 상태 표현 제거 실험 승률 변화" loading="lazy" />
  <figcaption>Figure 4. 좌: 승률 단일 목표에 수렴하며 나타나는 카드 선택률 양극화 개념도 / 우: 카드·유물 정체성 및 엔진 계산값 제거 시 Ascension 10 승률 변화 (<a href="https://arxiv.org/abs/2611.31076" target="_blank" rel="noopener">AlphaDefect</a>)</figcaption>
</figure>

알고리즘이 아무리 똑똑해도, 모델이 "지금 손에 든 카드가 무엇인지"와 "이 선택이 어떤 결과로 이어지는지"를 선명하게 보지 못하면 장기 승률 최적화는 힘을 쓰지 못합니다. 보상 함수가 목표를 정한다면, 상태 표현은 모델의 시력을 결정하는 셈입니다.

---

## 3. 드론 설비 검사로 시선을 옮기면: '정확도 경쟁'의 함정

여기까지 읽고 나니 요즘 제가 매달리고 있는 드론 설비 검사 플랫폼의 사진 판독 모델이 겹쳐 보였습니다. 현장에서 찍힌 배관·설비 사진을 받아 1–5등급으로 상태를 분류하고, 보수 후속 업무까지 이어주는 시스템입니다.

이전 글([라벨이 거짓말을 할 때](/posts/08-noisy-labels-and-data-integrity/))에서는 중복 조인 키로 라벨이 섞이는 무결성 버그와 비대칭 오류 비용의 기본 개념을 정리한 적이 있습니다. 이번에 게임 AI를 보며 다시 곱씹게 된 건 그보다 한 단계 앞선 질문이었습니다. **도대체 이 현장 판독 시스템에서 "게임을 이긴다"는 건 무슨 뜻일까요?**

처음엔 습관처럼 5분류 정확도(Exact Accuracy)를 목표에 걸기 쉽습니다. 적은 수의 현장 사진으로 모델을 다듬을 때도 "전체 등급을 몇 퍼센트 이상 정확히 맞혀야 한다"는 식의 합격선부터 세우곤 합니다. 그런데 실제 업무 규칙을 펼쳐놓고 보면, 1부터 5까지의 숫자는 같은 간격으로 놓여 있지 않습니다.

* **1–2등급:** 별도 후속 조치 없음 (기본 보수 관리 목록 제외)
* **3등급:** 도장 교체 대상
* **4–5등급:** 배관 교체 대상 (고위험·고비용 보수)

이 구조에서는 5칸을 골고루 잘 맞히는 시험지보다, 어디서 사람 손을 빌리고 어디서 절대 놓치면 안 되는지가 훨씬 중요해집니다. 실제로 경량 비전 모델을 동결해 고정 테스트셋을 돌려보니, 5등급 전체를 딱 맞힌 비율은 초기 목표치에 미치지 못했습니다. 하지만 업무 경계로 다시 잘라보니 모습이 달랐습니다. 조치 여부를 가르는 **1–2등급과 3–5등급의 구분은 훨씬 안정적이었고, 가장 위험한 고등급(4–5등급)을 정상(1–2등급)으로 크게 낮춰 놓친 사례는 없었습니다.**

반대로 표본이 적은 고등급을 억지로 끌어올려 보겠다고 손실 함수에 단순 클래스 가중치(제곱근 가중, 역빈도 가중)를 얹은 후보 실험들은 오히려 전체 검증 정확도가 눈에 띄게 떨어졌습니다. 중간 숫자 몇 개를 맞추려고 페널티를 비틀다 보니, 정작 중요한 "불필요한 검토는 줄이되 심각 결함은 꼭 사람에게 넘긴다"는 목표와는 멀어진 셈입니다.

<figure>
  <img src="/images/inspection-triage-spectrum.svg" alt="기존 5등급 균등 분류와 3구간 트리아지 정책 비교 다이어그램" loading="lazy" />
  <figcaption>Figure 5. 모든 오답을 동일하게 취급하는 5등급 균등 분류(상)에서, 모델 확신도와 위험 경계에 따라 자동 통과·사람 위임·우선 경보로 나누는 3구간 트리아지 정책(하)으로의 전환</figcaption>
</figure>

---

## 4. '다 맞히는 모델' 대신 '언제 넘길지 아는 시스템'으로

머신러닝 연구에서도 이 문제는 꽤 오래전부터 다뤄져 왔습니다. 논문 이름부터 보면 괜히 무거워 보이지만, 현장에서 푸는 질문으로 바꿔 보면 생각보다 단순합니다.

### ① 모르겠으면 찍지 말고 사람에게 넘기기 (Learning to Defer)
객관식 시험은 모르는 문제도 찍어야 하지만, 현장 검사는 굳이 모델 혼자 끝까지 결정할 필요가 없습니다. C. K. Chow(1970)는 애초에 모델에게 <strong>기권할 권리(Reject Option)</strong>를 주자는 고전적 틀을 제안했습니다([*On Optimum Recognition Error and Reject Tradeoff*](https://doi.org/10.1109/TIT.1970.1054406)).

이후 Madras, Pitassi, Zemel(2018, [*Predict Responsibly*](https://arxiv.org/abs/1711.06664))과 Mozannar & Sontag(2020, [*Consistent Estimators for Learning to Defer to an Expert*](https://arxiv.org/abs/2006.01862))는 이 생각을 한 걸음 더 밀어붙였습니다. 단순히 "모델이 헷갈릴 때"가 아니라, **"이 사진은 사람 전문가가 볼 때 더 잘 맞힐 것 같을 때"** 사람에게 넘기도록 시스템을 함께 학습하자는 아이디어입니다. 드론 검사라면 확신도 높은 1–2등급만 가볍게 통과시키고, 2–3등급 경계나 애매한 사진은 곧장 엔지니어 검토 큐로 올리는 3구간 구조가 됩니다.

### ② 평균 점수 대신 '놓치면 안 되는 비율'에 안전선 긋기 (Conformal Risk Control)
전체 정확도를 1%p 올리겠다고 모델을 매번 새로 학습시키기 전에, 이미 학습된 모델 바깥에 **통계적 안전선**을 먼저 두를 수 있습니다. Angelopoulos 등(ICLR 2024)의 [*Conformal Risk Control*](https://arxiv.org/abs/2208.02814)은 보정(Calibration)된 임계치를 써서 "심각 결함 누락률" 같은 위험 지표의 기댓값이 정해진 상한을 넘지 않도록 묶어둡니다. 안전선부터 고정해 두고, 그 안에서 사람 재검토량을 최대한 줄이는 방식으로 문제가 깔끔하게 바뀝니다.

### ③ 백본 교체보다 모델이 보는 시야(State) 정리하기
앞서 *AlphaDefect* 실험에서 카드 정체성과 엔진 계산값을 빼자 승률이 급락했던 것과 같은 이치입니다. 현장 사진 한 장 전체를 작게 줄여 넣으면 사람조차 부식 범위를 놓치거나 그림자에 속기 쉽습니다. 관심 영역(ROI)을 먼저 분리하고 설비 맥락 정보를 함께 주며, AI의 원래 판정과 사람이 고친 판정(그리고 변경 사유)을 따로 저장해 두어야 경계 사례가 다음 학습의 깨끗한 자산으로 쌓입니다.

| 현장의 질문 | 핵심 아이디어 | 대표 연구 |
| --- | --- | --- |
| 애매한 사진은 누가 볼까? | 모델이 억지로 찍지 않고 전문가에게 위임 | Chow (1970) · Madras et al. (2018) · Mozannar & Sontag (2020) |
| 심각 결함 누락을 어떻게 묶을까? | 위험 지표 상한을 임계치 보정으로 통제 | Angelopoulos et al. (ICLR 2024) |
| 모델에게 무엇을 보여줄까? | ROI·설비 맥락 분리 및 원본·수정 이력 보존 | *AlphaDefect* Ablation (2026)와 맞닿는 설계 |

---

## 마치며

슬더스 2 AI가 기본 '방어' 카드를 강화한 장면을 두고 사람들은 재미있는 기행처럼 이야기하지만, 엔지니어 입장에서는 꽤 정직한 결과물로 보입니다. 우리는 "잘 만든 모델이라면 5등급을 모두 똑같이 잘 맞히겠지"라는 막연한 기대를 품고 튜닝을 시작하곤 합니다. 하지만 게임 AI가 그랬듯, 실제로 의미 있는 성능은 깔끔한 시험지 점수보다 **그 시스템이 버티고 이겨야 할 진짜 조건**을 얼마나 명확하게 옮겨 적었느냐에 달려 있습니다.

드론 검사 플랫폼에서 다음 실험을 돌릴 때는 `Exact Accuracy` 숫자부터 보기 전에 한 줄만 더 적어 두려 합니다. 지금 내 모델이 풀어야 할 문제가 5지선다 객관식인지, 아니면 사람의 재검토 시간은 아끼면서 놓치면 안 되는 경계 사례만 정확히 위로 올려보내는 수비 게임인지 말입니다. 다음 검증에서는 가중치 튜닝보다 그 경계의 임계치와 보류 비용부터 다시 재보게 될 것 같습니다.

---

### 참고 문헌 및 1차 출처
* Chen, Q., Yu, T., & Komiyama, J. (2026), [AlphaDefect: Expert-Level AI for Slay the Spire 2](https://arxiv.org/abs/2611.31076) (`arXiv:2611.31076`)
* Epoch AI (2026), [SpireClimb Benchmark](https://epoch.ai/benchmarks/spireclimb)
* OpenAI (2026), [Meet Skydive: Real-time Computer Use in ChatGPT](https://openai.com/index/meet-skydive) · 공식 데모 영상: [Introducing Skydive in ChatGPT](https://www.youtube.com/watch?v=suIHOhNhgao)
* Silver, D., Singh, S., Precup, D., & Sutton, R. S. (2021), [Reward is Enough](https://doi.org/10.1016/j.artint.2021.103535), *Artificial Intelligence*, 299, 103535
* Chow, C. K. (1970), [On Optimum Recognition Error and Reject Tradeoff](https://doi.org/10.1109/TIT.1970.1054406), *IEEE Transactions on Information Theory*, 16(1), 41–46
* Madras, D., Pitassi, T., & Zemel, R. (2018), [Predict Responsibly: Improving Fairness and Accuracy by Learning to Defer](https://arxiv.org/abs/1711.06664), *NeurIPS 2018*
* Mozannar, H., & Sontag, D. (2020), [Consistent Estimators for Learning to Defer to an Expert](https://arxiv.org/abs/2006.01862), *ICML 2020*
* Angelopoulos, A. N., Bates, S., Fisch, A., Lei, L., & Schuster, T. (2024), [Conformal Risk Control](https://arxiv.org/abs/2208.02814), *ICLR 2024*
* Mega Crit (2024), [Neowsletter Issue 4](https://www.megacrit.com/news/2024-11-07-neowsletter-issue-4/) (공식 맵 스크린샷 출처)
* Google Official Blog (2016), [What we learned in Seoul with AlphaGo](https://blog.google/technology/ai/what-we-learned-in-seoul-with-alphago/)
* YouTube 참고 영상: ノアのAIゲーム部, *"AIにスレスパ2を任せたら、育てた守りを鏡で増やし始めた【ディフェクトA10／GPT-6.1 Sol】"*
