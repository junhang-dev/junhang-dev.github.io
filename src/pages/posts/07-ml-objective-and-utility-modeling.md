---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 07-ml-objective-and-utility-modeling
alt: /en/posts/07-ml-objective-and-utility-modeling/
category: Architecture
title: "오프라인 AUC는 올랐는데, 왜 서비스 매출은 떨어졌을까?"
subtitle: "대리 지표의 함정, 비즈니스 문제 완화(Relaxation), 그리고 사건 예측을 넘어 효용 모델링(Utility Modeling)으로"
date: "2026.12.09"
---

## 도입: 모델이 거짓말을 한 게 아니라, 우리가 잘못된 질문을 던졌다

캐글(Kaggle)이나 논문 벤치마크에서 머신러닝을 풀 때는 고민이 비교적 단순합니다. 데이터셋이 주어져 있고, 손실 함수와 평가 지표(AUC, RMSE, NDCG)도 이미 정해져 있습니다. 엔지니어의 일은 피처를 다듬고 아키텍처를 바꿔 그 숫자를 0.01이라도 끌어올리는 것입니다.

하지만 실제 프로덕션 환경에 모델을 올려 본 팀이라면 누구나 한 번쯤 뼈아픈 장면을 마주합니다. 몇 주 동안 피처를 추가하고 모델을 키워 오프라인 AUC를 뚜렷하게 올렸는데, 막상 A/B 테스트에 태워 보니 <strong>클릭률은 오르는데 리텐션은 제자리이거나, 리텐션은 사상 최고치를 찍었는데 정작 결제율(PUR)이 떨어지는 현상</strong>입니다.

경제학자 찰스 굿하트(Charles Goodhart)가 남긴 유명한 법칙이 그대로 작동하는 순간입니다.

> <em>"어떤 측정 지표가 최적화의 목표(Target)가 되는 순간, 그것은 더 이상 좋은 측정 지표가 아니다."</em>

머신러닝 모델은 우리가 건네준 손실 함수를 놀라울 정도로 정직하게 최소화합니다. 프로덕션에서 모델이 어긋난다면 대부분 모델이 멍청해서가 아닙니다. <strong>우리가 <code>"진짜 비즈니스 목표"</code>를 <code>"학습 가능한 ML 손실 함수"</code>로 번역하는 과정에서 숨겨둔 가정(Hidden Assumption)이 현실에서 깨졌기 때문</strong>입니다.

[이전 글(양방향 매칭 시장의 수급 제어)](/posts/06-two-sided-matching-market/)에서 추천 시스템의 바깥쪽 제어 루프를 다뤘다면, 이번 글에서는 안쪽 랭킹 모델의 심장부인 <strong>목적 함수 설계 — ① 대리 지표가 배신하는 수학적 이유, ② 비즈니스 문제 완화(Problem Relaxation), ③ 사건 예측을 넘어선 효용 모델링(Utility Modeling)</strong>을 순서대로 정리합니다.

---

## 1. 대리 지표(Proxy Metric)가 배신하는 두 가지 수학적 이유

프로덕션에서 학습 데이터와 오프라인 지표를 아무리 정교하게 깎아도 온라인 성과로 이어지지 않는 배경에는 두 가지 구조적 함정이 반복해서 등장합니다.

### ① 추천 로직이 심어놓은 심슨의 역설(Selection Bias)

상품의 대표 썸네일이나 프로필의 첫 번째 사진처럼, 한 아이템이 가진 여러 속성(Attribute) 중 <strong>전환율이 가장 높은 대표 속성</strong>을 고르는 모델을 만든다고 해봅시다. 가장 먼저 떠오르는 해법은 직관적입니다. 과거 로그에서 속성별 전환 여부($C \in \{0, 1\}$)를 모아, 속성이 주어졌을 때 전환 확률 $\mathbb{E}[C \mid A]$을 예측하는 지도학습 모델 $f_\theta(A)$를 학습시키는 것입니다.

문제는 실제 서비스의 로그는 무작위 실험(Random Exposure)으로 쌓이지 않는다는 점입니다. 이미 돌아가고 있는 추천 로직이 특정 유형의 아이템을 특정 유저 그룹에 편향되게 노출합니다. 하이퍼커넥트 AI 팀이 매치그룹 데이팅 브랜드 협업 사례를 각색해 제시한 반례가 이 지점을 날카롭게 보여줍니다.

| 속성 유형 | 유저 그룹 X (고전환) | 유저 그룹 Y (저전환) | 실제 우위 |
| --- | --- | --- | --- |
| 속성 A | 40% | 20% | 열세 |
| <strong>속성 B</strong> | <strong>50%</strong> | <strong>30%</strong> | <strong>모든 그룹에서 우세</strong> |

표만 놓고 보면 모든 유저 그룹에서 <strong>속성 B가 속성 A보다 10%p 높습니다.</strong> 정답은 명백히 B입니다. 하지만 기존 추천 로직 때문에 속성 A는 주로 그룹 X에, 속성 B는 주로 그룹 Y에 노출되어 로그가 쌓였다면 어떻게 될까요? 관측 데이터에서 계산된 전환율은 속성 A가 40%, 속성 B가 30%로 뒤집힙니다.

<figure>
  <img src="/images/objective-simpson-confounder.svg" alt="그룹별 실제 전환율과 추천 로직 편향 후 관측 로그에서의 심슨의 역설 비교" />
  <figcaption>Figure 1. 모든 유저 그룹에서 속성 B가 우세하지만(좌), 비무작위 노출 편향이 끼어들면 관측 로그에서는 A가 우세한 것으로 역전된다(우)</figcaption>
</figure>

이 데이터로 $\mathbb{E}[C \mid A]$를 학습한 모델은 오프라인 AUC를 아무리 끌어올려도 <strong>"A가 B보다 낫다"</strong>는 정반대의 결론을 자신 있게 내립니다. 이 함정을 피해 가려면 학습 목표 자체를 단계적으로 재설계해야 합니다.

1. <strong>유저 기준 쌍대 비교(User-wise Ranking)</strong>: 같은 유저($U_1 = U_2$)가 전환한 속성과 전환하지 않은 속성을 짝지어 $p(C_1 > C_2 \mid A_1, A_2, U_1 = U_2)$를 학습하면 유저별 기본 전환율 차이는 상쇄됩니다. 하지만 여전히 <em>"대표 속성이 아니라 아이템 전체 프로필이 좋아서 전환한 경우"</em>에 속는 한계가 남습니다.
2. <strong>아이템 기준 속성 비교(Item-wise Ranking)</strong>: 같은 아이템($I_1 = I_2$) 안에서 대표 속성만 달라진 경우를 비교해 $p(\bar{C}_1 > \bar{C}_2 \mid A_1, A_2, I_1 = I_2)$를 학습하면 아이템 고유 품질의 영향이 제거됩니다.
3. <strong>시간·코호트 교란 변수 제거(RCT / 탐색 노출)</strong>: 같은 아이템이라도 시간 흐름에 따라 유저 풀이 달라지면 교란 변수(Confounder)가 다시 끼어듭니다. 결국 관측 로그의 AUC를 믿기 전에, <strong>소량의 무작위 대조 노출(Randomized Controlled Trial) 데이터를 확보해 인과적 순위를 검증</strong>하는 단계가 필수적입니다.

### ② 상관관계의 착시: "나쁜 경험도 리텐션과 양의 상관을 띤다"

리텐션이나 장기 매출은 모델이 직접 미분해 학습하기 어렵습니다. 특정 클릭 한 번이 7일 뒤 재방문으로 이어지는 인과 경로가 길고 잡음이 많기 때문입니다. 그래서 대부분 클릭률·체류 시간·대화 시간 같은 <strong>1차 대리 지표(Proxy Metric)</strong>를 먼저 찾습니다.

이때 흔히 저지르는 실수는 <strong>과거 로그에서 리텐션과 상관계수가 높은 행동을 그대로 타겟으로 잡는 것</strong>입니다. 하이퍼커넥트가 아자르(Azar)의 '아하 모멘트(Aha Moment)'를 분석하며 지적했듯, 실제 서비스 로그에서는 심지어 <strong>악성 유저를 많이 만나거나 매칭에 실패해 재시도를 많이 한 유저조차 리텐션이 높게 관측</strong>되곤 합니다.

악성 유저를 만나서 앱에 남는 것이 아닙니다. <em>"앱을 원래 열성적으로 쓰는 성향(Activity)"</em>이라는 <strong>교란 변수(Confounder)</strong>가 '모든 행동 빈도'와 '리텐션'을 동시에 끌어올리기 때문입니다.

그래서 실제 프로덕션 팀은 대리 지표 후보를 3단계 깔때기로 걸러냅니다.
* <strong>1단계 (후보 압축)</strong>: <em>"가입 후 $X$일 내 행동 $Y$를 $Z$회 수행"</em>을 이진 분류기처럼 놓고 Precision–Recall 파레토 프론티어로 유력 후보를 추립니다.
* <strong>2단계 (교란 통제 및 시계열 점검)</strong>: 국가·성별·유입 경로별로 세그먼트를 쪼개 교란을 1차 통제하고, Granger 인과성 아이디어를 빌려 해당 행동 비율의 시계열 추세와 리텐션 추세가 같이 움직이지 않는 후보를 저렴하게 탈락시킵니다.
* <strong>3단계 (최종 인과 검증)</strong>: 살아남은 소수의 후보만 추천 모델의 목적 함수에 올려 <strong>실제 온라인 A/B 테스트로 리텐션 상승 여부를 증명</strong>합니다.

---

## 2. 비즈니스 문제 완화(Problem Relaxation): 암시적 가정을 수면 위로 꺼내기

대리 지표를 인과적으로 골랐다고 끝이 아닙니다. 장기 비즈니스 목표를 실제 코드로 돌아가는 손실 함수로 내리는 과정에서 <strong>우리가 어떤 가정들을 깔고 내려왔는지 명시적으로 적어두지 않으면</strong>, A/B 테스트가 실패했을 때 원인을 영영 찾지 못합니다.

최적화 이론에서 가장 유명한 직관 중 하나가 <strong>볼록 완화(Convex Relaxation)</strong>입니다. 선형회귀에서 0이 아닌 변수를 $k$개 이하로 제한하는 $\ell_0$ 제약 문제는 조합 폭발 때문에 현실적으로 풀 수 없습니다. 그래서 라쏘(Lasso)는 $\ell_0$ 제약을 볼록한 $\ell_1$ 페널티로 바꿉니다.

$$
\underbrace{\arg\min_{\beta} \| y - X\beta \|_2^2 \ \text{s.t. } \|\beta\|_0 \le k}_{\text{풀기 어려운 원래 문제}} \quad \longrightarrow \quad \underbrace{\arg\min_{\beta} \| y - X\beta \|_2^2 + \lambda \|\beta\|_1}_{\text{풀기 쉬운 완화된 문제}}
$$

여기서 진짜 핵심은 <em>"어려운 식을 쉬운 식으로 바꿨다"</em>는 테크닉 자체가 아닙니다. <strong>완화된 문제의 해가 원래 문제의 해와 일치하려면 특정 조건(예: Restricted Isometry Property)이 만족되어야 한다는 점</strong>입니다.

비즈니스 문제를 ML 문제로 치환하는 과정도 수학적으로 완전히 같습니다. 예를 들어 <strong>"장기 매출 극대화"</strong>라는 거대한 비볼록 문제를 실시간 매칭 모델의 손실 함수로 완화하면 아래와 같은 연쇄 가정을 거치게 됩니다.

$$
\begin{aligned}
\max \; \text{Long-Term Revenue}
&\xrightarrow{\text{가정 1: 정상 상태}} \max \; (\text{DAU}_N \times \text{PUR}_N \times \text{ARPPU}_N) \\
&\xrightarrow{\text{가정 2: PUR·ARPPU 불변}} \max \; \text{DAU}_N \;\longrightarrow\; \max \; \text{Retention} \\
&\xrightarrow{\text{가정 3~9: 아하 모멘트·탐욕 매칭}} \min \sum_{(u, p, c) \in \mathcal{D}} \mathcal{L}\big(c, f(u, p)\big)
\end{aligned}
$$

겉으로 보면 누구나 흔히 만드는 <em>"예상 대화 시간 $c$를 예측하는 회귀 모델"</em>로 귀결됩니다. 하지만 하이퍼커넥트 AI 디렉터 이준영 님이 공유한 실제 프로덕션 결과가 이 완화 사슬의 진짜 위력을 보여줍니다.

<figure>
  <img src="/images/objective-relaxation-chain.svg" alt="장기 매출에서 학습 손실로 이어지는 비즈니스 문제 완화 사슬과 가정 붕괴 시 재정의 루프" />
  <figcaption>Figure 2. 비즈니스 문제 완화(Relaxation) 사슬과 온라인 A/B 테스트에서 특정 가정(PUR 불변)이 붕괴했을 때의 문제 재정의 루프</figcaption>
</figure>

이 모델은 실제 서비스 배포 후 <strong>리텐션 사상 최고치</strong>를 기록했습니다. 이는 사슬의 후반부 가정들(대화 시간 예측 → 아하 모멘트 → 리텐션)이 현실에서 잘 작동했다는 뜻입니다. <strong>그런데 동시에 구매 전환율(PUR)이 떨어졌습니다.</strong>

만약 완화 사슬 없이 감으로 모델을 만들었다면, 팀은 <em>"모델 용량이 부족한가? 피처를 더 넣어볼까?"</em>라며 엉뚱한 하이퍼파라미터 튜닝에 몇 달을 날렸을 것입니다. 반대로 가정을 명시해 둔 팀은 <strong>단번에 '가정 2(DAU가 변해도 PUR은 변하지 않는다)'가 깨졌음을 특정</strong>했습니다. 곧바로 매출 분해식을 $\text{DAU} \times \text{PUR} \times \text{ARPPU}$ 대신 <strong>구매자 수($\text{Purchase Users}$) $\times$ $\text{ARPPU}$</strong>로 다시 쓰고, <strong>구매자의 리텐션과 경험을 직접 최적화하는 완화 문제</strong>로 방향을 틀 수 있었습니다.

비즈니스 문제 완화는 논문용 수식 장난이 아닙니다. <strong>온라인 지표가 엇갈릴 때 어느 나사가 풀렸는지 즉시 찾아내는 프로덕션 디버깅 지도</strong>입니다.

---

## 3. 사건 예측(Event Prediction)에서 효용 모델링(Utility Modeling)으로

최근 글로벌 AI 조직들이 공통적으로 강조하는 마지막 전환점은 <strong>단일 사건 예측(Event Prediction)에서 효용 모델링(Utility Modeling)으로의 이동</strong>입니다.

전통적인 ML 모델은 단일 사건의 확률을 맞히는 데 집중합니다.
* 유저가 이 프로필에 좋아요를 누를까? → $P(\text{like})$
* 유저가 이 상품을 클릭할까? → $P(\text{click})$
* 유저가 상대를 신고할까? → $P(\text{report})$

하지만 프로덕션에서 모든 사건의 무게는 결코 같지 않습니다. 스와이프 100번 중 아무 생각 없이 누른 `like` 1건과, 진지한 대화와 재방문으로 이어지는 매칭 1건은 전혀 다른 가치를 지닙니다. 반대로 클릭률을 2% 올리는 대신 악성 유저 노출이나 허위 신고·이탈 위험이 0.5% 늘어난다면, 시스템 전체의 장기 가치는 오히려 마이너스가 됩니다.

그래서 성숙한 프로덕션 랭킹 시스템은 개별 이벤트 확률을 출력하는 데서 멈추지 않고, <strong>각 이벤트가 유저와 생태계 전체에 주는 순효용(Expected Net Utility)</strong>을 목적 함수로 조립합니다.

$$
U(u, v) = \sum_{k} w_k \, P(e_k \mid u, v) \;-\; \sum_{m} c_m \, P(h_m \mid u, v)
$$

여기서 $P(e_k)$는 매칭 성사·지속 대화·재방문·결제 같은 긍정적 이벤트 확률이고, $P(h_m)$은 무응답 피로·신고·차단·이탈 같은 부정적 이벤트(또는 상위 인기 유저의 제한된 노출 슬롯을 점유하는 기회비용)입니다.

<figure>
  <img src="/images/objective-utility-modeling.svg" alt="단일 이벤트 예측 구조와 긍정·부정 비용을 결합한 시스템 효용 모델링 구조 비교" />
  <figcaption>Figure 3. 단일 이벤트 확률 정렬(상)과 긍정 가치·부정 비용·온라인 가드레일을 결합한 효용 모델링(하) 비교</figcaption>
</figure>

이 구조로 넘어오면 <strong>오프라인 평가와 온라인 실험의 설계 기준</strong>도 완전히 달라집니다.

* <strong>오프라인 평가의 재정의</strong>: 편향된 전체 로그의 단순 AUC 대신, 무작위 탐색 슬롯이나 역확률 가중치(IPS)로 보정된 평가셋에서 <strong>예상 효용 $U(u, v)$의 순위 개선</strong>을 봅니다.
* <strong>다중 지표 온라인 가드레일(Guardrails)</strong>: 1차 목표 지표 하나만 보고 승패를 가리지 않습니다. 리텐션(성장), PUR/ARPPU(수익화), 신고율/노출 형평성(안전·유동성)을 가드레일 지표로 동시에 걸고, 코드 배포 없이 실험 파라미터와 가중치 $(w_k, c_m)$를 빠르게 바꿔 검증할 수 있는 <strong>정책 기반 실험 엔진(Policy Engine)</strong>을 통해 이터레이션 주기를 압축합니다.

---

## 4. 마치며: 모델을 키우기 전에 손실 함수의 가정부터 의심하라

오프라인 지표와 실제 비즈니스 성과가 어긋날 때, 엔지니어에게 가장 유혹적인 선택은 <em>"더 큰 모델, 더 많은 피처, 더 정교한 임베딩"</em>으로 달려가는 것입니다. 하지만 잘못된 방향의 손실 함수를 더 정교하게 최적화할수록, 모델은 오히려 비즈니스 목표에서 더 빠르고 완벽하게 멀어집니다.

모델 학습 코드를 돌리기 전에 먼저 아래 세 가지를 적어보는 습관이 아키텍처 선택보다 훨씬 큰 레버리지를 만듭니다.

1. <strong>"현재 학습 데이터의 노출 분포가 내 손실 함수에 심슨의 역설이나 교란 변수를 심고 있지는 않은가?"</strong>
2. <strong>"최종 비즈니스 목표에서 이 손실 함수로 내려오는 완화 사슬 중, 내가 암묵적으로 '변하지 않는다'고 가정한 지표는 무엇인가?"</strong>
3. <strong>"이 모델은 개별 이벤트 확률을 맞히고 있는가, 아니면 부작용과 기회비용까지 차감한 시스템 전체의 순효용(Net Utility)을 높이고 있는가?"</strong>

결국 프로덕션 AI 엔지니어링에서 모델은 답을 찾는 계산기일 뿐입니다. <strong>무엇을 최적화할지 정의하고, 깨진 가정을 온라인 실험으로 잡아내며, 다시 문제 정의로 돌아가는 이터레이션 루프</strong> 자체가 진짜 엔지니어링의 본체입니다.

---

### 참고 문헌 및 1차 출처
* Hyperconnect Tech Blog, [왜 막상 배포하면 효과가 없지? 타겟 지표에 맞는 ML모델 train/eval 설계하기](https://hyperconnect.github.io/2025/11/28/how-to-set-ml-objective.html)
* Hyperconnect Tech Blog, [비즈니스 문제를 AI 문제로 정렬하는 방법](https://hyperconnect.github.io/2026/01/12/how-to-relax-a-business-problem.html)
* Hyperconnect Tech Blog, [아자르에서 AI 기반 추천 모델의 타겟 지표를 설정하는 방법 (feat. 아하 모멘트)](https://hyperconnect.github.io/2024/04/26/azar-aha-moment.html)
* Hyperconnect Tech Blog, [클릭 한 번으로 실험 시작! 이터레이션 사이클을 단축하는 추천 실험 시스템 개발기](https://hyperconnect.github.io/2025/08/26/azar-recsys-experiment-framework.html)
* Airbnb Engineering, [Airbnb Engineering and Data Science at KDD](https://medium.com/airbnb-engineering/airbnb-engineering-and-data-science-at-kdd-2018-1f53a97b896e)
* Goodhart, C. A. E. (1975) / Strathern, M. (1997), <em>Goodhart's Law</em> (Proxy metric over-optimization)
* Tibshirani, R. (1996), <em>Regression Shrinkage and Selection via the Lasso</em>, Journal of the Royal Statistical Society: Series B (Convex relaxation foundation)
