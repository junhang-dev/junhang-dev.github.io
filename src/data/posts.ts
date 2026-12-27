// 새 글을 추가할 때: 이 목록(최신순)에 항목을 넣고,
// src/pages/posts/<slug>.md (한국어)와 src/pages/en/posts/<slug>.md (영어)를 만듭니다.
export const posts = [
  {
    slug: '16-why-enterprise-rag-pocs-stall',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: '데모는 완벽했던 사내 RAG, 왜 PoC에서 멈추고 프로덕션에 못 갈까?',
      summary:
        'Vertex AI Search·RAG Engine·커스텀 에이전트 3단 선택 기준, 문서 ACL·Grounding, 그리고 프로덕션으로 가는 PoC 종료 조건',
    },
    en: {
      title: 'The Demo Looked Perfect—So Why Do Enterprise RAG PoCs Stall Before Production?',
      summary:
        'A 3-tier guide to Vertex AI Search, RAG Engine, and custom agents, ACL/grounding guardrails, and PoC exit criteria that ship',
    },
  },
  {
    slug: '15-docker-compose-to-cloud-run-or-gke',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: 'Docker Compose 다음이 무조건 Kubernetes여야 할까?',
      summary:
        'Cloud Run vs GKE vs Compute Engine 선택 기준, 드론·설비 ML 파이프라인 재설계, 그리고 502/504 계층별 트러블슈팅',
    },
    en: {
      title: 'Does the Step After Docker Compose Really Have to Be Kubernetes?',
      summary:
        'Choosing Cloud Run vs. GKE vs. Compute Engine, redesigning drone/plant ML pipelines, and debugging 502/504 layer by layer',
    },
  },
  {
    slug: '14-why-aws-enterprises-add-bigquery-gcp',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: 'AWS를 이미 다 쓰고 있는 대기업은 왜 굳이 빅쿼리와 GCP를 붙일까?',
      summary:
        '전면 이관 대신 Cross-Cloud Interconnect·BigQuery·GKE Attached Clusters로 푸는 실용적 멀티클라우드 전략과 FinOps',
    },
    en: {
      title: 'Why Do AWS-First Enterprises Wire BigQuery and GCP Into Their Stack?',
      summary:
        'Pragmatic multicloud with Cross-Cloud Interconnect, BigQuery FinOps, and GKE Attached Clusters instead of big-bang migrations',
    },
  },
  {
    slug: '13-iam-is-not-enough-vpc-sc-shared-vpc',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: 'IAM 권한을 다 잠갔는데, 왜 사내 기밀 데이터는 밖으로 새어 나갈까?',
      summary:
        '방화벽·IAM·VPC Service Controls 4계층 방어, Dry Run 롤아웃, 그리고 Global VPC·Shared VPC로 푸는 엔터프라이즈 클라우드 보안 경계',
    },
    en: {
      title: 'We Locked Down Every IAM Role—So Why Can Data Still Leak Out?',
      summary:
        'Four-layer defense in depth (Firewall, IAM, VPC Service Controls Dry Run) and Shared VPC landing zones for enterprise workloads',
    },
  },
  {
    slug: '12-scaling-era-control-chain-and-declaude',
    category: 'Essay',
    date: '2026.12.21',
    ko: {
      title: '보이지 않는 AI를 막으려다 칩과 #DeClaude에 부딪힌 이유',
      summary:
        '『스케일링 시대』 2부: 물리적 통제 사슬(칩·전력·데이터센터 저항), Epoch AI Scaling for Performance, 그리고 Anthropic 12/18 제한과 투명성의 역설',
    },
    en: {
      title: 'Why Controlling Invisible AI Ran Into Chips and #DeClaude',
      summary:
        "'The Scaling Era' Part 2: Compute governance, Epoch AI's Scaling for Performance, and the transparency paradox behind #DeClaude",
    },
  },
  {
    slug: '11-scaling-era-compute-and-paradox',
    category: 'Essay',
    date: '2026.12.21',
    ko: {
      title: '컴퓨트가 멈춰도 지능은 폭발할까?',
      summary:
        '『스케일링 시대』를 2026년 말에 읽으며 마주한 컴퓨트 vs 알고리즘(SIE), 효율의 함정과 비합리성, 능력과 통제의 자가모순 (1부)',
    },
    en: {
      title: 'If Compute Froze Tomorrow, Would Intelligence Still Explode?',
      summary:
        "Compute vs. algorithms (SIE), the efficiency trap and human irrationality, and the control paradox from 'The Scaling Era' (Part 1)",
    },
  },
  {
    slug: '10-game-ai-to-inspection-triage',
    category: 'Architecture',
    date: '2026.12.20',
    ko: {
      title: "AI는 왜 기본 '방어' 카드를 강화했을까?",
      summary:
        '슬레이 더 스파이어 AI의 승리 조건 설계부터, 드론 설비 판독의 3구간 트리아지 정책(Learning to Defer · Conformal Risk Control)까지',
    },
    en: {
      title: "Why Did the AI Upgrade Basic 'Defend'?",
      summary:
        'From win-condition design in Slay the Spire AI to 3-zone triage policies (Learning to Defer & Conformal Risk Control) for drone inspection',
    },
  },
  {
    slug: '09-llm-eval-without-ground-truth',
    category: 'Architecture',
    date: '2026.12.09',
    ko: {
      title: '데이터도 정답도 없는 LLM, 프로덕션 팀은 어떻게 평가하는가?',
      summary:
        '정책 우선(Policy-First) 합의 루프, LLM-as-a-Judge 60%→84% 보정, 그리고 RAG·에이전트 다층 회귀 평가',
    },
    en: {
      title: 'No Ground Truth, No Clean Dataset: How Production Teams Evaluate Open-Ended LLMs',
      summary:
        'Policy-first alignment loops, calibrating LLM-as-a-Judge from 60% to 84% agreement, and layered agent regression evals',
    },
  },
  {
    slug: '08-noisy-labels-and-data-integrity',
    category: 'Architecture',
    date: '2026.12.09',
    ko: {
      title: '라벨이 거짓말을 할 때: Noisy Labels, 희소 이벤트, 그리고 비대칭 오류 비용',
      summary:
        '전이 행렬(Transition Matrix)과 오교정 방어, 침묵의 엔티티 매핑 버그, 그리고 희소 이벤트를 위한 HITL 데이터 플라이휠',
    },
    en: {
      title: 'When Your Labels Lie: Noisy Labels, Rare Events, and Asymmetric Error Costs',
      summary:
        'On-the-fly noise transition matrices, silent entity-linkage corruption, directional cost matrices, and HITL data flywheels',
    },
  },
  {
    slug: '07-ml-objective-and-utility-modeling',
    category: 'Architecture',
    date: '2026.12.09',
    ko: {
      title: '오프라인 AUC는 올랐는데, 왜 서비스 매출은 떨어졌을까?',
      summary:
        '대리 지표의 심슨의 역설, 비즈니스 문제 완화(Problem Relaxation), 그리고 사건 예측을 넘어 효용 모델링(Utility Modeling)으로',
    },
    en: {
      title: 'Offline AUC Went Up—So Why Did Revenue Drop?',
      summary:
        'Proxy metric traps, Simpson’s paradox, business problem relaxation, and moving from event prediction to system utility modeling',
    },
  },
  {
    slug: '06-two-sided-matching-market',
    category: 'Architecture',
    date: '2026.12.09',
    ko: {
      title: '데이팅 앱은 왜 넷플릭스 추천 알고리즘을 그대로 쓸 수 없을까?',
      summary:
        '양방향 결합 확률, 인기 쏠림 붕괴(Popularity Collapse), 선택 편향 분리, 그리고 경합하는 관심을 배분하는 수급 제어 아키텍처',
    },
    en: {
      title: "Why Can't a Dating App Just Use Netflix's Recommender?",
      summary:
        'Reciprocal probability, popularity collapse, selectivity bias, and controlling rivalrous attention in two-sided matching markets',
    },
  },
  {
    slug: '05-physical-ai-manufacturing-vs-plants',
    category: 'Industrial AI',
    date: '2026.11.11',
    ko: {
      title: "로봇을 들여와도 왜 AI가 못 쓸까?",
      summary:
        '정답 없는 Physical AI 문제 정의부터 해외 플랜트의 OT·IT 아키텍처, 그리고 설비 Context 설계까지',
    },
    en: {
      title: "Why Can't Plant AI Use Robot Data Out of the Box?",
      summary:
        'From defining open-ended Physical AI problems to OT/IT boundaries, Data Flywheels, and Asset Context architecture',
    },
  },
  {
    slug: '04-beyond-msa-modular-monolith',
    category: 'Architecture',
    date: '2026.11.04',
    ko: {
      title: "아마존과 구글은 왜 다시 '모놀리스'를 이야기할까?",
      summary:
        '왜 우리는 MSA로 쪼갰고, 왜 다시 합치고 있는가? (Prime Video 사례와 내 플랫폼 설계의 고민)',
    },
    en: {
      title: 'Why Are Amazon and Google Talking About Monoliths Again?',
      summary:
        'Why We Split into Microservices, Why We Are Merging Back, and Lessons for My Own Platform',
    },
  },
  {
    slug: '03-merchant-prep-jitter',
    category: 'Architecture',
    date: '2026.11.02',
    ko: {
      title: '사장님이 [60분]을 눌렀을 때, 알고리즘은 사장님을 얼마나 믿을까?',
      summary:
        '배달 ETA 2부: 휴먼 인 더 루프(HITL), 매장 편향 보정, 그리고 배차 지터(Jitter) 최적화',
    },
    en: {
      title: 'When the Merchant Taps [60 min], How Much Does the Algorithm Actually Trust Them?',
      summary:
        'Delivery ETA Part 2: Human-in-the-loop (HITL), Merchant Bias Calibration, and Dispatch Jitter Optimization',
    },
  },
  {
    slug: '02-baemin-eta-60min',
    category: 'Architecture',
    date: '2026.10.29',
    ko: {
      title: '비 오는 금요일 저녁, 배민은 왜 60분을 띄웠을까?',
      summary:
        '배달 시간 뒤에서 작동하는 Feature Store 이원화와 데이터 드리프트(Data Drift)',
    },
    en: {
      title: 'Why Did the Food Delivery App Show 60 Minutes on a Rainy Friday?',
      summary:
        'Dual Feature Stores, Data Drift, and Quantile Regression Behind Food Delivery ETA',
    },
  },
  {
    slug: '01-physical-ai-in-plants',
    category: 'Industrial AI',
    date: '2026.10.28',
    ko: {
      title: '제조·플랜트 현장의 Physical AI, 실제로는 어디까지 와 있을까?',
      summary:
        '시연 영상 너머, 로봇이 찍은 데이터가 플랜트 보안망을 거쳐 실제 설비 점검 업무로 이어지기까지의 구조',
    },
    en: {
      title: 'Where Does Physical AI Actually Stand in Industrial Plants?',
      summary:
        'Beyond demo videos — how field robot telemetry crosses plant security boundaries to trigger real maintenance workflows',
    },
  },
  {
    slug: '00-prologue',
    category: 'Essay',
    date: '2026.10.28',
    ko: {
      title: '5년 차 엔지니어의 회고, 그리고 기록의 시작',
      summary: '정유·석유화학 플랜트 현장에서 디지털과 AI를 다루며 느낀 점과 앞으로의 공부 기록',
    },
    en: {
      title: 'A 5-Year Retrospective, and Why I Started Writing Here',
      summary:
        'Reflections on building digital and AI systems inside oil and petrochemical plants, and notes for what comes next',
    },
  },
];

export type Lang = 'ko' | 'en';

export const ui = {
  ko: {
    articles: '아티클',
    allArticles: '전체 아티클',
    tagline: '디지털 서비스의 구조와 산업 현장의 AI 엔지니어링을 공부하고 기록합니다.',
    author: '이준행',
    toc: '목차',
    copy: '🔗 아티클 링크 복사',
    copied: '✓ 링크가 복사되었습니다',
    aboutName: '이준행 (Junhang Lee)',
    aboutBio:
      '기계공학과 정유·석유화학 플랜트 현장 경험을 바탕으로 공정·설비 문제를 데이터와 AI로 해결합니다. 수율 최적화와 공정 이상탐지 프로젝트를 리드·개발하고, 데이터 기반 분석을 현업에 적용해 왔습니다. RAG 기반 설비투자 검색 에이전트를 구현하고, RT 필름 판독 자동화와 드론 검사 플랫폼도 개발·개선하고 있습니다. Seeq 플랫폼 운영과 데이터 연계, 대시보드·웹 화면 개발까지 맡아 분석 결과가 실제 업무 흐름에 연결되도록 합니다.',
    siteDescription: '이준행의 기술 블로그 — 디지털 서비스 구조와 산업 현장의 AI 엔지니어링',
  },
  en: {
    articles: 'Articles',
    allArticles: 'All Articles',
    tagline: 'Engineering notes on digital service architectures and production AI in industrial plants.',
    author: 'Junhang Lee',
    toc: 'On this page',
    copy: '🔗 Copy Article Link',
    copied: '✓ Link Copied!',
    aboutName: 'Junhang Lee',
    aboutBio:
      'With a mechanical engineering background and hands-on experience in refinery and petrochemical operations, I apply data and AI to process and equipment challenges. I have led projects in process yield optimization and process anomaly detection, bringing data-driven analysis into plant operations. I also built a RAG-based agent for equipment-investment search and continue to develop RT film inspection automation and a drone-inspection platform. Alongside project work, I manage the Seeq analytics platform, integrate data, and build dashboards and web interfaces that connect analysis to operational workflows.',
    siteDescription: "Junhang Lee's engineering blog — digital service architectures and production AI in industrial plants",
  },
} as const;
