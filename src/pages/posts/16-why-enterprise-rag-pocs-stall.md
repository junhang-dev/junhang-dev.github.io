---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 16-why-enterprise-rag-pocs-stall
alt: /en/posts/16-why-enterprise-rag-pocs-stall/
category: Architecture
title: "데모는 완벽했던 사내 RAG, 왜 PoC에서 멈추고 프로덕션에 못 갈까?"
subtitle: "Vertex AI Search·RAG Engine·커스텀 에이전트 3단 선택 기준, 문서 ACL·Grounding, 그리고 프로덕션으로 가는 PoC 종료 조건"
date: "2026.12.27"
---

## 도입: 1주일 만에 끝난 데모가 반년째 파일럿에 갇히는 이유

PDF 몇십 개를 Vector DB에 넣고 LLM에 붙이면 사내 RAG 데모는 며칠 만에 그럴듯하게 돌아갑니다. 회의실 반응도 뜨겁습니다. 그런데 막상 프로덕션 출시 얘기가 나오면 프로젝트가 조용히 멈춰 버립니다.

이른바 <strong>'PoC 지옥(PoC Purgatory)'</strong>에 빠지는 원인은 모델 성능이 부족해서인 경우가 드뭅니다. 대부분 다음 네 가지 구조적 구멍을 뒤늦게 마주하기 때문입니다.

1. <strong>문서 접근 권한(ACL) 누락</strong>: 데모에서는 전사 문서를 다 색인했지만, 실제 운영에서는 구매팀 문서와 임원 보고서를 같은 검색 풀에 섞을 수 없습니다.
2. <strong>출처 불신과 억지 추론</strong>: 질문에 핵심 스펙이 빠져 있는데도 LLM이 그럴듯하게 추측해 답을 내면, 현업 담당자는 한 번의 오답 뒤에 아예 도구를 닫아 버립니다.
3. <strong>단위 경제학(Unit Cost) 부재</strong>: 질의 1,000건당 임베딩·리랭킹·추론 비용이 얼마인지 계산하지 않아 예산 승인을 넘지 못합니다.
4. <strong>끝나지 않는 요구사항 확장(Scope Creep)</strong>: 처음에 "성공의 정의(Exit Criteria)"를 문서로 못 박아 두지 않아 PoC가 끝없이 늘어집니다.

이번 시리즈 마지막 글에서는 <strong>① RAG 아키텍처를 고르기 전 먼저 확인할 4가지 조건, ② Vertex AI Search · RAG Engine · 커스텀 에이전트 3단 선택 기준, ③ VPC-SC 경계 안의 프로덕션 RAG 청사진과 4계층 품질 디버깅, ④ PoC에서 프로덕션으로 넘어가는 4단계 실행 프레임워크</strong>를 정리합니다.

---

## 1. RAG 아키텍처를 고르기 전 먼저 확인해야 할 4가지 조건

기술 스택을 고르기 전에 질문 네 개로 문제의 모양부터 고정해야 합니다.

1. <strong>문서 권한 경계(ACL)</strong>: 모든 직원이 같은 문서를 봐도 되는가, 아니면 사용자·그룹별 권한 필터링(RBAC)이 검색 시점에 반드시 적용되어야 하는가?
2. <strong>질의 유형의 혼합도</strong>: 순수 문서 QA 중심인가, 아니면 정형 DB(SQL 스펙·가격·이력) 조회와 비정형 문서 검색이 섞여 있는가?
3. <strong>지연시간과 단위 비용 목표</strong>: p95 응답 지연(예: 3초 이내)과 질의 1,000건당 허용 가능한 비용 상한은 얼마인가?
4. <strong>운영 담당 인력</strong>: 청킹·임베딩·색인 파이프라인과 평가를 지속적으로 고칠 전담 팀이 있는가, 아니면 최소 인력으로 안정적인 사내 검색을 열어야 하는가?

---

## 2. 완전관리형부터 커스텀까지: 3단 RAG 선택 스펙트럼

Google Cloud에서 엔터프라이즈 RAG를 구축하는 경로는 크게 세 단계로 나뉩니다. 정답은 "가장 유연한 구조"가 아니라 <strong>요구사항을 충족하면서 가장 운영 부담이 낮은 단계</strong>입니다.

<figure>
  <img src="/images/rag-three-tier-spectrum.svg" alt="Vertex AI Search 완전관리형, Vertex AI RAG Engine 균형형, Cloud Run + LangGraph/MCP 커스텀 에이전트 3단 선택 스펙트럼" />
  <figcaption>Figure 1. 출시 속도·운영 부담과 제어권의 균형에 따라 고르는 엔터프라이즈 RAG 3단 선택 기준</figcaption>
</figure>

| 구분 | Tier 1 · Vertex AI Search | Tier 2 · Vertex AI RAG Engine | Tier 3 · 커스텀 에이전트 (Cloud Run) |
| :--- | :--- | :--- | :--- |
| <strong>성격</strong> | 턴키(Turnkey) 완전관리형 엔터프라이즈 검색 | 유연한 관리형 RAG 런타임/미들웨어 | <code>LangGraph / MCP</code> + Vector Search + Model Garden |
| <strong>제어 범위</strong> | 커넥터·파싱·청킹·인용·ACL 자동화 | 문서 파싱·청킹·임베딩·Vector DB 직접 선택 | 오케스트레이션, <strong>재질의·툴 호출·다중 모델</strong> 완전 제어 |
| <strong>장점</strong> | 가장 빠른 출시와 최저 운영 부담 | 커스터마이징과 관리 편의의 균형점 | 복합 업무 규칙(예: SQL 조인 + 스펙 재질의) 구현 |
| <strong>추천 상황</strong> | 일반 사내 지식 베이스 · 고객 지원 검색 | 도메인 특화 청킹과 랭킹 튜닝이 필요할 때 | 멀티 에이전트 · 엄격한 사실 검증 · 특수 워크플로우 |

---

## 3. 프로덕션 엔터프라이즈 RAG 청사진과 4계층 품질 디버깅

1편([보안 4계층과 Shared VPC](/posts/13-iam-is-not-enough-vpc-sc-shared-vpc/))과 이전 글([정답 없는 LLM 평가 루프](/posts/09-llm-eval-without-ground-truth/))을 한 장으로 합치면 프로덕션 엔터프라이즈 RAG의 표준 그림이 완성됩니다.

<figure>
  <img src="/images/enterprise-rag-vpcsc-architecture.svg" alt="기업 SSO와 Cloud Armor/IAP를 거쳐 VPC-SC 경계 안의 Cloud Run, Vertex AI RAG/Search, Gemini, GCS(CMEK·ACL), BigQuery로 연결되고 감사 및 평가 루프로 이어지는 엔터프라이즈 RAG 아키텍처" />
  <figcaption>Figure 2. SSO·ACL·CMEK·VPC-SC 경계 안에서 정형(BigQuery)과 비정형(GCS) 검색을 결합하고, Cloud Logging과 회귀 평가 루프를 붙인 프로덕션 RAG 구조</figcaption>
</figure>

실제로 사내 구매·설비 담당자들을 위한 검색 에이전트를 바닥부터 만들었을 때도 비슷한 판단을 거쳤습니다. 초반에는 Neo4j Graph RAG, LangGraph, CrewAI, MCP 등 여러 후보를 빠르게 벤치마킹했지만, 현업 인터뷰로 드러난 진짜 실패 원인은 화려한 추론 능력이 아니었습니다. <strong>"누락된 스펙을 되묻지 않고 추측해 버리는 문제"</strong>와 <strong>"출처를 믿을 수 없는 문제"</strong>였습니다.

결국 유지보수가 무거운 구조를 과감히 덜어 내고 정형 메타데이터(SQL)·비정형 문서·리랭킹을 결합한 하이브리드 파이프라인에 <strong>① 누락 스펙 재질의(follow-up prompt), ② Top-5 출처 강제 표시, ③ 사실 일관성 검증</strong>을 얹어 배포했고, 건당 30~60분 걸리던 조회 시간을 2~3분으로(<strong>90% 단축</strong>) 줄여 100명 이상의 현업 사용자가 매일 쓰는 도구로 안착시켰습니다.

운영 중 RAG 답변이 흔들릴 때는 프롬프트만 건드리지 말고 아래 4계층 순서대로 원인을 분리합니다.
1. <strong>Retrieval (검색)</strong>: 청킹 크기, 메타데이터 필터, 하이브리드 검색·Ranking API 적용 여부, Top-K 누락 점검.
2. <strong>Generation (생성)</strong>: 근거 기반(Grounding) 제약, 출처 강제 인용, 조건 부족 시 추측 대신 보류/재질문(Abstention).
3. <strong>Data Quality (데이터)</strong>: 만료된 문서, 중복 버전, 깨진 표·도면 파싱 오류 정리.
4. <strong>Eval &amp; Feedback (평가)</strong>: 대표 질의셋 회귀 테스트와 사용자 피드백 루프로 변경 전후를 정량 비교.

---

## 4. PoC 지옥에서 빠져나오는 4단계 실행 프레임워크

아무리 좋은 아키텍처도 도입 과정이 열려 있으면 프로덕션에 닿지 못합니다. 실무에서는 다음 네 단계로 PoC의 경계를 단단하게 묶는 편이 효과적입니다.

1. <strong>Discovery &amp; 병목 정량화</strong>: 현재 업무가 건당 몇 분, 연간 몇 시간을 쓰는지와 데이터 보안·의사결정권자(현업 스폰서 · 기술 담당 · 보안 검토자)를 먼저 확인합니다.
2. <strong>Time-boxed PoC (2~4주) + Exit Criteria 선합의</strong>: 모든 기능을 넣지 않고 가장 리스크가 큰 가설 1~2개만 검증합니다. 시작 전에 <strong>성공 기준(예: Top-5 출처 정확도 90%+, p95 지연 3초 이내, VPC-SC Dry Run 통과, 질의 1,000건당 비용 상한)</strong>을 문서로 합의합니다.
3. <strong>기술 지표를 경영진 언어로 번역</strong>: <em>"리랭킹 Precision이 15%p 올랐다"</em>가 아니라 <em>"조회 시간 90% 단축으로 연간 몇 시간의 구매 검토 여력이 확보된다"</em>처럼 ROI와 TCO로 치환합니다.
4. <strong>프로덕션 인계 &amp; Enablement</strong>: PoC가 끝나기 전에 IAM 최소 권한, CI/CD, 모니터링, 예산 알림(Budget Alerts)과 담당자 핸즈온 워크숍·런북까지 묶어 자립 운영으로 넘깁니다.

---

## 5. 마치며: 네 편의 글을 관통하는 한 줄

이번 4부작 엔터프라이즈 클라우드 아키텍처 시리즈 — <strong>13편 보안 경계(VPC-SC · Shared VPC) → 14편 멀티클라우드(Cross-Cloud Interconnect · BigQuery FinOps) → 15편 컴퓨팅과 트러블슈팅(Cloud Run vs GKE · 502/504) → 16편 엔터프라이즈 RAG와 PoC 전략</strong> — 를 다 쓰고 나니 결국 남는 원칙은 하나뿐이었습니다.

<strong>"좋은 클라우드 아키텍처는 최신 서비스 이름을 많이 넣은 그림이 아니라, 제약 조건과 운영 부담(Toil), 그리고 비즈니스 가치를 한 장의 검증 가능한 경계 위에 정리한 그림이다."</strong>

새로운 시스템을 설계할 때 서비스 아이콘을 꺼내기 전에 먼저 왼쪽 여백에 <em>규제·규모·운영 주체·성공 기준</em> 네 줄부터 적어 보시길 권합니다. 그 네 줄이 선명해지면 나머지 박스와 화살표는 생각보다 훨씬 단순해집니다.

---

### 참고 문헌 및 1차 출처
* Google Cloud Architecture Center, [AI and machine learning resources](https://cloud.google.com/architecture/ai-ml)
* Google Cloud Architecture Center, [Well-Architected Framework: AI and ML perspective](https://cloud.google.com/architecture/framework/perspectives/ai-ml)
* Google Developers Blog (KR), [Vertex AI RAG 엔진: 개발자 도구](https://developers.googleblog.com/ko/vertex-ai-rag-engine-a-developers-tool/)
* Google Cloud Docs, [Vertex AI RAG Engine overview](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview)
