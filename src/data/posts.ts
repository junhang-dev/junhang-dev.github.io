// 새 글을 추가할 때: 이 목록(최신순)에 항목을 넣고,
// src/pages/posts/<slug>.md (한국어)와 src/pages/en/posts/<slug>.md (영어)를 만듭니다.
export const posts = [
  {
    slug: '19-scaling-servers-kills-db-connection-pool-backpressure',
    category: 'Architecture',
    date: '2026.12.31',
    ko: {
      title: '사용자가 100배 늘었는데, 서버를 100배 늘리면 왜 더 빨리 죽을까?',
      summary:
        'Cloud Run 자동 확장에서 시작해 DB 커넥션 풀 예산, 백프레셔, 그리고 장애 복구 후 밀린 작업 계산까지',
    },
    en: {
      title: 'Traffic Grew 100x—So Why Does Scaling Servers 100x Crash Faster?',
      summary:
        'From Cloud Run autoscaling to DB connection pool budgets, backpressure, and post-outage backlog drain math',
    },
  },
  {
    slug: '18-daily-backups-three-day-outage-rto-rpo',
    category: 'Architecture',
    date: '2026.12.31',
    ko: {
      title: '백업을 매일 했는데, 왜 회사는 사흘 동안 업무를 못 했을까?',
      summary:
        'GitHub의 43초 네트워크 장애와 24시간 복구에서 배운 RTO·RPO, HA와 DR, 그리고 시점이 어긋난 데이터 정합성',
    },
    en: {
      title: 'We Backed Up Every Day—So Why Was Operations Frozen for Three Days?',
      summary:
        "Lessons from GitHub's 43-second outage and 24-hour recovery: RTO/RPO, HA vs. DR, and cross-store point-in-time skew",
    },
  },
  {
    slug: '17-saved-photo-missing-ai-job-outbox',
    category: 'Architecture',
    date: '2026.12.31',
    ko: {
      title: '사진은 분명히 저장됐는데, 왜 AI는 영원히 분석을 시작하지 않았을까?',
      summary:
        'Pub/Sub에서 시작해 이중 쓰기 문제, Transactional Outbox, 그리고 멱등성으로 돌아본 작업 누락 방지 설계',
    },
    en: {
      title: 'The Photo Was Clearly Saved—So Why Did the AI Never Start Analyzing It?',
      summary:
        'From Pub/Sub to dual writes, Transactional Outbox, and idempotency: preventing silent job loss across stores',
    },
  },
  {
    slug: '16-why-enterprise-ai-dies-after-demo',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: 'LLM API를 붙였는데, 왜 현업 팀은 일주일 만에 안 쓰기 시작할까?',
      summary:
        'Google Zanzibar 논문과 Anthropic 에이전트 가이드로 풀어본 사내 권한(ACL)·Build vs Buy 선택, 그리고 PoC를 끝내는 세 가지 축',
    },
    en: {
      title: 'We Wired Up an LLM API—So Why Did Everyone Stop Using It After a Week?',
      summary:
        'From Google Zanzibar and Anthropic agent guidance to ACLs, Build vs. Buy scorecards, and three axes that move PoCs to production',
    },
  },
  {
    slug: '15-code-firewall-or-iam-cloud-toil-and-triage',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: '에러가 났을 때, 내 코드 탓인지 방화벽 탓인지 IAM 탓인지 모르는 이유',
      summary:
        "Google SRE의 Toil 개념과 AWS Builders' Library로 풀어본 서버리스 컴퓨팅 선택 기준, 배치·실시간 분리, 그리고 60초 장애 격리",
    },
    en: {
      title: "When Production Breaks, Why Can't You Tell If It's Your Code, the Firewall, or IAM?",
      summary:
        "Applying Google SRE's Toil concept and AWS Builders' Library to serverless compute choices, batch vs. real-time ML, and 60-second triage",
    },
  },
  {
    slug: '14-cloud-egress-and-serverless-dw',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: '클라우드에 넣을 땐 공짜인데, 100TB를 꺼내려다 청구서를 보고 멈춘 이유',
      summary:
        'Cloudflare의 Egress 폭로와 Google Dremel 논문에서 시작해, 대기업이 전면 이관 대신 멀티클라우드 분석·FinOps를 택하는 구조',
    },
    en: {
      title: 'Free to Upload, Painful to Leave: How Cloud Egress Shapes Enterprise Multicloud',
      summary:
        "From Cloudflare's egress critique and Google's Dremel paper to selective multicloud analytics and serverless DW FinOps guardrails",
    },
  },
  {
    slug: '13-why-cloud-data-leaks-past-iam',
    category: 'Architecture',
    date: '2026.12.27',
    ko: {
      title: 'IAM 권한을 다 잠갔는데, 왜 클라우드 데이터는 밖으로 새어 나갈까?',
      summary:
        '2019년 Capital One 유출 사건에서 시작해 Netflix·AWS·Google BeyondCorp·Spotify가 다시 그린 데이터 경계(Data Perimeter)와 조직 책임 분리',
    },
    en: {
      title: 'We Locked Down IAM—So Why Can Cloud Data Still Walk Out the Door?',
      summary:
        'From the 2019 Capital One breach to how Netflix, AWS, Google BeyondCorp, and Spotify redefined cloud data perimeters and security ownership',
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
