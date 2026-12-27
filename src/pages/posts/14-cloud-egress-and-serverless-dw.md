---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 14-cloud-egress-and-serverless-dw
alt: /en/posts/14-cloud-egress-and-serverless-dw/
category: Architecture
title: "클라우드에 넣을 땐 공짜인데, 100TB를 꺼내려다 청구서를 보고 멈춘 이유"
subtitle: "Cloudflare의 Egress 폭로와 Google Dremel 논문에서 시작해, 대기업이 전면 이관 대신 멀티클라우드 분석·FinOps를 택하는 구조"
date: "2026.12.27"
---

## 도입: 올리는 건 공짜인데, 나가는 문에는 요금소가 있다

클라우드 요금표에서 가장 의외인 규칙 하나를 꼽으라면 단연 <strong>데이터 반출료(Egress)</strong>입니다. 클라우드 창고(스토리지)로 데이터를 밀어 넣는 건 대부분 무료입니다. 그런데 정작 그 데이터를 바깥 인터넷이나 다른 클라우드로 꺼내려 하면, 출구에서 예상보다 훨씬 무거운 통행료가 붙습니다.

이 불편한 현실을 세상에 가장 직설적으로 알린 글 중 하나가 2021년 Cloudflare가 올린 <a href="https://blog.cloudflare.com/aws-egregious-egress/">AWS's Egregious Egress</a>입니다. Cloudflare는 대역폭 원가가 계속 떨어지는 동안에도 클라우드 반출 요금은 거의 그대로 머물러 있어서, 고객이 한번 큰 데이터를 쌓아 두면 쉽게 떠나지 못하는 '잠금 효과(Lock-in)'가 생긴다고 강하게 비판했습니다.

업계에서는 이걸 <strong>데이터 중력(Data Gravity)</strong>이라고 부릅니다. 데이터가 100GB 수준일 때는 어디든 가볍게 옮기지만, 100TB를 넘어 수 PB가 쌓이면 반출료와 복제 시간, 정합성 리스크 때문에 데이터 자체가 주변 시스템을 끌어당깁니다.

그래서 실제 대기업 회의실에 들어가 보면 <em>"이 벤더가 더 좋으니 기존 시스템을 통째로 옮기자"</em>는 말은 거의 통하지 않습니다. 대신 자연스럽게 한 가지 질문이 남습니다.

<strong>"데이터를 다 이사시키지 않고도, 이미 쌓인 AWS 데이터 위에서 더 적은 운영 부담으로 분석과 AI를 돌릴 수는 없을까? 그리고 '읽은 만큼 낸다'는 서버리스 분석은 진짜로 항상 더 쌀까?"</strong>

---

## 1. 데이터가 중력을 가질 때: 전면 이관 대신 '사설 통로'로 연결하기

AWS 위에서 EC2·EKS·S3·RDS까지 안정적으로 운영 중인 기업에게 빅뱅(Big-bang) 전면 이관은 대부분 최악의 선택입니다. 반출료 폭탄도 문제지만, 멀쩡한 트랜잭션 서비스를 다시 짜다가 생기는 다운타임과 조직 재학습 비용이 훨씬 크기 때문입니다.

현실적인 대기업들이 택하는 길은 훨씬 실용적입니다. <strong>기존 AWS 코어 워크로드는 그대로 두고, 분석이나 AI처럼 생산성 격차가 확실한 워크로드 1~2개만 사설 통로로 연결해 먼저 검증</strong>하는 방식입니다.

<figure>
  <img src="/images/egress-data-gravity-comparison.svg" alt="100TB 규모 데이터 환경에서 빅뱅 전면 이관과 선택적 사설 연결의 반출료 및 전환 리스크 상대 비교 막대 차트" />
  <figcaption>Figure 1. 데이터가 커질수록(Data Gravity) 전면 이관의 반출료와 전환 리스크가 급증합니다. 기존 AWS를 유지한 채 필요한 분석·AI만 사설 전용선과 캐싱으로 잇는 전략이 훨씬 가역적입니다.</figcaption>
</figure>

이때 두 클라우드나 사내망을 잇는 도로에도 급이 나뉩니다.
* <strong>빠른 PoC·소용량 백업</strong>: 공용 인터넷 위에 IPsec 암호화 터널을 씌우는 <strong>HA VPN</strong>으로 빠르게 시작합니다.
* <strong>본격적인 사설 연동(SLA·대역폭 필요)</strong>: 통신사·파트너를 경유하는 Partner Interconnect나 직접 물리는 Dedicated Interconnect, 그리고 AWS와 GCP가 사설 전용선으로 바로 맞붙도록 만든 <a href="https://cloud.google.com/network-connectivity/docs/interconnect/concepts/overview">Cross-Cloud Interconnect</a>를 검토합니다.
* <strong>컨테이너 거버넌스</strong>: AWS EKS를 당장 옮기지 않고도 <a href="https://cloud.google.com/kubernetes-engine/multi-cloud/docs">GKE Attached Clusters</a>로 Fleet에 등록하면, 기존 투자를 지키면서 보안 정책과 구성 기준선만 한 곳에서 맞출 수 있습니다.

물론 전용선을 뚫는다고 반출료가 0원이 되는 건 아닙니다. 그래서 멀티클라우드 그림을 그릴 때는 반드시 <strong>월간 전송량과 캐싱으로 줄일 수 있는 반복 읽기 비용(Egress FinOps)</strong>을 먼저 계산해 두어야 합니다.

---

## 2. '24시간 켜둔 장부'에서 '즉시 지혜'로 — Dremel 논문과 서버리스 DW

사내에서 비개발자 동료들에게 데이터베이스와 클라우드 분석을 쉽게 설명할 때, 제가 자주 썼던 비유가 있습니다.

* <strong>기존 서버형 DB (RDB · 고정 클러스터)</strong>: 손님이 오든 말든 <strong>24시간 불을 켜 두고 대기하는 장부</strong>입니다. 서버를 미리 사거나 띄워 놔야 하고, 데이터를 DB 규격에 맞춰 따로 밀어 넣어야 합니다.
* <strong>서버리스 분석 엔진 (Athena · BigQuery 등)</strong>: 파일 창고(S3·GCS)에 쌓아 둔 원본 데이터를 <strong>질문할 때만 꺼내 읽어 오는 '즉시 지혜'</strong>입니다. 준비 시간이 거의 0초이고, 안 쓸 때는 대기 비용이 0에 가깝습니다.

이 사고방식의 뿌리를 거슬러 올라가면 2010년 구글이 공개한 <strong>Dremel 논문</strong>(<a href="https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets/">Dremel: Interactive Analysis of Web-Scale Datasets</a>)이 나옵니다. 핵심 아이디어는 단순하지만 강력했습니다. <strong>데이터를 담아 두는 스토리지(컬럼형 저장소)와, SQL을 계산하는 컴퓨팅 엔진을 완전히 떼어 놓자</strong>는 것이었습니다.

덕분에 오늘날의 AWS Athena, Snowflake, Google Cloud <a href="https://cloud.google.com/bigquery/docs/introduction">BigQuery</a>는 모두 거대한 클러스터를 수동으로 키우지 않아도 페타바이트급 데이터를 빠르게 훑을 수 있게 되었습니다. 특히 AWS에서 <code>S3 + Athena + Glue</code>를 써 본 입장에서는 <em>"Athena도 서버리스인데 BigQuery가 뭐가 다르지?"</em>라는 궁금증이 자연스럽습니다.

단순 파일 조회 한두 번이면 둘 다 편합니다. 차이가 벌어지는 지점은 <strong>분석·BI·머신러닝·생성형 AI가 한 팀 안에서 엮일 때</strong>입니다. BigQuery는 분리된 컴퓨팅(Dremel)과 스토리지(Colossus) 위에 SQL뿐 아니라 BigQuery ML, Vertex AI 연계, 외부 데이터 연결(Cross-Cloud Connections와 블록 캐싱)까지 한 플랫폼으로 묶어 놓았습니다. 인프라 배관(Plumbing)을 직접 엮고 유지보수하는 인력 비용까지 따졌을 때, 많은 기업이 데이터 중력을 감수하면서도 분석 워크로드부터 붙이는 이유가 바로 여기 있습니다.

---

## 3. "서버리스니까 싸겠지"라는 착각 — 비용 곡선과 4대 FinOps 가드레일

하지만 서버리스가 마법은 아닙니다. 오히려 <em>"서버 안 띄워도 되니까 알아서 싸겠지"</em>라고 방심했다가 청구서 폭탄을 맞는 경우가 적지 않습니다.

<figure>
  <img src="/images/dw-cost-curves-finops.svg" alt="월간 쿼리 볼륨 증가에 따른 고정 서버형 DW, 서버리스 On-Demand, 파티션 누락 스캔 폭탄, Reservations 예약 슬롯의 비용 곡선 비교 그래프" />
  <figcaption>Figure 2. 비정기 탐색 구간에서는 On-Demand가 유리하지만, 파티션 없는 SELECT *가 터지면 비용이 수직 상승합니다. 정기·대규모 구간에서는 예약 슬롯(Reservations)이 예측 가능한 상한선을 만들어 줍니다.</figcaption>
</figure>

위 곡선처럼 On-Demand 스캔 과금은 <strong>"적게 쓸 때 싸다"</strong>는 장점과 <strong>"실수 한 번에 비싸다"</strong>는 양날의 검을 동시에 갖고 있습니다. 운영 환경에 서버리스 DW를 올린다면 최소한 아래 네 가지 가드레일은 습관처럼 걸어 두어야 합니다.

1. <strong><code>SELECT *</code> 금지</strong>: 컬럼형 저장소에서는 실제로 꺼내 읽은 컬럼 용량이 곧 요금입니다. 필요한 컬럼만 콕 집어 조회합니다.
2. <strong>Partitioning · Clustering 강제</strong>: 날짜나 정수 범위로 테이블을 쪼개고(Partitioning), 자주 거르는 키로 정렬해 두면(Clustering) 전체 스캔을 막을 수 있습니다. 큰 테이블은 아예 파티션 조건이 없으면 쿼리를 거부하게 막아 둡니다.
3. <strong>반복 집계는 캐싱 · Materialized View로 흡수</strong>: 대시보드가 5분마다 같은 거대 테이블을 다시 읽는 건 돈 낭비입니다. 미리 계산된 뷰나 BI Engine 같은 가속 계층을 얹습니다.
4. <strong>예측 가능한 규모는 예약 슬롯(Reservations)으로 전환</strong>: 매일 일정하게 도는 대규모 배치·리포트는 스캔당 과금 대신 용량 기반 예약 슬롯으로 옮겨야 월간 예산의 상한선이 생깁니다.

---

## 4. 마치며: 멀티클라우드는 로고 수집이 아니라 중력과 비용의 타협

AWS와 GCP 중 무엇이 절대적으로 우월한가를 묻는 질문은 현업에서는 큰 의미가 없습니다. 이미 100TB가 쌓인 회사에서 진짜 중요한 질문은 훨씬 건조하고 현실적입니다.

<strong>"우리 데이터의 중력을 존중하면서, 반출료(Egress)와 운영 인력 부담(Toil)을 다 더한 총비용(TCO)이 가장 낮은 연결 지점은 어디인가?"</strong>

전면 이관이라는 큰 도박 대신 가장 아픈 병목 하나만 사설 통로로 잇고, 서버리스의 자유로움 옆에 4가지 FinOps 안전장치를 함께 두는 것 — 결국 그게 멀티클라우드를 감당 가능한 엔지니어링으로 만드는 가장 현실적인 출발점입니다.

---

### 참고 문헌 및 1차 출처
* Cloudflare Blog, [AWS's Egregious Egress](https://blog.cloudflare.com/aws-egregious-egress/)
* Google Research, [Dremel: Interactive Analysis of Web-Scale Datasets (2010)](https://research.google/pubs/dremel-interactive-analysis-of-web-scale-datasets/)
* Google Cloud Docs, [Cloud Interconnect overview](https://cloud.google.com/network-connectivity/docs/interconnect/concepts/overview)
* Google Cloud Docs, [BigQuery overview](https://cloud.google.com/bigquery/docs/introduction)
* Google Cloud Docs, [GKE Multi-Cloud / Attached Clusters](https://cloud.google.com/kubernetes-engine/multi-cloud/docs)
