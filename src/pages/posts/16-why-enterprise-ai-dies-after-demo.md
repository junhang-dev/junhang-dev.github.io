---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 16-why-enterprise-ai-dies-after-demo
alt: /en/posts/16-why-enterprise-ai-dies-after-demo/
category: Architecture
title: "LLM API를 붙였는데, 왜 현업 팀은 일주일 만에 안 쓰기 시작할까?"
subtitle: "Google Zanzibar 논문과 Anthropic 에이전트 가이드로 풀어본 사내 권한(ACL)·Build vs Buy 선택, 그리고 PoC를 끝내는 세 가지 축"
date: "2026.12.27"
---

## 도입: 모델보다 '사내 데이터 + 권한 + 기존 시스템' 연결이 더 어려웠다

사내에 생성형 AI 도구를 도입해 보면서 가장 뼈아프게 배운 사실 한 줄이 있습니다. <strong>"LLM API를 연결했다고 바로 좋은 AI 서비스가 만들어지는 것은 아니다. 결국 사내 데이터, 권한, 기존 시스템을 어떻게 연결하느냐가 더 중요하다."</strong>

사내 PDF 몇십 개를 벡터 DB에 넣고 LLM에 붙이면 3일 만에 회의실에서 박수가 나옵니다. 그런데 일주일만 지나면 현업 담당자들의 브라우저 탭에서 그 도구가 조용히 사라집니다. 모델이 멍청해서가 아닙니다. 실제 업무에 들어가자마자 <strong>데모에서는 일부러 빼 두었던 관문 세 개</strong>에 그대로 걸려 넘어지기 때문입니다.

<figure>
  <img src="/images/enterprise-rag-poc-funnel.svg" alt="Day 3 벡터 DB 데모에서 시작해 문서 권한 동기화, 누락 조건 되묻기와 출처 강제, 건당 비용과 보안 경계 승인 관문을 거쳐 Month 6 프로덕션 안착으로 좁아지는 엔터프라이즈 RAG 탈락 퍼널" />
  <figcaption>Figure 1. 회의실 박수를 받은 데모가 프로덕션까지 가지 못하는 이유는 모델 성능이 아니라 ACL, 신뢰 장치, 단위 비용, 그리고 종료 조건의 부재에 있습니다.</figcaption>
</figure>

---

## 1. 데모에는 절대 안 나오는 첫 번째 벽: 문서 권한(ACL)과 Google Zanzibar

사내 RAG가 프로덕션 문턱에서 가장 먼저 멈추는 이유는 보안팀이 좋아하는 단어 하나, <strong>문서 접근 권한(ACL)</strong> 때문입니다.

데모에서는 구매팀 문서도, 인사 규정도, 임원 보고서도 한 바구니에 넣고 검색합니다. 하지만 실제 회사에서는 "누가 어떤 문서를 검색 결과에 볼 수 있는가"가 질문하는 순간마다 정확하게 걸러져야 합니다. 부서가 바뀌거나 문서 공유 권한이 회수됐는데도 벡터 DB 색인에 옛날 권한이 남아 있으면, 그 순간 AI 챗봇은 가장 친절한 정보 유출 창구가 됩니다.

이 문제가 얼마나 고약한 분산 시스템 난제인지는 구글이 2019년에 공개한 <a href="https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/">Zanzibar 논문</a>을 보면 실감할 수 있습니다. Google Drive, YouTube, Cloud IAM처럼 수십억 개 문서와 그룹 권한이 실시간으로 바뀌는 환경에서, <strong>일관성 있으면서 빠르게 "이 사람에게 이 문서 조각을 보여 줘도 되는가?"를 판정</strong>하는 일은 LLM 프롬프트를 깎는 것과는 차원이 다른 인프라 문제입니다.

그래서 사내 AI 서비스를 설계할 때는 모델 선택보다 <strong>"기존 IdP·문서함 권한을 검색 시점에 어떻게 동기화하고 필터링할 것인가"</strong>를 먼저 물어야 합니다.

---

## 2. 복잡한 에이전트보다 단순한 연결이 이긴다 — Anthropic 가이드와 Build vs Buy

두 번째 함정은 "최신 멀티 에이전트 프레임워크를 다 얹고 싶어지는 욕심"입니다. Anthropic 엔지니어링 팀은 <a href="https://www.anthropic.com/engineering/building-effective-agents">Building Effective Agents</a>에서 아주 담백한 결론을 내립니다. <strong>가장 성공적인 프로덕션 팀들은 복잡한 에이전트 프레임워크가 아니라, 단순하고 조합 가능한 패턴부터 출발한다</strong>는 것입니다.

사내 검색이나 RAG를 클라우드 위에 올릴 때도 같은 원칙이 통합니다. 정답은 "가장 많이 커스터마이징할 수 있는 구조"가 아니라, <strong>실제 요구사항을 만족하면서 가장 운영 부담(Toil)이 낮은 티어</strong>입니다.

<figure>
  <img src="/images/rag-build-vs-buy-matrix.svg" alt="출시 속도, 저운영 부담, 재질의 및 툴 제어, 복합 SQL 및 규칙 네 항목으로 Tier 1 Turnkey, Tier 2 Managed Middleware, Tier 3 Custom Agent를 비교한 역량 스코어카드 매트릭스" />
  <figcaption>Figure 2. Build vs. Buy 스코어카드. 일반 지식 검색은 Turnkey가 유리하고, 누락 스펙 재질의나 SQL 조인이 필수일 때만 Custom Agent로 내려갑니다.</figcaption>
</figure>

* <strong>Tier 1 · Turnkey (Vertex AI Search · AWS Bedrock Knowledge Bases)</strong>: 커넥터·파싱·청킹·문서 ACL 필터·인용 표시까지 자동으로 묶어 줍니다. 일반 사내 지식 검색이라면 가장 빠르고 유지보수 부담이 적습니다.
* <strong>Tier 2 · Managed Middleware (<a href="https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview">Vertex AI RAG Engine</a>)</strong>: 청킹 전략, 임베딩, Vector DB, 리랭킹은 직접 고르면서 런타임 관리 부담은 줄이는 균형점입니다.
* <strong>Tier 3 · Custom Agent (Cloud Run + LangGraph / MCP)</strong>: 정형 SQL 조회와 비정형 문서 검색을 섞어야 하거나, 복잡한 업무 규칙을 강제해야 할 때 선택합니다.

실제로 저도 비개발자 동료들이 데이터와 과거 문서를 자연어로 찾을 수 있게 사내 검색 에이전트를 만들었을 때, 초반에는 Graph RAG나 여러 에이전트 프레임워크를 다 비교해 봤습니다. 그런데 현업 담당자들이 일주일 만에 도구를 닫는 진짜 이유는 <em>"추론이 덜 똑똑해서"</em>가 아니었습니다. <strong>질문에 핵심 스펙이 빠졌는데도 되묻지 않고 그럴듯하게 지어내는 문제</strong>, 그리고 <strong>어디서 찾았는지 출처 링크를 바로 검증할 수 없는 문제</strong>였습니다.

결국 화려한 오케스트레이션을 덜어 내고 단순한 하이브리드 검색 구조 위에 <strong>누락 조건 재질의(follow-up prompt)와 출처 강제 표시</strong>를 올렸을 때에야 조회 시간이 90% 가까이 줄고 현업의 매일 쓰는 도구로 자리 잡았습니다. (정답 없는 LLM 출력을 평가 루프로 가두는 이야기는 이전 글 <a href="/posts/09-llm-eval-without-ground-truth/">9편</a>에 따로 정리해 두었습니다.)

---

## 3. '영원한 파일럿'을 끝내는 세 가지 축: 가치 · 운영 부담 · 리스크

기술적으로 잘 만들어도, 경영진과 보안팀의 승인을 통과하지 못해 영원한 파일럿에 갇히는 AI 프로젝트가 수두룩합니다. 국내 기업 현장에서 "멋진 데모"가 "실제 도입 결정"으로 넘어가려면 항상 아래 세 가지 축이 동시에 설명되어야 합니다.

1. <strong>비즈니스 가치 (Business Value &amp; Exit Criteria)</strong>: 거창한 전사 전환 대신, 병목이 가장 선명한 부서 하나를 골라 <strong>2~4주짜리 소규모 PoC</strong>로 범위를 자릅니다. 시작 전에 <em>"조회 시간 50% 이상 단축, 출처 정확도 기준선, 질의 1,000건당 비용 상한"</em> 같은 종료 조건(Exit Criteria)을 문서로 합의해 두면 의사결정 부담이 확 낮아지고 Scope Creep도 막을 수 있습니다.
2. <strong>운영 부담 (Operational Overhead)</strong>: "구축하고 나면 누가 이걸 계속 돌릴 것인가?"에 답해야 합니다. IT 팀 인력이 작다면 클러스터 관리가 필요한 인프라 대신 서버리스·관리형(Cloud Run, Vertex AI RAG Engine 등)을 고르고, 핸즈온 워크숍과 운영 가이드를 같이 넘겨 현업이 자립할 수 있게 만들어야 합니다.
3. <strong>리스크 및 규제 (Risk &amp; Compliance)</strong>: 기밀 유출과 벤더 락인 우려를 정면으로 다룹니다. 문서 ACL 필터링, 엔터프라이즈 데이터 모델 미학습 보장, CMEK 암호화, 그리고 13편에서 살펴본 <strong>VPC-SC Dry Run 선검증</strong>처럼 보안팀이 직접 눈으로 확인할 수 있는 증거를 먼저 내놓아야 합니다.

---

## 4. 마치며: 네 편의 글을 관통하는 한 줄

이번 4부작(<strong>13편 데이터 경계 → 14편 데이터 중력·FinOps → 15편 운영 부담 Toil·장애 격리 → 16편 사내 권한·Build vs Buy·세 가지 축</strong>)을 마무리하며 정리된 생각은 의외로 단순합니다.

결국 기업용 클라우드와 AI 엔지니어링의 본질은 최신 서비스 이름을 가장 많이 아는 일이 아니라, <strong>"① 비즈니스 가치가 분명하고, ② 남은 팀이 감당할 수 있는 운영 부담 안에 있으며, ③ 보안·규제 리스크를 검증 가능한 경계로 통제하는 구조"</strong>를 쉬운 언어로 번역해 합의를 이끌어 내는 일입니다.

월요일 아침 현업 담당자가 다시 열어 보고 싶어 하는 도구는, 늘 데모가 가장 화려한 도구가 아니라 <strong>가장 믿을 만하고 조용하게 제 일을 해내는 도구</strong>였습니다.

---

### 참고 문헌 및 1차 출처
* Anthropic Engineering, [Building Effective Agents](https://www.anthropic.com/engineering/building-effective-agents)
* Google Research, [Zanzibar: Google's Consistent, Global Authorization System (2019)](https://research.google/pubs/zanzibar-googles-consistent-global-authorization-system/)
* Google Cloud Docs, [Vertex AI RAG Engine overview](https://cloud.google.com/vertex-ai/generative-ai/docs/rag-engine/rag-overview)
* Google Cloud Architecture Center, [Well-Architected Framework: AI and ML perspective](https://cloud.google.com/architecture/framework/perspectives/ai-ml)
