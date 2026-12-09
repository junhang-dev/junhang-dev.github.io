---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 09-llm-eval-without-ground-truth
alt: /en/posts/09-llm-eval-without-ground-truth/
category: Architecture
title: "데이터도 정답도 없는 LLM, 프로덕션 팀은 어떻게 평가하는가?"
subtitle: "정책 우선(Policy-First) 루브릭, LLM-as-a-Judge 보정, 그리고 오픈엔드 에이전트 평가 루프"
date: "2026.12.09"
---

## 도입: 정확도가 정의되지 않는 생성 문제 앞에서

전통적인 ML 프로젝트는 아무리 어려워도 한 가지는 분명했습니다. 모델이 내뱉어야 할 정답의 형태($y \in \{0, 1\}$ 또는 실수 값)가 정해져 있었다는 점입니다. 하지만 LLM 기반 제품이나 에이전트 시스템을 처음 바닥부터 만들 때는 출발선부터 막막합니다.

사내 수십 년 치 과거 기록에서 유사 사례를 찾아 추천해 주는 검색 에이전트든, 글로벌 데이팅 앱에서 두 사람이 왜 잘 어울릴지 설명해 주는 매칭 어시스턴트든, <strong>"이 상황에서 정확히 이 한 문장이 나와야 한다"</strong>는 유일한 정답지(Ground Truth)는 존재하지 않습니다.

그렇다고 평가 기준 없이 눈대중(Vibe Check)으로 프롬프트를 고치기 시작하면 지옥이 열립니다. 어제 회의실에서 불만을 산 엣지 케이스 3건을 막으려고 프롬프트를 고쳤는데, 정작 멀쩡하던 기본 케이스 20건의 품질이 조용히 망가져도 배포 전까지 알 방법이 없기 때문입니다.

이 글에서는 정답 데이터 없이 출발하는 프로덕션 팀이 LLM과 에이전트를 통제 가능한 엔지니어링 대상으로 끌어내리는 세 가지 체계 — <strong>① 정책 우선(Policy-First) 합의 루프, ② 인간과 정렬되는 LLM-as-a-Judge 설계, ③ 검색·근거·안정성을 쪼갠 에이전트 다층 회귀 평가</strong>를 정리합니다.

---

## 1. 회의실 정책이 LLM 앞에서 무너지는 이유와 Policy-First 루프

하이퍼커넥트 MGAI 팀이 Tinder의 <em>AI-enabled Discovery</em>("왜 이 상대와 잘 맞을까?" 설명 모듈)를 구축하며 공개한 시행착오는, 처음 LLM 기능을 만드는 거의 모든 팀이 겪는 벽을 정확히 짚습니다.

처음엔 PM이 좋은 생성 기준을 문서로 정리해 MLE에게 넘기고, MLE가 프롬프트 엔지니어링이나 경량 모델 파인튜닝으로 맞추려 합니다. 그런데 회의실에서 공들여 만든 정책 문서가 실제 LLM 앞에서는 세 가지 지점에서 무너집니다.

1. <strong>주관의 충돌</strong>: 같은 속성(예: 가끔 음주, 가벼운 라이딩 vs 사이클링 마니아)을 보고도 강조할 장점인지, 피해야 할 위험 신호인지 사람마다 판단이 갈립니다.
2. <strong>추상화 vs 프랑켄슈타인 딜레마</strong>: 기준을 포괄적으로 적으면 엣지 케이스가 줄줄 새고, 예외 케이스를 하나씩 추가하다 보면 규칙이 수십 줄짜리 누더기로 변합니다.
3. <strong>생성 가이드 ≠ 검증된 스티어링</strong>: PM이 쓴 '좋은 글의 가이드라인'을 LLM이 실제로 일관되게 따를 수 있는지는 넣어보기 전까지 알 수 없습니다.

<figure>
  <img src="/images/eval-policy-loop.svg" alt="초안 정책 수립, 빠른 샘플 생성, 독립 Pass/Fail 평가, 불일치 합의 합류로 이어지는 Policy-First 반복 루프" />
  <figcaption>Figure 1. 완벽한 문서를 먼저 쓰지 않고, PM과 엔지니어가 독립적인 Pass/Fail과 상세 근거(Critique)를 부딪혀 정책과 평가 기준을 동시에 다듬는 루프</figcaption>
</figure>

이 벽을 넘는 해법은 문서를 완성한 뒤 모델을 맞추는 게 아니라, <strong>초안 정책으로 일단 샘플을 뽑고, PM과 엔지니어가 각자 독립적으로 <code>Pass/Fail</code>과 상세한 근거(Critique)를 남긴 뒤 의견이 갈린 샘플만 모아 정책을 깎아 나가는 것</strong>입니다. 핵심은 두 가지입니다.
* 처음부터 <em>"정책을 지켰나?"</em>가 아니라 <em>"실제 제품 경험 관점에서 쓸 만한가?"</em>로 솔직하게 판정해 숨어 있던 암묵지를 언어로 끌어올립니다.
* 사람이 먼저 정책을 일관되게 적용할 수 있는 수준(전문가 간 평가 일치율 80% 후반~90% 초반)에 도달한 뒤에야 자동화 단계로 넘어갑니다.

---

## 2. 60%에서 84%로: 인간과 닮은 LLM-as-a-Judge 설계법

인간 전문가가 매번 새 버전마다 수백 건을 손으로 채점할 수는 없습니다. 결국 평가 병목을 풀려면 LLM을 자동 평가자(LLM-as-a-Judge)로 세워야 합니다. 하지만 처음에 정책 문서와 Few-shot 예시 몇 개만 넣고 돌리면, <strong>이분법 평가인데도 인간 전문가와의 일치율(Agreement)이 60% 수준</strong>에 머물곤 합니다.

프로덕션 팀이 Judge의 일치율을 전문가 수준(84%+)으로 끌어올리기 위해 내린 구조적 선택은 크게 네 가지입니다.

<figure>
  <img src="/images/eval-judge-design.svg" alt="LLM-as-a-Judge 평가 방식, 척도, 단계별 추론 구조 선택과 골든셋 보정 및 디버깅 활용" />
  <figcaption>Figure 2. Pointwise · Binary · 단계별 체크리스트 추론을 결합한 LLM Judge 설계와 인간 골든셋 보정 및 재사용 구조</figcaption>
</figure>

1. <strong>Pointwise &amp; Binary(Pass/Fail) 채택</strong>: 두 모델을 비교하는 Pairwise는 <em>"그래서 지금 서비스에 올릴 만한 절대 수준인가?"</em>에 답하지 못합니다. 1~5점 Likert 척도 역시 평가자마다 기준점이 흔들려 노이즈가 큽니다. OpenAI·Anthropic·Eugene Yan의 프로덕트 평가 가이드가 공통으로 권고하듯, 명확한 단일 기준에 대한 <strong>이진 판정(Pass/Fail)</strong>이 인간과 LLM 모두에게 가장 일관성이 높습니다.
2. <strong>생성 가이드가 아닌 '평가 체크리스트' 분해</strong>: 긴 정책 문서를 통째로 넣으면 LLM은 중간 규칙이나 민감 정보 제한을 쉽게 놓칩니다. 정책을 <strong>독립적으로 검증 가능한 체크리스트 항목(Policy Decomposition)</strong>으로 쪼개 넣어야 누락이 줄어듭니다.
3. <strong>암묵적 직관을 단계별 추론 예시로 번역</strong>: 인간 평가자가 남긴 <em>"자연스럽고 센스 있음"</em> 같은 짧은 코멘트는 LLM에게 아무 힌트가 되지 못합니다. Few-shot 예시를 넣을 때도 <strong>어떤 사실과 정책 항목을 대조해 왜 Pass/Fail을 내렸는지 단계별(Step-by-step) Critique</strong>를 먼저 쓰게 한 뒤 최종 판정을 출력하도록 구조화합니다.
4. <strong>Judge 자체를 평가(Eval the Evaluator) &amp; 재사용</strong>: 완성된 Judge는 반드시 인간 전문가의 골든셋으로 일치율(목표 85%+)을 검증하고, 위치·장황함 편향이 없는지 점검합니다. 일단 신뢰가 확보된 Judge의 상세 Critique 로그는 단순 합격률 집계를 넘어 <strong>실패 유형 분석(사실 오류 vs 모호한 표현 vs 약한 연결)과 학습 데이터 필터링</strong>에까지 재사용됩니다.

---

## 3. 검색·에이전트 워크플로우의 다층 회귀 평가와 아키텍처 트레이드오프

유사 문서나 과거 이력을 찾아주는 RAG·에이전트 시스템으로 시야를 넓히면, 최종 생성 문장 하나만 평가해서는 원인을 분리할 수 없습니다. 검색이 틀렸는데 생성 모델만 탓하거나, 불확실할 때 과감히 답변을 멈추고 재질문(Abstention)해야 하는데 그럴듯한 환각을 만들어내는 문제를 잡으려면 <strong>평가 레이어를 계층별로 분리</strong>해야 합니다.

개인적으로 수십 년 치 비정형 사내 이력을 바탕으로 유사 사례를 찾는 에이전트를 바닥부터 구축했을 때도, 사전에 준비된 QA 정답 데이터셋은 0건이었습니다. 이때 현업 담당자들이 실제로 던지는 대표 질의와 경계·모호 사례를 모아 아래와 같은 <strong>3계층 오프라인 회귀 평가 체계</strong>를 세웠습니다.

<figure>
  <img src="/images/eval-agent-layers.svg" alt="검색(Retrieval), 근거 대조 및 보류(Grounding &amp; Abstention), 정책 판정 및 안정성(Judge &amp; Stability)으로 나눈 에이전트 다층 평가" />
  <figcaption>Figure 3. 검색·근거 일치·반복 안정성을 계층별로 분리해 실패 원인을 특정하고 아키텍처 트레이드오프를 검증하는 에이전트 평가 파이프라인</figcaption>
</figure>

* <strong>Layer 1 · Retrieval (검색 적중률)</strong>: LLM 답변을 보기 전에 Top-K 검색 후보 안에 현업이 찾는 실제 비교 대상 문서가 들어왔는가?
* <strong>Layer 2 · Grounding &amp; Abstention (출처 근거 및 재질문)</strong>: 생성된 요약이 원문 출처 링크·속성값과 어긋나지 않는가? 입력 스펙이 부족해 억지 추론을 해야 할 상황에서는 환각 대신 명확한 추가 질문으로 되묻는가?
* <strong>Layer 3 · Completeness &amp; Repeat Stability (완결성·반복 일관성·지연시간)</strong>: 같은 질의를 반복 실행해도 핵심 근거와 결론이 흔들리지 않는가? 실패 사례는 어떤 유형으로 분류되는가?

이 평가 루프를 미리 세워 둔 덕분에 뜻밖의 부수 효과도 얻었습니다. 프로젝트 초반에는 그래프 DB 기반의 Graph RAG 프로토타입과 구조화 메타데이터 기반 하이브리드 검색(+리랭킹) 중 어떤 아키텍처를 채택할지 선택해야 했습니다.

단순 데모의 화려함이 아니라 <strong>동일한 대표 질의셋 위에서 검색 적중률, 응답 일관성, 지연시간, 데이터 갱신 및 운영 유지보수 복잡도를 나란히 측정</strong>한 결과, 훨씬 가볍고 예측 가능한 구조화 하이브리드 검색 파이프라인을 프로덕션 아키텍처로 채택할 수 있었습니다. 평가 체계가 단순히 프롬프트를 고치는 도구를 넘어, <strong>엔지니어링 아키텍처의 트레이드오프를 감으로 결정하지 않게 막아주는 기준선</strong> 역할을 한 셈입니다.

---

## 4. 마치며: AI의 불확실성을 소프트웨어의 회귀 테스트로 가두기

Anthropic과 Airbnb, DoorDash 등 에이전트를 프로덕션에 올린 엔지니어링 팀들의 결론은 놀라울 정도로 한 지점으로 모입니다. 완벽한 모델이나 마법 같은 프롬프트를 찾는 일보다, <strong>불확실한 출력을 반복 검증 가능한 회귀 테스트 루프 안에 가두는 일</strong>이 훨씬 어렵고 가치도 크다는 점입니다.

* <strong>"프롬프트를 튜닝하기 전에, PM과 엔지니어가 공유하는 한 장의 명확한 정책(Policy)이 존재하는가?"</strong>
* <strong>"자동 평가자(LLM-as-a-Judge)는 모호한 점수 대신 체크리스트 기반 이진 판정(Pass/Fail)과 인간 골든셋 검증(85%+)을 거쳤는가?"</strong>
* <strong>"검색·근거 일치·재질문·반복 일관성을 층위별로 쪼개어, 모델이나 아키텍처를 바꿀 때마다 자동으로 회귀 검증이 돌아가는가?"</strong>

정답 데이터가 없는 문제에서도 엔지니어링이 성립할 수 있는 이유는 단 하나입니다. <strong>모호한 '좋다/나쁘다'를 검증 가능한 기준과 실패 분류 체계로 번역하고, 그 기준 위에서 흔들리지 않고 이터레이션을 돌릴 수 있기 때문</strong>입니다.

---

### 참고 문헌 및 1차 출처
* Hyperconnect Tech Blog, [1부: 데이터도 정답도 없다: 하이퍼커넥트가 LLM을 길들이는 법](https://hyperconnect.github.io/2026/04/22/how-hyperconnect-built-llm-explanation-policy.html)
* Hyperconnect Tech Blog, [2부: 정책을 따르는 평가자, LLM-as-a-Judge](https://hyperconnect.github.io/2026/04/22/llm-as-a-judge-for-explanation-quality.html)
* Anthropic Engineering, [Demystifying Evals for AI Agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents)
* OpenAI, [Evaluation Best Practices (Evals Drive the Next Chapter of AI)](https://openai.com/index/evals-drive-next-chapter-of-ai/)
* Airbnb Engineering, [Eval-Driven Development: Lessons from Evaluating GenAI at Scale](https://medium.com/airbnb-engineering/eval-driven-development-lessons-from-evaluating-genai-at-scale-e817e5ae5788)
* DoorDash Engineering, [Building Ask DoorDash Part 3: Evaluation](https://careersatdoordash.com/blog/building-ask-doordash-part-three-evaluation/)
* Eugene Yan, [Product Evals](https://eugeneyan.com/writing/product-evals)
