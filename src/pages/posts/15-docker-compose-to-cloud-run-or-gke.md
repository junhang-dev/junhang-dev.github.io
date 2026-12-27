---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 15-docker-compose-to-cloud-run-or-gke
alt: /en/posts/15-docker-compose-to-cloud-run-or-gke/
category: Architecture
title: "Docker Compose 다음이 무조건 Kubernetes여야 할까?"
subtitle: "Cloud Run vs GKE vs Compute Engine 선택 기준, 드론·설비 ML 파이프라인 재설계, 그리고 502/504 계층별 트러블슈팅"
date: "2026.12.27"
---

## 도입: 단일 서버를 벗어나는 순간 찾아오는 과설계의 유혹

이전 글([아마존과 구글은 왜 다시 '모놀리스'를 이야기할까?](/posts/04-beyond-msa-modular-monolith/))에서 작은 팀이 성급하게 마이크로서비스로 쪼갤 때 생기는 RPC 세금과 운영 복잡도를 짚은 적이 있습니다. 클라우드 컴퓨팅 런타임을 고를 때도 똑같은 함정이 기다립니다.

Docker Compose 한 대로 잘 돌아가던 파일럿이 프로덕션으로 넘어가려 할 때, 많은 팀이 관성처럼 <em>"이제 Kubernetes 올려야죠"</em>라고 말합니다. 하지만 전담 플랫폼 엔지니어가 없는 팀이 클러스터 업그레이드, 노드 풀 스케일링, CNI 네트워크, Ingress 정책까지 떠안는 순간 <strong>인프라 비용보다 훨씬 큰 운영 부담(Engineering Toil)</strong>이 TCO를 잠식하기 시작합니다.

이 글에서는 <strong>① 컴퓨팅 옵션을 고르기 전 먼저 물어야 할 3가지 질문, ② Cloud Run · GKE Autopilot/Standard · Compute Engine 선택 스펙트럼, ③ 실제로 만든 드론 검사 플랫폼과 설비 ML 시스템을 서버리스·이벤트 기반으로 재설계한 청사진, ④ 프로덕션 <code>502/504</code> 장애를 외부에서 내부로 좁히는 5단계 트러블슈팅</strong>을 정리합니다.

---

## 1. 컴퓨팅 옵션을 고르기 전 먼저 물을 3가지 질문

런타임 비교표를 펼치기 전에 워크로드 성격 세 가지를 먼저 확인하면 선택지가 거의 자동으로 좁혀집니다.

1. <strong>트래픽 패턴과 유휴 시간 비율</strong>: 하루 중 특정 시간대나 사내 업무 시간에만 몰리고 밤·주말에는 거의 비어 있는가, 아니면 24시간 일정한 부하가 흐르며 GPU를 상시 점유해야 하는가?
2. <strong>조직의 Kubernetes 운영 성숙도</strong>: 클러스터 업그레이드·Helm·RBAC·Service Mesh를 상시 돌볼 전담 플랫폼 팀이 이미 있는가, 아니면 소수 개발·AI 팀이 직접 배포부터 장애 대응까지 맡아야 하는가?
3. <strong>OS·커널·네트워크 특수 제약</strong>: 레거시 라이선스나 커널 모듈, DaemonSet, 멀티 컨테이너 사이드카가 반드시 필요한가?

---

## 2. "최소 운영 부담에서 시작해 필요할 때 제어권을 높인다"

Google Cloud에서 컨테이너와 VM을 올리는 핵심 원칙은 의외로 명쾌합니다. <strong>가장 운영 부담이 낮은 서버리스에서 시작하고, 실제 한계에 부딪힐 때만 상위 제어권으로 옮겨 가는 것</strong>입니다. 같은 Docker 이미지를 <code>Artifact Registry</code>에 두면 나중에 서비스가 커져도 코드를 뜯어고치지 않고 이동할 수 있습니다.

<figure>
  <img src="/images/compute-selection-spectrum.svg" alt="운영 부담 최소의 Cloud Run에서 GKE Autopilot/Standard, 제어권 최대의 Compute Engine까지 이어지는 컴퓨팅 선택 스펙트럼과 공통 Artifact Registry" />
  <figcaption>Figure 1. 운영 부담(Toil)과 제어권의 트레이드오프에 따른 컴퓨팅 선택 스펙트럼. 동일 컨테이너 이미지를 Artifact Registry에 보관해 이식성을 유지합니다.</figcaption>
</figure>

| 기준 | Cloud Run / Cloud Run Jobs | GKE (Autopilot / Standard) | Compute Engine (GCE) |
| :--- | :--- | :--- | :--- |
| <strong>적합 워크로드</strong> | Stateless 웹/API, 불규칙·버스트 트래픽, 이벤트 기반 배치 | 대규모 MSA, Helm·Argo CD·Service Mesh, 상시 GPU 추론 | 레거시 OS 의존, 특수 라이선스, Lift-and-Shift |
| <strong>운영 부담(Toil)</strong> | <strong>매우 낮음</strong> (완전관리형 서버리스) | 낮음(Autopilot) ~ 중간(Standard) | 높음 (OS 패치·HA·스케일링 직접 관리) |
| <strong>과금 구조</strong> | 요청 처리 시간 기반 · <strong>Scale-to-zero</strong> 가능 | Autopilot은 Pod 요청 자원 단위 · 클러스터 관리비 | 상시 과금 (CUD/SUD 약정 할인) |
| <strong>확장/이식 팁</strong> | PoC~초기 프로덕션 기본 추천 · <code>Cloud Run functions</code>와 통합 | 기존 EKS/온프레미스 K8s 표준화 팀에 자연스러움 | 1단계 빠른 이전 후 컨테이너화·현대화 |

---

## 3. 실전 재설계: 드론 검사 웹 플랫폼 & 설비 ML 파이프라인

실제 현장 시스템을 Google Cloud로 재설계한다고 가정하면, 컴퓨팅 옵션과 데이터 계층이 어떻게 맞물리는지 선명하게 보입니다.

<figure>
  <img src="/images/drone-plant-ml-serverless-pipeline.svg" alt="Lane A 설비 센서 및 촉매 ML의 배치·실시간 분리 파이프라인과 Lane B 드론 검사 웹의 Cloud Run·Signed URL·HITL 재학습 파이프라인" />
  <figcaption>Figure 2. 일배치와 실시간 API를 분리한 설비 ML 파이프라인(상)과 대용량 미디어를 Signed URL로 우회시킨 드론 검사 웹·HITL 루프(하)</figcaption>
</figure>

### ① 드론·검사 기록 통합 웹 플랫폼 (Docker Compose → Cloud Run)
단일 호스트 Docker Compose 위에 Next.js, Node.js, FastAPI, MySQL, MinIO를 같이 올려 두면 개발 속도는 빠르지만 파일 업로드가 몰릴 때 API 서버 메모리가 먼저 흔들립니다. 클라우드 전환 시 다음 세 가지를 쪼갭니다.
* <strong>프론트/API 분리</strong>: Next.js/Node.js와 FastAPI를 <code>Cloud Run</code> 서비스 2개로 분리해 독립 오토스케일링과 유휴 시간 비용 절감을 확보합니다.
* <strong>대용량 미디어 직통 업로드</strong>: 수백 MB 드론 영상과 사진이 API 서버를 거치지 않도록 <strong>Cloud Storage Signed URL</strong>로 브라우저에서 버킷으로 바로 올립니다.
* <strong>비동기 후처리 & HITL 재학습</strong>: 업로드 완료 이벤트를 <code>Eventarc / Pub/Sub</code>로 받아 <code>Cloud Run Jobs</code>가 썸네일·메타데이터를 추출하고, 현장 검사자가 검수한 라벨(HITL)이 쌓이면 <code>Vertex AI Pipelines</code>가 재학습과 레지스트리 등록을 돌립니다.

### ② 설비 센서·촉매 수명 예측 ML (배치 vs 실시간 분리)
정유·석유화학 공정의 촉매 수명 예측처럼 <strong>하루 1회 의사결정</strong>이 핵심인 모델과, 운전원이 파라미터를 바꿔가며 즉시 확인하는 <strong>시뮬레이션 API</strong>는 같은 서빙 구조에 넣을 필요가 없습니다.
* <strong>배치 예측</strong>: <code>Cloud Scheduler + Cloud Run Jobs</code>(또는 Vertex AI Batch Prediction)로 필요한 시간에만 잠깐 떠서 비용과 장애 영향을 최소화합니다.
* <strong>실시간 시뮬레이션 & 이상 탐지</strong>: 저지연이 필요한 API만 <code>Cloud Run</code>이나 Online Endpoint로 분리하고, <code>Vertex AI Model Monitoring</code>으로 데이터 드리프트(Data Drift)가 감지되면 알림과 재학습을 트리거합니다.
* <strong>현장 안전장치</strong>: 공장 OT/RTDB 데이터는 단방향 전용선/VPN과 VPC-SC 경계로 보호하고, 모델 장애 시에도 기존 경험식·룰 기반 fallback을 유지해 현장 신뢰를 지킵니다.

---

## 4. 프로덕션 502/504 장애 대응: 외부에서 내부로 좁히는 5단계

아키텍처를 아무리 깔끔하게 그려도 운영 중에는 반드시 느려지거나 <code>502 / 504</code> 에러가 뜨는 순간이 옵니다. 이때 감으로 로그 창을 넘기지 말고 <strong>외부에서 내부 계층 순서대로 원인을 격리</strong>하면 평균 복구 시간(MTTR)이 크게 줄어듭니다.

1. <strong>범위와 직전 변경 확인(Scope & Change)</strong>: 전체 사용자인가 특정 리전/그룹인가? 직전 배포나 방화벽·IAM 변경이 있었는가?
2. <strong>DNS · Edge(Cloud Armor)</strong>: 요청이 로드밸런서에 도달했는지, 아니면 Cloud Armor WAF 규칙이 정상 요청을 차단했는지 로그부터 봅니다.
3. <strong>Cloud Load Balancing</strong>: <code>5xx</code> 응답 코드와 Backend Health Check 실패 여부를 구분합니다.
4. <strong>App / Container(Cloud Run · GKE)</strong>: 컨테이너 OOM(메모리 초과), 요청 Timeout, Cold start 지연, 동시성(Concurrency) 상한 포화 여부를 <code>Cloud Logging / Cloud Trace</code>로 확인합니다.
5. <strong>IAM · VPC-SC · DB</strong>: <code>Cloud Audit Logs</code>의 <code>PERMISSION_DENIED</code>(IAM 또는 VPC-SC 경계 위반)와 <code>Cloud SQL</code> 커넥션 풀 고갈·슬로우 쿼리를 점검합니다.

원인이 완전히 밝혀지지 않았더라도 프로덕션 장애에서는 <strong>즉시 완화(Mitigation)</strong>가 먼저입니다. <code>Cloud Run Traffic Split</code> 롤백(또는 GKE <code>rollout undo</code>), 인스턴스 상한 완화, WAF 예외 처리로 서비스를 먼저 되살린 뒤, 비난 없는 사후 회고(Blameless Postmortem)로 알림 임계치와 CI/CD 검증을 보강합니다.

---

## 5. 마치며: 컨테이너를 띄우는 일보다 비우는 일이 더 어렵다

클라우드 전환에서 Kubernetes가 정답인 순간은 분명히 있습니다. 하지만 "나중에 필요할 것 같아서"라는 이유로 첫날부터 클러스터 운영 세금을 낼 필요는 없습니다.

* <strong>시작점:</strong> Stateless 웹·API·배치·초기 AI 서비스는 <code>Cloud Run</code>과 <code>Artifact Registry</code>로 운영 부담을 최소화하고, Helm·Service Mesh·상시 GPU가 실제 병목이 될 때 <code>GKE</code>로 옮겨 갑니다.
* <strong>파이프라인 분리:</strong> 대용량 미디어는 <code>Signed URL</code>로 서버를 우회시키고, ML은 일배치(Jobs)와 저지연 API를 반드시 분리합니다.
* <strong>장애 대응:</strong> <code>502/504</code>는 DNS/Armor → LB → App(OOM/Timeout) → IAM/VPC-SC → DB 순으로 격리하고, 분석보다 롤백으로 먼저 복구합니다.

마지막 4편에서는 데모에서는 완벽해 보였지만 보안·권한·품질·비용 벽 앞에서 멈춰 버리는 <strong>사내 RAG PoC가 왜 프로덕션에 못 가는지</strong>를 <code>Vertex AI Search · RAG Engine · 커스텀 에이전트</code> 3단 선택 기준과 <strong>명확한 PoC 종료 조건(Exit Criteria)</strong>으로 정리하며 시리즈를 마무리하겠습니다.

---

### 참고 문헌 및 1차 출처
* Google Cloud Docs, [Choose compute options](https://cloud.google.com/docs/compute-area/choose-compute-options)
* Google Cloud Docs, [GKE and Cloud Run](https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run)
* Google Cloud Docs, [Cloud Run functions overview](https://cloud.google.com/run/docs/functions/overview)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
