---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 06-two-sided-matching-market
alt: /en/posts/06-two-sided-matching-market/
category: Architecture
title: "데이팅 앱은 왜 넷플릭스 추천 알고리즘을 그대로 쓸 수 없을까?"
subtitle: "양방향 결합 확률, 쏠림 붕괴, 그리고 경합하는 관심을 배분하는 수급 제어 아키텍처"
date: "2026.12.09"
---

## 도입: 오프라인 AUC는 0.85인데, 왜 시장은 말라갈까?

금요일 밤 10시, 같은 데이팅 앱을 켠 두 사람이 있습니다. 한 명(A)의 화면에는 이미 `99+`개의 좋아요 알림이 쌓여 있어 누구에게 답장해야 할지조차 엄두가 나지 않습니다. 같은 시각 다른 한 명(B)은 일주일째 스와이프를 이어가고 있지만 매칭 알림이 단 한 번도 울리지 않았습니다. 결국 A는 피로감에 앱을 끄고, B는 자존감만 상한 채 앱을 삭제합니다.

추천 모델 관점에서만 보면 이 모델은 꽤 똑똑해 보였을지 모릅니다. A를 좋아할 만한 사람을 정확히 맞혔고, B가 좋아할 만한 매력적인 프로필을 정확히 띄워줬으니까요. 오프라인 테스트셋의 클릭·스와이프 예측 AUC도 높게 나왔을 것입니다.

그런데 왜 실제 서비스 생태계는 양쪽에서 동시에 붕괴할까요? 넷플릭스나 유튜브 같은 단방향 소비 시장에서는 전혀 보이지 않던 구조적 차이가 <strong>사람과 사람을 연결하는 양방향 매칭(Two-Sided Matching)</strong>에서 정면으로 부딪히기 때문입니다.

양방향 매칭을 단순히 <em>"유저 취향을 더 정교하게 맞히는 개인화 추천"</em>으로 풀면 반드시 벽에 부딪힙니다. 이 문제의 본질은 추천 정확도가 아니라, <strong>복제 불가능하고 경합하는 인간의 관심(Rivalrous Attention)을 시장 전체에 배분하는 실시간 수급 제어(Supply-Demand Control)</strong>에 가깝습니다.

---

## 1. 영화는 나를 거절하지 않는다: 비경합재와 경합재, 그리고 확률 곱셈의 한계

추천 시스템 교과서의 출발점은 보통 <strong>협업 필터링(Collaborative Filtering)</strong>과 <strong>행렬 분해(Matrix Factorization)</strong>입니다. 유저 행과 아이템 열로 이루어진 거대한 선호도 행렬 $Y$가 소수의 잠재 벡터($U, I$)로 근사된다는 로우랭크(Low-rank) 가정입니다.

$$Y \approx U I^T, \qquad \text{rank}(Y) = k \ll \min(n, m)$$

이 수식이 넷플릭스나 스포티파이, 이커머스에서 강력하게 작동하는 이유는 대상 재화가 <strong>비경합재(Non-rivalrous Good)</strong>이거나 복제가 가능하기 때문입니다. 내가 특정 영화를 지금 재생한다고 해서 다른 100만 명이 그 영화를 못 보는 일은 없습니다. 무엇보다 영화는 <em>"이 시청자는 내 취향이 아닌데요"</em>라며 재생을 거부하지 않습니다. 단방향 예측 점수 $\hat{y} = P(A \text{ likes } B)$만 잘 맞히면 추천은 그 자리에서 성립합니다.

반면 데이팅 앱이나 에어비앤비(숙소 예약) 같은 양방향 시장에 이 논리를 그대로 넣으면 첫 단추부터 어긋납니다.

1. <strong>거절권이 존재하는 양방향 결합 확률</strong>: $A$가 $B$를 좋아할 확률이 95%라도 $B$가 $A$를 좋아할 확률이 1%라면, 실제 매칭 성사 확률은 1% 미만입니다. 최소 단위가 단방향이 아니라 $P(A \to B) \times P(B \to A)$의 결합 확률로 바뀝니다.
2. <strong>인간의 시간과 관심은 경합재(Rivalrous)</strong>: 한 사람이 하루에 성실히 확인하고 답장할 수 있는 대화 수에는 물리적 상한(Capacity Cap)이 존재합니다.

여기서 엔지니어들이 자주 빠지는 착각이 하나 있습니다. <em>"그럼 점수를 단순히 $P(A \to B) \times P(B \to A)$로 바꾸면 해결되지 않나?"</em>라는 생각입니다.

막상 프로덕션에 배포해 보면 단순 확률 곱셈만으로도 <strong>인기 쏠림 붕괴(Popularity Collapse)</strong>가 멈추지 않습니다. 상위 1~5% 프로필은 대다수 유저에게 호감을 얻기 때문에 $P(A \to B)$ 자체가 압도적으로 높고, 활동량이 많아 상호 확률 곱도 여전히 롱테일 유저보다 높게 계산되기 쉽습니다. 게다가 한 명의 최상위 유저에게 100개의 매칭이 성사되더라도, 정작 그 유저가 응답할 수 있는 인바운드 한계를 초과하는 순간 <strong>수학적 매칭 확률과 실제 대화 성사율은 완전히 갈라집니다.</strong>

<figure>
  <img src="/images/matching-exposure-collapse.svg" alt="노출 배분 제약 여부에 따른 양방향 매칭 시장의 수급 분포 비교" />
  <figcaption>Figure 1. 무제약 랭킹의 인기 쏠림 붕괴(좌)와 응답 상한선(Capacity Cap)을 고려한 노출 균형 제어(우) 비교</figcaption>
</figure>

이 때문에 에어비앤비(Airbnb)의 KDD 랭킹 논문이나 힌지(Hinge)의 <em>Most Compatible</em> 엔진(노벨 경제학상 Gale-Shapley 안정 결혼 알고리즘 응용)은 매칭을 개개인의 점수 최대화가 아니라 <strong>상호 선호와 수용 한계를 동시에 만족시키는 시장 균형(Market Equilibrium) 최적화</strong>로 다룹니다.

---

## 2. 수십만 줄의 규칙이 썩어가는 이유(Staleness)와 Two-Tower의 의미

글로벌 매칭 서비스라고 해서 처음부터 정교한 딥러닝 모델로 출발한 것은 아닙니다. 하이퍼커넥트(아자르)의 엔지니어링 블로그가 공개한 실제 전환 과정은 많은 팀이 겪는 현실을 그대로 보여줍니다.

초기에는 도메인 직관을 녹인 휴리스틱 점수 규칙으로 매칭을 제어했습니다.
* 두 유저의 언어가 같으면 `+10점`, 같은 나이대면 `+25점`
* 최근 신고 이력이 있으면 `-10,000점`
* 기기 언어가 전혀 다르면 $-\infty$ (매칭 차단)

규모가 작을 때는 직관적이고 디버깅도 쉽습니다. 문제는 국가가 수십 개로 늘고 유저 유입 경로가 바뀔 때 터집니다. 규칙 코드는 순식간에 <strong>수십만 줄</strong>로 불어나고, 새로운 성향의 유저가 들어올 때마다 기존 가중치가 엉뚱하게 작동해 성능이 서서히 부패하는 <strong>지연 문제(Staleness Problem)</strong>가 찾아옵니다. 일본 세그먼트의 매칭률을 손보려고 가중치를 만지면 중동이나 유럽 세그먼트의 유동성이 이유도 모른 채 흔들리는 유지보수 지옥에 빠집니다.

결국 규칙 기반 시스템에서 머신러닝 파이프라인으로 넘어가는 진짜 이유는 <em>"수식을 멋지게 쓰기 위해서"</em>가 아니라, <strong>변화하는 유저 분포를 인간의 수작업 수정 없이 연속 학습(Continuous Training) 파이프라인으로 흡수하기 위해서</strong>입니다.

이때 프로덕션 매칭 모델에서 <strong>Two-Tower 아키텍처</strong>가 표준처럼 쓰이는 이유도 분명합니다.
* 행렬 분해(MF)는 학습 때 한 번도 본 적 없는 신규 유저(Cold-start)나 방금 바뀐 실시간 컨텍스트를 반영하기 어렵습니다.
* 반면 <strong>User Tower(발신자 인코더)</strong>와 <strong>Peer Tower(수신자 인코더)</strong>로 양쪽 표현을 분리하면, 유저의 고유 ID뿐 아니라 프로필 사이드 정보와 <strong>실시간 행동 시퀀스(User Histories)</strong>를 독립 벡터로 압축해 둔 뒤 내적($\otimes$)이나 상호작용 레이어로 수백만 후보 중 상호 매칭 가능성을 밀리초 단위로 추론할 수 있습니다.

---

## 3. 같은 `Like = 1`이라도 무게가 다르다: 선택 편향(Selectivity Bias) 분리

모델 구조를 Two-Tower로 바꿨다고 해서 바로 정직한 점수가 나오지는 않습니다. 양방향 매칭 데이터가 가장 교묘하게 모델을 속이는 지점은 <strong>유저가 남기는 이진 라벨(<code>Like = 1</code>)의 무게가 사람마다 극단적으로 다르다</strong>는 점입니다.

* <strong>유저 X (Low Selectivity)</strong>: 프로필을 거의 읽지 않고 100명 중 90명에게 오른쪽 스와이프를 누름
* <strong>유저 Y (High Selectivity)</strong>: 사진과 자기소개를 꼼꼼히 살핀 뒤 100명 중 3명에게만 좋아요를 누름

데이터베이스 로그에는 두 행동 모두 똑같이 `like = 1`로 찍힙니다. 만약 모델이 발신자의 선택 편향(Selectivity Bias)과 수신자의 잠재 매력도(Latent Attractiveness)를 분리하지 못하면, <strong>학습 손실의 상당 부분이 '아무나 다 누르는 유저'들의 노이즈 신호를 맞추는 데 소모됩니다.</strong> 반대로 까다로운 유저 Y가 보낸 희소한 `like = 1` 신호의 가치는 묻혀버립니다.

<figure>
  <img src="/images/matching-two-tower-bias.svg" alt="Two-Tower 구조에서의 양방향 선호 및 선택 편향 분리 다이어그램" />
  <figcaption>Figure 2. 동일한 Like=1 로그에서 발신자의 선택성(Selectivity Bias)과 수신자의 잠재 매력도·응답 여력을 분리하는 구조</figcaption>
</figure>

그래서 실제 프로덕션 매칭 엔진은 이진 라벨을 생짜로 학습하기보다 <strong>유저별 발신 임계치(Selectivity)</strong>를 피처나 정규화 항으로 분리하고, 한발 더 나아가 <strong>명시적 조건과 실제 행동의 괴리</strong>를 다룹니다.

힌지(Hinge)의 추천 설계에서 강조되듯, 유저는 프로필 필터에 <em>"키 몇 이상, 특정 취미"</em> 같은 <strong>명시적 선호(Stated Preferences)</strong>를 적어두지만 실제 행동 로그를 보면 정반대 유형과 긴 대화를 나누는 경우가 흔합니다. 결국 모델이 신뢰해야 하는 것은 유저가 설정 화면에 써놓은 선언이 아니라, <strong>체류 시간·특정 사진 좋아요·첫 메시지 품질로 드러나는 실제 행동(Revealed Preferences)</strong>입니다.

---

## 4. 3단계 깔때기와 ‘국소 최적을 깨는’ 마지막 제어기

수천만 명의 유저가 동시에 접속한 환경에서 모든 쌍 $N \times N$을 실시간으로 계산하는 것은 불가능합니다. 그래서 프로덕션 매칭 시스템은 연산 비용과 시장 제어를 역할별로 쪼갠 <strong>3단계 깔때기(Multi-Stage Funnel)</strong>로 동작합니다.

<figure>
  <img src="/images/matching-three-stage-funnel.svg" alt="실시간 양방향 매칭 3단계 파이프라인 다이어그램" />
  <figcaption>Figure 3. Retrieval·Ranking(국소 점수화)에서 Marketplace Balancing(전역 수급 제어)으로 이어지는 3단계 파이프라인</figcaption>
</figure>

### Stage 1 · Retrieval (후보 추출: 수백만 → 수천 명)
지리적 거리 인덱스(Geospatial Index), 나이·언어·차단 등 하드 제약 필터, 그리고 미리 계산된 Two-Tower 임베딩 기반 ANN(Approximate Nearest Neighbor) 탐색으로 수밀리초 내에 후보 풀을 수천 명 수준으로 압축합니다.

### Stage 2 · Two-Sided Ranking (양방향 점수화: 수천 명 → 수십 명)
여기서 실시간성이 결정적입니다. 3일 전의 프로필 요약만으로는 <em>"이 사람이 지금 막 앱을 켜서 대화에 열려 있는지"</em> 알 수 없기 때문입니다. 하이퍼커넥트가 Apache Flink 기반으로 실시간 스트림 피처 조인 서비스를 구축한 사례처럼, 직전 세션의 행동 피처와 장기 임베딩을 실시간으로 결합해 LightGBM·Cross-Network·CUPID 같은 랭킹 모델이 <strong>상호 매칭 확률과 예상 대화 품질</strong>을 예측합니다.

### Stage 3 · Marketplace Balancing (전역 수급 제어기)
엔지니어링 관점에서 가장 흥미로운 마지막 단계입니다. Stage 2가 뽑아준 점수 순으로 1등부터 10등까지 그대로 화면에 띄우면 다시 Figure 1 좌측의 인기 쏠림 붕괴가 재발합니다. 그래서 Stage 3는 <strong>국소 최적(Local Optimum)을 의도적으로 훼손하면서 전역 균형(Global Equilibrium)을 지키는 제어기</strong> 역할을 합니다.
* <strong>Exposure Cap (노출 상한)</strong>: 단시간 내 이미 응답 한계치 이상의 좋아요를 받은 인기 프로필의 노출 우선순위를 동적으로 낮춤(Throttling)
* <strong>Cold-Start Exploration</strong>: 아직 행동 이력이 얇은 신규 가입자나 롱테일 풀에 일정 슬롯의 탐색 노출을 할당해 데이터 순환을 유지함

즉, 개별 유저 $A$ 입장에서는 당장 눈앞의 "100점짜리 1순위 후보"가 한 칸 뒤로 밀리더라도, <strong>시장 전체의 인바운드 병목과 응답률을 살려 결과적으로 A가 실제 대화를 나눌 확률을 높이는 트레이드오프</strong>를 코드 레벨에서 강제하는 셈입니다.

---

## 5. 마치며: 모델 정확도보다 먼저 물어야 할 제어의 질문

양방향 매칭 시스템을 처음 들여다볼 때는 Two-Tower, Graph Neural Network, Cross-Network 같은 최신 모델 아키텍처가 가장 화려해 보입니다. 하지만 실제 프로덕션에서 시스템의 성패를 가르는 지점은 모델 레이어보다 한 단계 바깥에 있습니다.

* <strong>"이 모델의 스코어링이 경합하는 인간의 응답 한계(Capacity)를 초과해 시장을 말리고 있지는 않은가?"</strong>
* <strong>"모든 <code>Like = 1</code>을 똑같은 정답으로 취급해 발신자의 선택 편향을 학습하고 있지는 않은가?"</strong>
* <strong>"개인의 국소 1등 점수를 어느 정도까지 양보해야 전체 생태계의 장기 유동성이 살아나는가?"</strong>

단방향 추천이 <em>"사용자의 취향을 맞히는 추론 문제"</em>라면, 양방향 매칭은 <strong>"예측 확률 위에 시장의 수급과 공정성을 통제하는 제어 루프(Control Loop)를 얹는 시스템 설계 문제"</strong>입니다.

그렇다면 Stage 2의 랭킹 모델은 도대체 <strong>‘무엇을 성공으로 정의하고’</strong> 학습해야 할까요? 단순히 스와이프 확률이나 매칭 건수만 높였다가 오히려 유저 리텐션이 무너지는 사례는 왜 생길까요? [다음 편(Part 2: 오프라인 AUC는 올랐는데, 왜 서비스 매출은 떨어졌을까?)](/posts/07-ml-objective-and-utility-modeling/)에서는 오프라인 AUC와 프로덕션 비즈니스 지표가 어긋나는 이유, 그리고 <strong>비즈니스 문제를 학습 가능한 효용 함수(Utility Modeling)와 목표 지표로 정렬하는 설계</strong>를 다뤄봅니다.

---

### 참고 문헌 및 1차 출처
* Hyperconnect Tech Blog, [협업 필터링을 넘어서: 하이퍼커넥트 AI의 추천 모델링](https://hyperconnect.github.io/2024/10/21/beyond-collaborative-filtering.html)
* Hyperconnect Tech Blog, [아자르에서는 어떤 추천 모델을 사용하고 있을까? (CUPID 소개)](https://hyperconnect.github.io/2024/11/19/azar-recommendation-model.html)
* Hyperconnect AI (ICDM Workshops 2024 Oral), [CUPID: A Real-Time Session-Based Reciprocal Recommendation System](https://arxiv.org/abs/2410.18087)
* Hyperconnect Tech Blog, [AI 실시간 추천 시스템을 위한 Flink 기반 스트림 조인 서비스 구축기](https://hyperconnect.github.io/2025/06/11/azar-flink-real-time-stream-join-service.html)
* Airbnb Engineering, [Airbnb Engineering and Data Science at KDD](https://medium.com/airbnb-engineering/airbnb-engineering-and-data-science-at-kdd-2018-1f53a97b896e)
* Tinder Tech Blog, [Meet the Tinder Machine Learning Team](https://medium.com/tinder/meet-the-tinder-machine-learning-team-carlos-gutierrez-742b8e2d749f)
* Gale, D., & Shapley, L. S. (1962), <em>College Admissions and the Stability of Marriage</em>, The American Mathematical Monthly (Hinge <em>Most Compatible</em> 매칭 이론 기반)
