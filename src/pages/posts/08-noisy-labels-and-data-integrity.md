---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 08-noisy-labels-and-data-integrity
alt: /en/posts/08-noisy-labels-and-data-integrity/
category: Architecture
title: "라벨이 거짓말을 할 때: Noisy Labels, 희소 이벤트, 그리고 비대칭 오류 비용"
subtitle: "전이 행렬(Transition Matrix), 데이터 무결성 붕괴, 그리고 인간 검수(HITL) 데이터 플라이휠"
date: "2026.12.09"
---

## 도입: 교과서의 $y$는 깨끗하지만, 현장의 $y$는 언제나 흔들린다

머신러닝을 처음 배울 때 우리는 데이터셋의 라벨 $y$를 의심하지 않습니다. 고양이 사진에는 `cat`, 불량 이미지에는 `defect`가 붙어 있다고 전제하고 손실 함수를 최소화합니다. 하지만 실제 운영 환경에서 들어오는 라벨은 거의 예외 없이 <strong>불완전한 운영 부산물</strong>입니다.

유저의 신고 버튼은 감정적으로 눌리고, 현장 점검 기록은 담당자마다 판정 기준이 미세하게 엇갈리며, 때로는 데이터 파이프라인의 조인 키 오류 때문에 아예 다른 대상의 라벨이 조용히 붙어버립니다. 설상가상으로 정말 잡아야 하는 치명적 고장이나 악성 행위는 전체 트래픽 중 극소수(Rare Event)에 불과합니다.

이 글에서는 라벨이 오염되거나 희소한 현실에서 프로덕션 AI 팀이 모델을 살려내는 세 가지 엔지니어링 축 — <strong>① 노이즈 전이 행렬(Transition Matrix)과 오교정 방어, ② 엔티티 매핑 버그와 비대칭 오류 비용, ③ 라벨이 거의 없는 상태에서 시작하는 HITL 데이터 플라이휠</strong>을 정리합니다.

---

## 1. 타겟 데이터에 파인튜닝했는데 왜 성능이 더 떨어졌을까?

하이퍼커넥트 AI 조직이 ECCV 2022 논문(<em>FasTEN</em>)의 배경을 공유한 <em>Behind the Paper</em> 사례는 프로덕션 라벨 노이즈의 민낯을 그대로 보여줍니다.

이미 잘 관리된 대규모 클린 데이터로 학습한 분류기 A가 있었고, 입력 분포가 다른 신규 도메인 B에 맞추기 위해 B의 데이터로 파인튜닝을 진행했습니다. 교과서대로라면 도메인 적응 덕분에 성능이 올라야 했습니다. <strong>그런데 막상 파인튜닝을 하니 기존 분류기 A보다 성능이 오히려 떨어졌습니다.</strong>

원인은 모델 구조가 아니었습니다. 데이터를 직접 열어 보니, 신규 도메인 B는 과거 중요도가 낮았기 때문에 라벨링 검수 체계가 없어 <strong>오류 라벨(Noisy Labels)</strong>이 다수 섞여 있었던 것입니다. 그렇다고 데이터가 늘어날 때마다 모든 샘플을 수작업으로 전수 검수하자니 데이터 규모에 비례해 비용이 감당할 수 없이 커졌습니다.

이 지점에서 등장하는 접근이 <strong>소량의 신뢰 가능한 Clean Set과 노이즈 전이 행렬(Noise Transition Matrix)</strong>을 결합하는 방식입니다. 실제 정답이 $y = i$일 때 관측 라벨이 $\tilde{y} = j$로 오염될 확률을 행렬로 정의합니다.

$$
T_{ij} = P(\tilde{y} = j \mid y = i)
$$

만약 전이 행렬 $T$를 정확히 추정할 수 있다면, 오염된 데이터 $(\bar{x}, \bar{y})$만으로도 Clean 분류기 $f_{\phi,\theta}$의 예측 분포에 $\hat{T}^\top$를 곱해 손실을 보정(Loss Correction)할 수 있습니다.

$$
\mathcal{L}_{\text{clean}} = \mathcal{L}_{\text{CE}}\big(f_{\phi,\theta}(x), y\big) + \sum_{(\bar{x}, \bar{y}) \in \bar{\mathcal{D}}} \mathcal{L}_{\text{CE}}\big(\hat{T}^\top f_{\phi,\theta}(\bar{x}), \bar{y}\big)
$$

한발 더 나아가 오염된 라벨을 학습 도중 모델이 직접 고쳐 쓰는 <strong>라벨 교정(Label Correction)</strong>을 적용하면 데이터셋 자체가 깨끗해져 성능 상한이 더 올라갑니다. 하지만 기존 라벨 교정 기법에는 프로덕션 배포를 가로막는 치명적인 약점이 있었습니다. <strong>한 번 잘못 교정된 라벨이 다음 이터레이션으로 전파되면서 학습 전체가 무너지는 오교정 붕괴(Miscorrection Collapse)</strong>입니다. 주기적으로 자동 재학습이 도는 서비스에서 일정 확률로 모델이 망가진다면 현업에 올릴 수 없습니다.

<figure>
  <img src="/images/noisy-transition-matrix.svg" alt="Two-Head 구조 기반 실시간 전이 행렬 추정 및 오교정 방어(Revert Guard) 아키텍처" />
  <figcaption>Figure 1. 공유 백본 위 Clean/Noisy Two-Head로 미니배치마다 전이 행렬을 추정하고, 신뢰도가 낮으면 원본 라벨로 환원해 오류 전파를 차단하는 구조</figcaption>
</figure>

<em>FasTEN</em>은 이 문제를 두 가지 구조로 풀어냈습니다.
1. <strong>Two-Head 공유 백본</strong>: Feature Extractor $\phi$를 공유하고 Clean Head와 Noisy Head만 분리해, 매 미니배치마다 연산 낭비 없이 변화하는 전이 행렬 $\hat{T}$를 실시간으로 추정합니다.
2. <strong>오교정 환원 가드(Revert Guard)</strong>: 한 번 고친 라벨을 영구 정답으로 확정하지 않고, 매 스텝 Clean Head의 최대 예측 확률이 임계치 $\rho$보다 떨어지면 즉시 원본 라벨 $\bar{y}^*$로 되돌려 오류가 연쇄적으로 번지는 것을 차단합니다.

---

## 2. 모델보다 먼저 터지는 침묵의 버그: 엔티티 매핑과 비대칭 오류 비용

학술 논문의 노이즈 러닝을 적용하기 전에, 현업에서 훨씬 자주 마주치는 더 위험한 라벨 오염이 있습니다. 바로 <strong>데이터 파이프라인의 엔티티 매핑(Entity Linkage) 버그</strong>입니다.

이전에 설비 점검 이미지를 다루는 비전 플랫폼을 구축할 때 겪었던 일입니다. 촬영된 점검 이미지와 엔지니어가 판정한 상태 등급은 서로 다른 테이블에 저장되어 있었고, 둘을 잇는 조인 키로 관리번호가 쓰이고 있었습니다. 문제는 물리적으로 다른 두 점검 지점이 같은 관리번호를 공유하는 케이스가 존재했다는 점입니다. 조인 로직은 에러 한 줄 내지 않았고, 모델 학습 손실도 매끄럽게 떨어졌습니다. 하지만 실제로는 <strong>A 지점 사진에 B 지점의 등급 라벨이 조용히 붙은 채 학습</strong>되고 있었습니다.

이런 구조적 오염은 아무리 정교한 손실 함수나 정규화를 얹어도 해결되지 않습니다. <strong>학습 루프를 돌리기 전에 키 유일성 검증, 원본 이미지–라벨 샘플링 육안 대조, 버전 관리(DVC 등)를 먼저 세워야 하는 이유</strong>입니다.

<figure>
  <img src="/images/noisy-asymmetric-cost.svg" alt="중복 키 조인에 의한 침묵의 데이터 오염과 3등급-4등급 비대칭 오류 비용 행렬" />
  <figcaption>Figure 2. 학습 에러 없이 조용히 라벨을 뒤섞는 중복 키 오염(좌)과 방향에 따라 치명도가 완전히 다른 비대칭 오류 비용(우)</figcaption>
</figure>

데이터 매핑을 깨끗이 고친 뒤에도 한 가지 함정이 더 남습니다. 바로 <strong>대칭적 평가 지표(Accuracy, Macro-F1)의 착시</strong>입니다.

안전 점검이나 Trust &amp; Safety 모더레이션처럼 실패 비용이 극단적으로 다른 도메인에서는 혼동 행렬(Confusion Matrix)의 대각선 바깥 두 칸이 결코 같은 무게를 갖지 않습니다.
* <strong>3등급(주의) → 4등급(위험) 오탐</strong>: 담당자가 한 번 더 육안으로 확인하는 추가 검수 비용이 발생하지만 사고로 이어지지는 않습니다.
* <strong>4등급(위험) → 3등급(주의) 미탐</strong>: 즉각 조치가 필요한 중대 결함이나 악성 행위를 놓치게 되어 설비 안전이나 플랫폼 신뢰에 치명적 타격을 줍니다.

결국 이런 도메인에서는 단일 정확도 대신 <strong>방향별 오류율(예: <code>3→4</code> 과잉 경보율 vs <code>4→3</code> 누락률)을 명시적으로 분리해 추적</strong>해야 합니다. 또한 단일 촬영 각도나 단일 스냅샷만으로는 사람조차 판정이 흔들리는 경계 사례가 많기 때문에, <strong>다각도 자료를 함께 검토한 복수 전문가의 합의 기준</strong>을 평가셋으로 삼아야 임계치 튜닝이 의미를 갖습니다.

---

## 3. 라벨이 거의 없는 희소 이벤트: 비지도 부트스트랩과 HITL 플라이휠

현업에서 가장 난감한 상황은 라벨이 noisy한 수준을 넘어, <strong>아예 초기 정상/이상 라벨 자체가 거의 없는 상태(Cold-Start &amp; Rare Events)</strong>입니다. 다수의 설비 라인이나 신규 서비스 기능에 대해 수천 건의 고장·악성 사례가 쌓일 때까지 몇 년을 기다릴 수는 없습니다.

이때 현실적으로 작동하는 아키텍처는 처음부터 완벽한 지도학습 모델을 욕심내는 대신, <strong>운영과 라벨 수집을 동시에 돌리는 2단계 데이터 플라이휠</strong>을 설계하는 것입니다.

<figure>
  <img src="/images/noisy-hitl-flywheel.svg" alt="비지도 콜드스타트 스크리닝에서 전문가 HITL 검수를 거쳐 지도 파이프라인으로 승격하는 데이터 플라이휠" />
  <figcaption>Figure 3. 라벨이 부족한 초기에는 비지도·룰 스크리닝으로 가동하고, 불확실 샘플 중심의 HITL 검수로 신뢰 Clean Set을 쌓아 지도 파이프라인을 분리 승격하는 구조</figcaption>
</figure>

1. <strong>비지도·통계 기반 콜드스타트 가동</strong>: 라벨이 없어도 정상 운전 패턴이나 과거 유사 시점을 묶어줄 수 있는 차원 축소(PCA)·군집화(K-Means)·재구성 오차(AutoEncoder) 또는 명확한 물리·정책 룰로 먼저 운영 가치를 만듭니다. 실제로 단순 급변(Step/Spike)이나 신호 고착(Dead Signal)처럼 통계·룰이 더 빠르고 정확한 영역과, 다변량 맥락이 필요한 ML 영역을 처음부터 나누어 설계하는 편이 유지보수에 훨씬 유리합니다.
2. <strong>불확실 샘플 중심의 저마찰 HITL 검수</strong>: 모든 데이터를 무작위로 검수하는 대신, Confident Learning이나 불확실성 점수 기반으로 <em>모델이 헷갈리거나 기존 라벨과 충돌하는 소수 샘플</em>만 전문가 검수 큐로 올립니다. 이때 자유 서술 대신 사전에 정의된 고정 태그(Taxonomy)로 원클릭 기록하게 만들어야 일상 업무에 녹아듭니다.
3. <strong>파이프라인 분리 승격</strong>: 수동 라벨을 억지로 비지도 모델 피처에 끼워 넣으면 운영 시 수동 입력 의존성만 커질 수 있습니다. 초기 비지도 서빙 파이프라인은 안정적으로 유지하되, 검수된 라벨이 클래스별 최소 기준 이상 쌓였을 때 <strong>별도의 지도학습(또는 노이즈 보정) 파이프라인으로 분리 승격</strong>하는 편이 운영 리스크를 크게 낮춥니다.

---

## 4. 마치며: 모델을 믿기 전에 라벨이 태어난 경로를 먼저 추적하라

현업에서 모델 성능이 기대만큼 나오지 않을 때, 가장 먼저 열어봐야 할 곳은 모델 코드가 아니라 <strong>라벨이 생성되고 조인되는 파이프라인</strong>입니다.

* <strong>"지금 내 학습 테이블의 <code>y</code>는 엔티티 키 중복이나 시점 불일치 없이 대상과 1:1로 정확히 묶여 있는가?"</strong>
* <strong>"노이즈가 섞인 운영 라벨을 그대로 파인튜닝하거나, 오교정이 전파될 위험이 있는 자동 라벨 교정을 쓰고 있지는 않은가?"</strong>
* <strong>"오탐과 미탐의 비즈니스 비용이 다른데도 대칭적인 정확도·F1 하나로 배포 여부를 결정하고 있지는 않은가?"</strong>

데이터가 깨끗하다는 환상을 버리고, <strong>노이즈를 측정·보정하며, 비대칭 비용에 맞춰 임계치를 세우고, 현장 전문가의 판단이 자연스럽게 신뢰 데이터셋으로 쌓이는 루프</strong>를 설계할 때 비로소 모델이 프로덕션에서 버틸 수 있습니다.

---

### 참고 문헌 및 1차 출처
* Yi, J., Lee, J., Chang, B. et al. (ECCV 2022), [Learning with Noisy Labels by Efficient Transition Matrix Estimation to Combat Label Miscorrection](https://arxiv.org/abs/2111.14932)
* Hyperconnect Tech Blog, [Learning with Noisy Labels by Efficient Transition Matrix Estimation (FasTEN)](https://hyperconnect.github.io/2023/01/27/combating-noisy-labels.html)
* Hyperconnect Tech Blog, [Behind the Paper: 하이퍼커넥트 AI 조직이 제품에 기여하면서 연구하는 법](https://hyperconnect.github.io/2024/10/09/behind-the-paper.html)
* Northcutt, C., Jiang, L., &amp; Chuang, I. (2021), [Confident Learning: Estimating Uncertainty in Dataset Labels](https://arxiv.org/abs/1911.00068) (JAIR)
* Hendrycks, D. et al. (2018), [Using Trusted Data to Train Deep Networks on Labels Corrupted by Severe Noise (GLC)](https://arxiv.org/abs/1802.05300) (NeurIPS 2018)
