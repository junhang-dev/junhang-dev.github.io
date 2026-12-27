---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 14-why-aws-enterprises-add-bigquery-gcp
alt: /en/posts/14-why-aws-enterprises-add-bigquery-gcp/
category: Architecture
title: "AWS를 이미 다 쓰고 있는 대기업은 왜 굳이 빅쿼리와 GCP를 붙일까?"
subtitle: "전면 이관 대신 Cross-Cloud Interconnect·BigQuery·GKE Attached Clusters로 푸는 실용적 멀티클라우드 전략과 FinOps"
date: "2026.12.27"
---

## 도입: "우리는 이미 AWS를 다 쓰고 있습니다"

엔터프라이즈 환경에서 새로운 클라우드 서비스를 검토할 때 가장 먼저 튀어나오는 문장은 대부분 비슷합니다. <em>"EC2, EKS, S3, RDS까지 전부 AWS 위에 안정적으로 돌아가고 있는데, 굳이 멀티클라우드를 열어 운영 복잡도만 늘릴 이유가 있나요?"</em>

솔직히 말하면 아주 타당한 반론입니다. 기존 트랜잭션 워크로드를 한 번에 걷어내는 <strong>빅뱅(Big-bang) 전면 이관</strong>은 다운타임 리스크도 크고, 팀의 재학습 비용까지 감당해야 합니다.

그래서 실제로 AWS를 주력으로 쓰는 대기업이 Google Cloud를 도입할 때는 대부분 다른 길을 택합니다. 기존 AWS 앱은 그대로 둔 채, 데이터 웨어하우스·운영 부담(Toil)·생성형 AI 파이프라인처럼 <strong>ROI와 생산성 격차가 뚜렷한 워크로드 1~2개만 사설 전용선으로 연결해 먼저 검증</strong>하는 방식입니다.

이 글에서는 멀티클라우드를 "이상적인 벤더 중립"이 아니라 현실적인 아키텍처와 비용(FinOps) 문제로 바라보며, <strong>① 연결 전 먼저 확인해야 할 3가지 제약, ② AWS와 GCP를 잇는 네트워크 선택(HA VPN vs Interconnect), ③ Athena·Redshift 경험자가 BigQuery에 주목하는 이유와 비용 가드레일, ④ EKS를 당장 옮기지 않고 정책을 통합하는 GKE Attached Clusters</strong>를 정리합니다.

---

## 1. 멀티클라우드를 연결하기 전 먼저 확인해야 할 3가지 제약

두 클라우드 사이에 화살표를 긋기 전에, 먼저 숫자 세 개를 확인하지 않으면 나중에 청구서와 지연시간에서 반드시 발목을 잡힙니다.

1. <strong>AWS 리전과 월간 데이터 전송량</strong>: 원본 S3·RDS 데이터가 어느 리전에 있는지, 그리고 일배치로 수십 GB만 넘기는지 아니면 수십 TB를 주기적으로 오가는지가 연결 방식(VPN vs 전용선)과 지연시간 허용치를 결정합니다.
2. <strong>Egress 비용 민감도(FinOps)</strong>: 멀티클라우드에서 가장 숨기기 쉬운 비용은 연산이 아니라 <strong>클라우드 간 데이터 반출(Egress)</strong>입니다. 공용 인터넷을 통한 대량 전송 비용과, 캐싱/스테이징으로 반복 읽기를 줄였을 때의 월간 비용을 사전에 모델링해야 합니다.
3. <strong>보안·규제와 SLA 요구</strong>: 금융·제조·에너지처럼 사설망 경유와 예측 가능한 대역폭·SLA(99.9%~99.99%)가 필수인지, 아니면 초기 파일럿이라 빠른 암호화 터널만으로 충분한지를 가릅니다.

---

## 2. AWS와 GCP를 잇는 네트워크: HA VPN vs Interconnect

<figure>
  <img src="/images/multicloud-aws-gcp-interconnect.svg" alt="AWS VPC와 GCP Shared VPC·BigQuery·Vertex AI를 Cross-Cloud Interconnect로 연결하고 GKE Attached Clusters로 EKS 거버넌스를 통합하는 멀티클라우드 아키텍처" />
  <figcaption>Figure 1. 기존 AWS 워크로드를 유지한 채 Cross-Cloud Interconnect로 BigQuery·Vertex AI를 연결하고, EKS는 GKE Attached Clusters로 정책을 통합하는 점진적 멀티클라우드 구조</figcaption>
</figure>

온프레미스나 타 클라우드를 Google Cloud의 Shared VPC에 연결하는 선택지는 크게 네 가지입니다. 핵심 기준은 <strong>대역폭, 구축 속도, SLA, 이그레스 비용 구조</strong>입니다.

| 연결 옵션 | 대표 대역폭 / 경로 | 암호화 및 SLA | 적합한 시나리오 |
| :--- | :--- | :--- | :--- |
| <strong>HA VPN</strong> | 공용 인터넷 경유 (IPsec) | 기본 IPsec 암호화 · 99.99% SLA(이중화 구성) | 빠른 PoC, 소용량 전송, 전용선의 백업 경로 |
| <strong>Partner Interconnect</strong> | 통신사/파트너 경유 사설 연결 (50Mbps~50Gbps) | MACsec 또는 IPsec 조합 · 99.9%~99.99% | 물리 코로케이션 없이 온프레미스와 사설 연동 |
| <strong>Dedicated Interconnect</strong> | 물리 직접 연결 (10Gbps / 100Gbps) | MACsec 지원 · 최저 지연 · 99.99% | 대규모 온프레미스 데이터센터·공장망 연동 |
| <strong>Cross-Cloud Interconnect</strong> | AWS ↔ GCP 직접 사설 전용선 | MACsec/IPsec · 전용 대역폭 · 공동 오픈 스펙 | <strong>AWS 원본 데이터 + GCP BigQuery/Vertex AI</strong> 본격 연동 |

특히 Google Cloud와 AWS가 공동 설계한 멀티클라우드 전용 연결을 활용하면, 복잡한 DIY 라우팅 없이도 두 클라우드 VPC 사이에 고속·저지연·사설 암호화 통로를 빠르게 열어 두고 <strong>예측 가능한 비용 구조로 BigQuery와 Vertex AI를 붙이는</strong> 패턴이 현실화됩니다.

---

## 3. Athena·Redshift 경험자가 BigQuery에 주목하는 이유와 FinOps

AWS에서 <code>S3 + Athena + Glue</code>로 데이터를 다뤄 본 입장에서는 <em>"Athena도 서버리스인데 BigQuery가 뭐가 그렇게 다르지?"</em>라는 질문이 자연스럽습니다. 실제로 단순 파일 조회 수준에서는 둘 다 편합니다. 격차가 벌어지는 지점은 <strong>조직 규모가 커지고 분석(DW)·BI·머신러닝·GenAI가 한 파이프라인으로 묶일 때</strong>입니다.

<figure>
  <img src="/images/bigquery-finops-optimization.svg" alt="Dremel 연산 계층과 Colossus 컬럼형 스토리지 분리 구조 및 BigQuery FinOps 4대 가드레일" />
  <figcaption>Figure 2. 컴퓨팅(Dremel)과 스토리지(Colossus)가 완전히 분리된 BigQuery 서버리스 아키텍처와 비용 폭주를 막는 4대 FinOps 가드레일</figcaption>
</figure>

* <strong>Zero-Ops 통합 플랫폼</strong>: BigQuery는 컴퓨팅(<code>Dremel</code>)과 컬럼형 스토리지(<code>Colossus</code>)가 완전히 분리된 서버리스 DW입니다. 클러스터 사이징이나 진공(Vacuum) 튜닝 같은 운영 부담 없이 SQL 분석, <strong>BigQuery ML, Gemini/Vertex AI 연계, 외부 테이블(Federated Query)</strong>을 한곳에서 다룰 수 있습니다.
* <strong>크로스 클라우드 연결과 지능형 캐싱</strong>: AWS의 S3 데이터를 다루면서도 BigQuery의 Cross-Cloud Connections를 활용하면 파일 블록 캐싱으로 반복 Egress 비용과 지연을 줄이고, BigQuery 고유의 머티리얼라이즈드 뷰·AI 기능을 그대로 적용할 수 있습니다.
* <strong>TCO의 숨은 변수, Engineering Toil</strong>: AWS 환경에서도 Redshift·Athena·EMR·SageMaker를 잘 엮을 수 있지만, 그 배관(Plumbing)을 유지보수하는 인력 비용까지 합치면 "인프라 단가"가 아닌 <strong>실질 총소유비용(TCO)</strong>에서 차이가 크게 벌어집니다.

물론 서버리스라고 방심하면 쿼리 한 줄이 예상 못 한 비용을 태우기도 합니다. 운영 환경에서는 아래 4가지 FinOps 가드레일을 기본값으로 박아 두는 편이 안전합니다.

1. <strong><code>SELECT *</code> 지양</strong>: 컬럼형 저장소에서는 실제로 읽은 컬럼 용량이 곧 비용과 속도입니다.
2. <strong>Partitioning과 Clustering 강제</strong>: 날짜/정수 파티션과 자주 필터링하는 키 기준 클러스터링을 걸고, 테이블 옵션으로 파티션 조건 없는 전체 스캔을 막습니다.
3. <strong>Materialized View · BI Engine 활용</strong>: 반복되는 대시보드 집계 쿼리는 미리 계산된 뷰와 인메모리 가속 계층으로 흡수합니다.
4. <strong>On-Demand에서 Reservations(Capacity)로 전환 검토</strong>: 비정기 탐색은 스캔 바이트 기반(On-Demand)이 유리하지만, 대규모·예측 가능한 일일 워크로드는 고정 슬롯 풀(Reservations)이 훨씬 예측 가능하고 경제적입니다.

---

## 4. EKS를 당장 옮기지 않고 통합 거버넌스를 맞추는 법: GKE Attached Clusters

멀티클라우드 대화에서 자주 나오는 두 번째 고민은 컨테이너 운영입니다. <em>"이미 AWS EKS에 서비스가 수십 개 올라가 있는데, 클러스터까지 이중으로 관리해야 하나요?"</em>

여기서 과거 문서를 그대로 인용하면 헷갈리기 쉬운 지점이 하나 있습니다. 예전의 <strong>Anthos</strong>는 GKE Enterprise를 거쳐 <strong>단일 GKE 오퍼링</strong>으로 통합되었고, 타 클라우드 위에 별도 제어 평면을 직접 까는 방식(GKE on AWS/Azure)은 유지보수 모드를 거쳐 2027년 3월 지원 종료 수순으로 정리되고 있습니다.

대신 현재 엔터프라이즈에서 표준적으로 쓰는 해법은 훨씬 가볍습니다. 기존 Amazon EKS 클러스터는 그대로 둔 채 <strong>GKE Attached Clusters</strong>로 Google Cloud의 Fleet 관리 평면에 등록하는 방식입니다.

* <strong>Connect Gateway</strong>: 단일 인터페이스와 IAM 기반으로 여러 클라우드의 클러스터에 일관되게 인증·접속합니다.
* <strong>Config Sync · Policy Controller</strong>: 선언형 GitOps 구성과 보안 정책 가드레일을 GKE와 EKS 전체에 동일하게 배포·강제합니다.
* <strong>Cloud Service Mesh</strong>: 클러스터 경계를 넘는 서비스 간 통신의 관측성과 신뢰성을 일원화합니다.

즉, <em>"EKS를 버리고 GKE로 다 옮기세요"</em>가 아니라 <strong>"기존 투자를 지키면서 운영·보안 기준선만 한 판에서 통제하자"</strong>는 현실적인 타협점입니다.

---

## 5. 마치며: 전면 이관이 아니라 '가장 비싼 병목 하나'부터 연결하기

AWS를 이미 잘 쓰고 있는 조직에서 멀티클라우드가 설득력을 얻으려면 벤더 로고가 아니라 <strong>① 줄어드는 운영 부담(Toil), ② 사전에 계산된 Egress·연산 비용(FinOps), ③ 기존 투자를 건드리지 않는 가역적 도입 경로</strong>라는 세 가지 근거가 맞아떨어져야 합니다.

* <strong>연결 계층:</strong> 빠른 PoC는 <code>HA VPN</code>, 대규모·저지연·정기 연동은 <code>Cross-Cloud Interconnect</code>로 사설 경로를 열고 Egress 비용을 먼저 모델링합니다.
* <strong>데이터·AI 계층:</strong> 빅뱅 이관 대신 <code>BigQuery</code>의 Zero-Ops 분석·AI와 캐싱/Reservations 가드레일로 ROI가 분명한 워크로드 1개부터 비교 검증합니다.
* <strong>컨테이너 거버넌스:</strong> 기존 EKS는 유지한 채 <code>GKE Attached Clusters</code>로 Fleet·Config Sync·Policy Controller 기준선을 맞춥니다.

다음 글에서는 이렇게 클라우드 연결과 보안 경계가 잡힌 뒤 실제로 매일 부딪히는 질문—<strong>"Docker Compose 다음 단계가 정말 무조건 Kubernetes여야 할까?"</strong>를 두고 <code>Cloud Run</code>, <code>GKE</code>, <code>Compute Engine</code>의 선택 기준과 드론·설비 ML 파이프라인 재설계, 그리고 프로덕션 502/504 트러블슈팅 절차를 정리해 보겠습니다.

---

### 참고 문헌 및 1차 출처
* Google Cloud Docs, [Cloud Interconnect overview](https://cloud.google.com/network-connectivity/docs/interconnect/concepts/overview)
* Google Cloud Docs, [BigQuery overview](https://cloud.google.com/bigquery/docs/introduction)
* Google Cloud Docs, [GKE Multi-Cloud / Attached Clusters](https://cloud.google.com/kubernetes-engine/multi-cloud/docs)
* Google Cloud Docs, [Compare AWS and Azure services to Google Cloud](https://cloud.google.com/docs/get-started/aws-azure-gcp-service-comparison)
