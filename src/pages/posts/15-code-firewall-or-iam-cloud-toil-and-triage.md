---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 15-code-firewall-or-iam-cloud-toil-and-triage
alt: /en/posts/15-code-firewall-or-iam-cloud-toil-and-triage/
category: Architecture
title: "에러가 났을 때, 내 코드 탓인지 방화벽 탓인지 IAM 탓인지 모르는 이유"
subtitle: "Google SRE의 Toil 개념과 AWS Builders' Library로 풀어본 서버리스 컴퓨팅 선택 기준, 배치·실시간 분리, 그리고 60초 장애 격리"
date: "2026.12.27"
---

## 도입: 반나절을 날린 그 에러, 코드는 멀쩡했다

사내 클라우드 환경에서 모델 API를 하나 배포하고 테스트 버튼을 눌렀을 때, 빨간 에러 줄이 뜨면 제일 먼저 자기 코드를 의심하게 됩니다. 그런데 중앙 IT 팀이 IAM과 네트워크를 쥐고 있는 대기업 환경에서는 의외로 전혀 다른 곳에 범인이 숨어 있을 때가 많습니다.

* <strong>내 파이썬 코드 버그인지</strong>
* <strong>사내 VM에서 클라우드 Private API Gateway로 가는 아웃바운드·인바운드 방화벽(TCP 443)이 아직 안 열린 건지</strong>
* <strong>단순히 임시 자격증명(<code>AssumeRole</code>)에 해당 버킷 읽기 권한이 빠진 건지</strong>

실제로 사내에서 클라우드 ML 서비스를 연동해 보면서, 이 세 가지가 한데 엉켜 <strong>"내가 뭘 잘못 건드린 건지도 모른 채"</strong> 반나절을 태워 본 기억이 선명합니다. 결국 컨테이너 하나 띄우는 건 반나절이면 충분하지만, 진짜 비용과 피로는 <strong>배포 다음 날부터 시작되는 운영 부담과 장애 원인 찾기</strong>에서 터집니다.

---

## 1. 컨테이너를 띄우는 건 반나절, 진짜 비용은 'Toil'이다

구글 SRE 북의 <a href="https://sre.google/sre-book/eliminating-toil/">Eliminating Toil</a> 챕터는 <strong>Toil(반복 운영 노동)</strong>을 아주 정확하게 정의합니다. <em>"수동적이고 반복적이며 자동화 가능하고, 서비스가 커질수록 비례해서 늘어나는, 장기적 가치를 남기지 않는 운영 작업."</em>

Docker Compose 한 대로 잘 돌아가던 파일럿이 프로덕션에 가려고 할 때, 많은 팀이 습관처럼 <em>"이제 Kubernetes 올려야죠"</em>라고 말합니다. 하지만 전담 플랫폼 엔지니어가 없는 소수 AI·데이터 팀이 클러스터 업그레이드, 노드 풀 관리, CNI 네트워킹까지 떠안으면 인프라 단가보다 훨씬 큰 Toil이 팀의 개발 시간을 잡아먹기 시작합니다.

<figure>
  <img src="/images/compute-toil-control-quadrant.svg" alt="운영 부담 Toil과 인프라 제어권을 축으로 Cloud Run/Fargate, GKE Autopilot, GKE Standard/EKS, Compute Engine/EC2를 배치한 2x2 사분면 매트릭스" />
  <figcaption>Figure 1. 인프라 제어권과 운영 부담(Toil)의 2×2 매트릭스. 공통 컨테이너 이미지를 Artifact Registry / ECR에 두면 실제 병목이 생길 때만 오른쪽으로 이동할 수 있습니다.</figcaption>
</figure>

그래서 클라우드 런타임 선택의 기준은 생각보다 단순합니다.
* <strong>시작점 (왼쪽 아래)</strong>: 트래픽이 업무 시간에만 몰리거나 비정기적인 웹·API·이벤트 배치는 <strong>AWS ECS Fargate / Lambda</strong>나 <strong>Google Cloud <a href="https://cloud.google.com/docs/compute-area/choose-compute-options">Cloud Run / Run Jobs</a></strong>처럼 서버를 안 만지는 관리형 컨테이너로 시작합니다. 안 쓸 때 비용이 0에 가깝게 줄어듭니다(Scale-to-zero).
* <strong>중간 단계</strong>: Kubernetes API와 생태계는 써야 하지만 노드 관리는 넘기고 싶다면 <a href="https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run">GKE Autopilot</a>으로 Pod 단위 운영까지 내립니다.
* <strong>제어권 최대 (오른쪽 위/아래)</strong>: Helm·Service Mesh·상시 GPU 풀과 전담 플랫폼 팀이 이미 있다면 <code>GKE Standard / EKS</code>, 레거시 OS나 라이선스 종속이 있다면 <code>Compute Engine / EC2</code>가 맞습니다.

핵심은 <strong>"나중에 필요할 것 같아서"</strong> 첫날부터 오른쪽 위 세금을 내지 않는 것입니다.

---

## 2. 같은 ML 모델도 '배치'와 '실시간'을 갈라야 장애 반경이 줄어든다

사내 MLOps 파이프라인을 실제로 다듬어 보면서 배운 가장 실용적인 원칙 중 하나는, <strong>같은 예측 모델이라도 '정기 배치'와 '실시간 API'는 반드시 다른 길로 분리해야 한다</strong>는 점입니다.

* <strong>정기 배치 경로</strong>: 정해진 주기마다 알람(EventBridge / Cloud Scheduler)이 울리면 <code>Batch Worker (Lambda / Cloud Run Jobs)</code>가 센서 데이터를 모아 추론하고 DB에 쌓아 둡니다. 하루 한 번이면 충분한 예측까지 비싼 상시 서버에 올려 둘 필요가 없습니다.
* <strong>실시간 요청 경로</strong>: 현업 화면에서 특정 시점 값을 넣고 즉시 시뮬레이션을 누를 때만 <code>Private API Gateway → Realtime Worker → 온라인 엔드포인트</code>를 타게 합니다.
* <strong>무거운 파일 우회</strong>: 수백 MB짜리 영상·이미지 업로드가 몰리면 API 서버 메모리가 먼저 터집니다. 브라우저가 API 서버를 거치지 않고 <strong>Signed URL(Pre-signed URL)</strong>로 오브젝트 스토리지(S3/GCS)에 직통 업로드하게 빼두면 장애가 절반 이상 줄어듭니다.

여기에 꼭 같이 챙겨야 할 설계가 타임아웃과 재시도입니다. <a href="https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/">AWS Builders' Library (Timeouts, retries, and backoff with jitter)</a>가 강조하듯, 타임아웃 상한 없이 클라이언트가 무조건 재시도를 때리면 잠깐 느려진 모델 서버 하나가 전체 API 큐를 마비시키는 '재시도 폭주(Retry Storm)'로 번집니다. 배치와 실시간을 물리적으로 분리해 두면, 한쪽이 느려져도 반대쪽 업무까지 같이 죽지 않습니다.

---

## 3. 403 · 502 · 504가 터졌을 때 60초 안에 범인을 가르는 순서

그럼에도 운영을 하다 보면 반드시 장애가 옵니다. 이때 감으로 로그 창을 넘기지 않고 <strong>HTTP 응답 코드로 두 갈래를 먼저 가른 뒤 바깥쪽에서 안쪽으로 좁히면</strong>, "내 코드 탓인가 방화벽 탓인가 IAM 탓인가"로 반나절을 날리지 않을 수 있습니다.

<figure>
  <img src="/images/cloud-error-triage-tree.svg" alt="운영 장애 발생 시 403/AccessDenied 갈래와 502/504/Timeout 갈래로 나뉘어 외부에서 내부로 원인을 격리하고 즉시 완화 후 Postmortem으로 이어지는 의사결정 트리" />
  <figcaption>Figure 2. 장애 발생 시 외부→내부 순서로 원인을 가르는 트리아지 의사결정 트리. 분석보다 먼저 롤백으로 서비스를 되살리는 것이 원칙입니다.</figcaption>
</figure>

1. <strong>먼저 범위와 직전 변경 확인</strong>: 전체 사용자인가 특정 구간인가? 방금 배포나 방화벽·IAM 변경이 있었는가?
2. <strong>Branch A · <code>403 / AccessDenied</code></strong>: 일단 네트워크 문은 뚫렸는데 거절당한 상태입니다. Edge WAF(Cloud Armor 등) 차단 로그 → <code>IAM / AssumeRole</code> 임시 토큰 만료·권한 → <code>VPC-SC</code> Audit Log 순으로 확인합니다.
3. <strong>Branch B · <code>502 / 504 / Timeout</code></strong>: 요청이 제때 닿지 못했거나 백엔드가 버티지 못한 상태입니다. <code>Private Endpoint</code> 및 양방향 방화벽(443/TCP) → 로드밸런서 Health Check → 컨테이너 OOM·Timeout·Cold Start → DB 커넥션 풀 고갈·슬로우 쿼리 순으로 내려갑니다.
4. <strong>즉시 완화 우선, 회고는 나중</strong>: 근본 원인을 100% 파악하지 못했어도 <code>Cloud Run Traffic Split</code> 롤백이나 이전 리비전 복구로 서비스부터 살린 뒤, 비난 없는 사후 회고(Blameless Postmortem)로 알림과 체크리스트를 보강합니다.

---

## 4. 마치며: 좋은 런타임은 '빨리 뜨는 구조'보다 '빨리 보이는 구조'

클라우드 아키텍처를 공부하다 보면 자꾸 화려한 서비스 이름에 시선이 갑니다. 하지만 막상 현업에서 매일 마주하는 일은 거창한 설계가 아니라 <strong>"누가 이걸 계속 돌릴 것인가(Toil)"</strong>와 <strong>"새벽에 깨졌을 때 5분 안에 범인을 찾을 수 있는가"</strong>입니다.

가볍게 시작하되 이미지 이식성을 남겨 두고, 배치와 실시간을 분리하고, <code>403</code>과 <code>502/504</code>를 외부에서 내부로 가르는 순서 하나만 손에 익혀 둬도 — 다음번 에러 화면 앞에서는 훨씬 차분해질 수 있습니다.

---

### 참고 문헌 및 1차 출처
* Google SRE Book, [Eliminating Toil](https://sre.google/sre-book/eliminating-toil/)
* AWS Builders' Library, [Timeouts, retries, and backoff with jitter](https://aws.amazon.com/builders-library/timeouts-retries-and-backoff-with-jitter/)
* Google Cloud Docs, [Choose compute options](https://cloud.google.com/docs/compute-area/choose-compute-options)
* Google Cloud Docs, [GKE and Cloud Run](https://cloud.google.com/kubernetes-engine/docs/concepts/gke-and-cloud-run)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
