---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 13-iam-is-not-enough-vpc-sc-shared-vpc
alt: /en/posts/13-iam-is-not-enough-vpc-sc-shared-vpc/
category: Architecture
title: "IAM 권한을 다 잠갔는데, 왜 사내 기밀 데이터는 밖으로 새어 나갈까?"
subtitle: "방화벽·IAM·VPC Service Controls 4계층 방어와 Shared VPC로 푸는 엔터프라이즈 클라우드 보안 경계"
date: "2026.12.27"
---

## 도입: 권한을 다 잠갔는데도 보안팀이 고개를 젓는 이유

사내 AI 서비스나 데이터 플랫폼을 클라우드에 올리려 하면, 거의 예외 없이 보안팀 검토 단계에서 한 번씩 브레이크가 걸립니다. 개발팀 입장에서는 억울한 마음이 먼저 듭니다. <em>"불필요한 포트는 방화벽으로 다 막았고, IAM도 최소 권한으로 줄였는데요?"</em>

그럼에도 보안팀은 마지막 질문 하나를 놓지 않습니다. <strong>"만약 정상 권한을 가진 서비스 계정의 자격증명이 유출되거나, 내부 사용자가 실수로 개인 프로젝트로 데이터를 복사하면 어떻게 막을 건가요?"</strong>

AWS나 온프레미스 환경에서 오래 일해 온 엔지니어라도 이 대목에서 잠깐 멈칫하게 됩니다. 특히 Cloud Storage(GCS), BigQuery, Vertex AI처럼 인터넷 기반의 멀티테넌트 API로 호출되는 관리형 서비스는 전통적인 VPC 방화벽 안에 가두는 것만으로 충분하지 않기 때문입니다. 유효한 자격증명만 손에 넣으면 외부 네트워크에서도 정상 API 호출처럼 보이며 데이터를 외부 프로젝트 버킷으로 그대로 복사해 갈 수 있습니다. 이른바 <strong>API 기반 데이터 무단 반출(Data Exfiltration)</strong>입니다.

이 글에서는 엔터프라이즈 클라우드 보안 아키텍처를 설계할 때 <strong>① 그림을 그리기 전에 먼저 확인해야 할 3가지 제약, ② 방화벽·IAM·VPC Service Controls(VPC-SC)·Edge로 이어지는 4계층 방어선, ③ 운영 장애 없이 경계를 올리는 Dry Run 롤아웃 절차, ④ 보안팀과 개발팀이 충돌하지 않는 Global VPC·Shared VPC 구조</strong>를 정리합니다.

---

## 1. 보안 아키텍처를 그리기 전에 먼저 짚어야 할 3가지 제약

보안 다이어그램부터 급하게 그리기 시작하면, 정작 회사의 규제나 운영 현실과 어긋난 과설계 또는 누락이 생기기 쉽습니다. 박스를 하나라도 올리기 전에 최소한 다음 세 가지는 먼저 못 박고 가야 합니다.

1. <strong>데이터 민감도·레지던시·암호화 키 소유권</strong>: 사내 기밀 문서나 공정 데이터가 어떤 등급인지, 서울 리전(<code>asia-northeast3</code>) 보관이 필수인지, 그리고 클라우드 기본 암호화 대신 <strong>고객 관리형 암호화 키(CMEK)</strong>를 요구하는지 먼저 확인합니다.
2. <strong>기존 IdP와 온프레미스 연결 경계</strong>: 대부분의 기업은 이미 Active Directory(AD)나 Microsoft Entra ID 같은 중앙 인증 체계를 갖고 있습니다. 클라우드 계정을 따로 관리할지, <strong>Cloud Identity + SSO(SAML/OIDC)</strong>로 단일화할지, 공장·사내망에서 공용 인터넷을 거치지 않고 전용선으로 들어와야 하는지가 전체 네트워크 토폴로지를 가릅니다.
3. <strong>책임 분리(누가 무엇을 운영할 것인가)</strong>: 보안·네트워크 팀이 방화벽과 IP 대역을 중앙에서 통제해야 하는지, 반대로 각 사업부 AI/데이터 팀이 애플리케이션 배포와 비용(Billing)을 독립적으로 가져가야 하는지에 따라 프로젝트 계층과 VPC 설계가 완전히 달라집니다.

---

## 2. 방화벽·IAM·VPC-SC·Edge: 서로 대체하지 않는 보안 4계층

실무에서 자주 생기는 오해 중 하나는 <em>"VPC-SC를 쓰면 IAM을 대충 줘도 되나?"</em> 혹은 <em>"방화벽이 있는데 굳이 데이터 경계가 필요한가?"</em> 같은 생각입니다. 결론부터 말하면 네 계층은 서로의 빈칸을 메우는 <strong>심층 방어(Defense in Depth)</strong> 구조이지, 어느 하나가 다른 하나를 대신하지 못합니다.

<figure>
  <img src="/images/cloud-defense-four-layers.svg" alt="Cloud Armor/IAP, VPC Firewall, Cloud IAM, VPC Service Controls 4계층 방어와 Cloud Audit Logs 관측 구조" />
  <figcaption>Figure 1. L1 Edge(정상 요청 검증) → L2 Network(경로 제어) → L3 Identity(권한 제어) → L4 Data Perimeter(데이터 이동 경계)로 이어지는 4계층 심층 방어 모델</figcaption>
</figure>

* <strong>L1 · Edge 보안 (Cloud Armor / Cloud IAP)</strong>: 외부 인터넷에 열린 웹·API는 Global External Application Load Balancer 앞단에 <strong>Cloud Armor</strong>를 붙여 L7 WAF(OWASP 규칙), IP/국가 제한, L3/L4 DDoS 및 ML 기반 이상 트래픽(Adaptive Protection)을 걸러냅니다. 반대로 사내 임직원 전용 관리 도구나 AI 포털이라면 VPN 없이도 사용자 신원·디바이스 맥락으로 접근을 검증하는 <strong>Cloud IAP(Identity-Aware Proxy)</strong>가 훨씬 깔끔합니다.
* <strong>L2 · Network 보안 (VPC Firewall Rules)</strong>: IP 대역·프로토콜·포트 단위의 L3/L4 패킷 제어입니다. 내부 VM이나 컨테이너 간 불필요한 통신을 차단하지만, 관리형 API 호출 자체의 목적지 데이터셋까지는 구분하지 못합니다.
* <strong>L3 · Identity 보안 (Cloud IAM)</strong>: <em>"누가(Principal) 어떤 리소스에 무슨 작업(Role)을 할 수 있는가"</em>를 통제합니다. Google Cloud IAM은 <strong>Organization → Folder → Project → Resource</strong> 계층을 따라 권한이 상속됩니다. 운영 환경에서는 <code>Owner/Editor/Viewer</code> 같은 Basic role을 배제하고 Predefined role(부족할 때만 Custom role)을 <strong>개별 계정이 아닌 Google Groups</strong>에 부여하며, 워크로드는 최소 권한의 Service Account로 분리하는 것이 기본입니다.
* <strong>L4 · Data Perimeter (VPC Service Controls)</strong>: IAM이 통과된 요청이라도 <em>"신뢰 경계(Service Perimeter) 밖으로 데이터가 복사되거나 호출되지 못하게"</em> API 레벨에서 막는 마지막 방어벽입니다. GCS, BigQuery, Vertex AI 같은 관리형 서비스를 하나의 경계로 묶으면, 내부 자격증명이 탈취되더라도 경계 밖 개인 프로젝트로 데이터를 빼낼 수 없습니다.

AWS 실무에 익숙한 시선으로 대응 관계를 비교하면 구조적 차이가 한눈에 들어옵니다.

| 영역 | AWS 실무 멘탈 모델 | Google Cloud 대응 구조 | 설계 시 놓치기 쉬운 차이 |
| :--- | :--- | :--- | :--- |
| <strong>권한 계층</strong> | Account 단위 독립 + JSON Policy(SCP로 상위 제어) | <strong>Org → Folder → Project → Resource</strong> 계층 상속 | 상위 폴더에 넓은 권한을 잘못 주면 하위 프로젝트 전체에 그대로 상속됨 |
| <strong>네트워크 범위</strong> | 리전(Regional) 단위 VPC + Transit Gateway | <strong>글로벌(Global) VPC</strong> + 리전별 Subnet + Shared VPC | VPC 하나가 여러 리전 서브넷을 품어 멀티리전 사설 통신이 단순함 |
| <strong>Edge 방어</strong> | AWS WAF + Shield | <strong>Cloud Armor</strong> (WAF · DDoS · Adaptive Protection) | 외부 웹은 Armor, 내부 직원 전용 앱은 <strong>Cloud IAP</strong> 조합을 함께 설계 |
| <strong>API 반출 방어</strong> | VPC Endpoint Policy + IAM Condition + SCP 조합 | <strong>VPC Service Controls (VPC-SC)</strong> | 관리형 멀티테넌트 API 주위에 독립적 <strong>Service Perimeter</strong>를 생성하며 Dry Run 지원 |

정리하면 <strong>방화벽은 경로</strong>, <strong>IAM은 자격</strong>, <strong>VPC-SC는 데이터의 이동 범위</strong>를 잠급니다. 이 세 질문을 분리해서 설명할 수 있어야 보안 검토 회의에서 논점이 흐려지지 않습니다.

---

## 3. 프로덕션 장애 없이 경계를 세우는 법: Dry Run과 Ingress/Egress

VPC-SC가 아무리 강력해도, 실무에서 가장 먼저 부딪히는 사고는 <strong>설정하자마자 정상 파이프라인까지 <code>403</code>으로 멈추는 일</strong>입니다. 외부 CI/CD 러너, SaaS 커넥터, 타 프로젝트의 공유 데이터셋 참조처럼 평소에는 의식하지 못했던 정상 API 호출이 경계 밖이라는 이유만으로 한꺼번에 차단되기 때문입니다.

그래서 Google Cloud가 공식 문서에서 권장하는 도입 절차는 생각보다 보수적이고 현실적입니다.

1. <strong>Enforced가 아닌 Dry Run 모드로 먼저 시작</strong>: VPC-SC의 <strong>Dry Run 모드</strong>를 켜면 경계를 위반하는 호출을 실제로 차단하지는 않고, 통과시킨 채 위반 이력만 <code>Cloud Audit Logs</code>에 기록합니다. 운영 중인 서비스에 0% 영향으로 전체 의존성을 지도로 그릴 수 있는 단계입니다.
2. <strong>Cloud Audit Logs를 BigQuery로 모아 실제 위반 패턴 분류</strong>: 보통 1~2주간 수집한 Dry Run 로그에서 <em>"진짜 막아야 할 외부 반출 시도"</em>와 <em>"업무상 반드시 허용해야 할 정상 연동"</em>을 갈라냅니다.
3. <strong>최소한의 Ingress / Egress 규칙과 Access Level 정의</strong>: 경계 밖에서 안으로 들어오는 예외는 <strong>Ingress 규칙</strong>(특정 신원, IP/디바이스 기반 Access Level, 허용 API 메서드), 안에서 밖으로 나가는 예외는 <strong>Egress 규칙</strong>으로 최소 범위만 엽니다. 참고로 또 다른 보호 경계와 통신해야 한다면 보내는 쪽의 Egress와 받는 쪽의 Ingress가 양쪽 모두 열려 있어야 합니다.
4. <strong>위반 건수가 0에 수렴하면 Enforced로 전환</strong>: Dry Run에서 예상치 못한 정상 호출이 사라졌음을 보안팀과 함께 로그로 확인한 뒤 강제 차단 모드로 올립니다. 이후에도 신규 파이프라인을 붙일 때는 Dry Run 구성을 병행해 회귀 사고를 막습니다.

흥미로운 점은 이 과정이 사내 보안팀과의 대화를 완전히 바꿔 놓는다는 것입니다. <em>"저희 보안 잘 챙겼습니다"</em>라는 추상적인 설득 대신, <strong>Dry Run 감사 로그라는 객관적 증거</strong>를 같은 테이블에 올려두고 예외 규칙 하나하나를 합의로 승인할 수 있기 때문입니다.

---

## 4. 보안팀과 개발팀이 싸우지 않는 구조: Global VPC와 Shared VPC

네트워크·보안 경계가 잡혀도 조직이 커지면 곧장 운영 갈등이 따라옵니다. AI 팀과 데이터 팀마다 프로젝트가 따로 생기는데, 각자 VPC와 방화벽을 제멋대로 만들면 보안팀은 전체 통신 경로를 추적할 수 없고, 반대로 모든 설정을 보안팀 티켓으로만 처리하면 개발팀의 실험 속도가 죽습니다.

Google Cloud에서 이 균형을 잡는 엔터프라이즈 표준 패턴이 <strong>Global VPC와 Shared VPC</strong>입니다.

<figure>
  <img src="/images/shared-vpc-landing-zone.svg" alt="기업 IdP SSO 연동, 중앙 Host Project의 Global VPC와 리전별 서브넷, 그리고 VPC-SC로 감싼 AI/데이터 Service Projects 구조" />
  <figcaption>Figure 2. Host Project에서 Global VPC·리전 서브넷·방화벽·Interconnect를 중앙 통제하고, 각 사업부는 독립 빌링과 쿼터를 가진 Service Project에서 배포하는 Shared VPC 랜딩존</figcaption>
</figure>

* <strong>Host Project (네트워크·보안팀)</strong>: 중앙 팀이 하나의 Host Project 안에서 <strong>Global VPC</strong>와 리전별 서브넷(예: 서울 <code>asia-northeast3</code>, 미국 <code>us-central1</code>), 방화벽, 라우팅, Cloud Interconnect / HA VPN 연결을 일관되게 관리합니다.
* <strong>Service Projects (AI/RAG · 데이터 플랫폼 팀)</strong>: 각 팀의 프로젝트는 Host Project에 연결(attach)되어 지정된 서브넷만 사용(<code>compute.networkUser</code> 권한)합니다. 개발팀은 네트워크 구조 자체를 건드리지 못하므로 보안 사고 반경이 줄어들지만, 자신의 서비스 프로젝트 안에서는 Cloud Run·Vertex AI·BigQuery 배포와 <strong>독립적인 비용(Billing)·쿼터·IAM 운영</strong>을 빠르게 진행할 수 있습니다.
* <strong>VPC-SC와의 결합</strong>: 이렇게 분리된 Service Project 중 기밀 데이터를 다루는 AI/RAG 및 데이터 프로젝트들을 하나의 <strong>VPC-SC Service Perimeter</strong>로 감싸면, 권한 분리·비용 가시성·데이터 반출 차단이 한 장의 아키텍처 위에서 깔끔하게 맞물립니다.

개인적으로 사내 AI/ML 시스템과 해외 소프트웨어 벤더를 연동하며 SSO, 방화벽, REST API 규격을 IT 보안팀과 조율해 볼 때도 가장 효과적이었던 방식은 똑같았습니다. 보안팀의 우려를 "속도를 늦추는 장애물"로 대하는 대신, <strong>① 엔터프라이즈 데이터 미학습 정책 확인, ② 문서 ACL 기반 검색 권한 필터링(예: 구매팀 문서와 임원 문서 분리), ③ CMEK와 VPC-SC Dry Run 감사 로그, ④ 변경 영향이 없는 점진적 파일럿</strong>처럼 검증 가능한 체크리스트로 먼저 내밀 때 비로소 보안팀이 가장 든든한 공동 설계자가 됩니다.

---

## 5. 마치며: 보안은 마지막 관문이 아니라 설계의 첫 번째 선

엔터프라이즈 클라우드에서 데이터와 AI 서비스를 프로덕션에 올리는 일은 결국 "얼마나 빨리 띄우는가"보다 <strong>"유출 경로를 구조적으로 닫은 채 얼마나 안전하게 반복 배포할 수 있는가"</strong>로 귀결됩니다. 보안 검토를 앞두고 있다면 아래 세 가지 질문부터 화이트보드 왼쪽에 적어 두고 시작해 볼 만합니다.

* <strong>"방화벽(L3/L4)과 IAM(누가)만으로 관리형 API 데이터 반출까지 막을 수 있다고 가정하고 있지는 않은가?"</strong> → <code>VPC Service Controls</code>로 경계를 세우고, 반드시 <strong>Dry Run 로그</strong>를 근거로 <code>Enforced</code>에 올립니다.
* <strong>"운영 환경의 IAM 권한이 Basic role이나 개인 계정에 흩어져 있지 않은가?"</strong> → <code>Org → Folder → Project</code> 상속 구조를 전제로 Google Groups와 최소 권한 Service Account를 원칙으로 둡니다.
* <strong>"보안팀의 통제와 개발팀의 속도를 한 프로젝트 안에서 억지로 풀고 있지는 않은가?"</strong> → <code>Shared VPC</code>로 Host(네트워크·보안)와 Service(빌링·앱·AI)의 책임을 분리하고, <code>Cloud Audit Logs</code>로 같은 진실의 원천을 공유합니다.

다음 글에서는 이렇게 안전한 경계를 세워 둔 엔터프라이즈 환경에서, <strong>이미 AWS를 주력으로 쓰고 있는 대기업이 왜 전면 이관 대신 BigQuery와 GCP를 사설 전용선(Cross-Cloud Interconnect)으로 붙여 쓰기 시작하는지</strong> 멀티클라우드 아키텍처와 비용(FinOps) 관점으로 이어가 보겠습니다.

---

### 참고 문헌 및 1차 출처
* Google Cloud Docs, [VPC Service Controls overview](https://cloud.google.com/vpc-service-controls/docs/overview)
* Google Cloud Docs, [Shared VPC overview](https://cloud.google.com/vpc/docs/shared-vpc)
* Google Cloud Docs, [IAM overview](https://cloud.google.com/iam/docs/overview)
* Google Cloud Docs, [Cloud Armor overview](https://cloud.google.com/armor/docs/cloud-armor-overview)
* Google Cloud Architecture Center, [Reference architectures for Cloud Identity](https://cloud.google.com/architecture/identity/reference-architectures)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
