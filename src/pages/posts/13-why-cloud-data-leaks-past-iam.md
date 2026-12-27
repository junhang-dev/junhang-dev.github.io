---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 13-why-cloud-data-leaks-past-iam
alt: /en/posts/13-why-cloud-data-leaks-past-iam/
category: Architecture
title: "IAM 권한을 다 잠갔는데, 왜 클라우드 데이터는 밖으로 새어 나갈까?"
subtitle: "2019년 Capital One 유출 사건에서 시작해 Netflix·AWS·Google BeyondCorp·Spotify가 다시 그린 '데이터 경계(Data Perimeter)' 이야기"
date: "2026.12.27"
---

## 도입: 방화벽도 막고 IAM도 줄였는데, 왜 보안팀은 안 된다고 할까?

사내 데이터나 문서를 클라우드 AI 서비스에 붙여 보려던 엔지니어라면 한 번쯤 비슷한 순간을 겪어 봤을 겁니다. 며칠 밤을 새워 프로토타입을 만들고 IT 보안팀 리뷰에 들어갔는데, 첫 반응이 싸늘한 겁니다.

개발자 입장에서는 솔직히 조금 억울합니다. <em>"불필요한 포트는 방화벽으로 다 닫았고, IAM 권한도 필요한 만큼만 줄여 놨는데요?"</em>

그런데 2019년 7월 미국에서 터진 <strong>Capital One 고객 정보 유출 사건(1억 명 이상, S3 데이터 약 30GB)</strong>을 다시 들여다보면, 보안팀이 왜 그렇게 쉽게 고개를 끄덕이지 못하는지 단번에 납득이 됩니다. 그 사건에서 공격자는 방화벽 포트를 뚫은 것도, 암호화를 깬 것도, IAM 정책 엔진을 해킹한 것도 아니었습니다.

흐름은 놀라울 정도로 단순했습니다. EC2 인스턴스 위에서 돌아가던 웹 방화벽(WAF)의 SSRF(Server-Side Request Forgery) 취약점 하나를 찔러, 서버 내부에서만 접근할 수 있는 AWS 메타데이터 주소(<code>169.254.169.254</code>, 당시 IMDSv1)로 대리 요청을 보냈습니다. 그 주소는 별다른 확인 절차 없이 <strong>완전히 합법적인 임시 IAM 자격증명</strong>을 돌려줬습니다. 공격자는 그 열쇠를 들고 정상 API 요청을 날려 S3 버킷 데이터를 통째로 외부로 복사해 갔습니다.

방화벽은 제 일을 했고, IAM도 규칙대로 허락했습니다. 그런데도 데이터는 정문으로 걸어 나갔습니다.

저 역시 전문 클라우드 보안 엔지니어는 아니고, 국내 기업 현장에서 데이터와 AI 서비스를 만들며 AWS와 사내망, 외부 벤더 사이에서 SSO나 방화벽 협의를 거쳐 본 쪽에 가깝습니다. 그래서 Capital One 사례를 공부하다 보니 자연스럽게 질문 하나가 머리에 남았습니다.

<strong>"합법적인 열쇠가 통째로 복사됐을 때, 클라우드는 도대체 어디에 두 번째 울타리를 쳐야 할까? 그리고 국내 기업 현장에서 보안팀과 개발팀이 평행선을 달리지 않으려면 어떤 구조가 필요할까?"</strong>

---

## 1. '성곽(방화벽)'이 무너지고 '열쇠(IAM)'마저 흔들린 두 장면

클라우드 보안의 역사는 크게 두 번의 인식 전환으로 요약됩니다.

첫 번째는 <strong>사내망 자체를 믿지 않기로 한 순간</strong>입니다. 구글은 2010년 대규모 지능형 공격(Operation Aurora)을 겪은 뒤, 2014년 USENIX <em>;login:</em> 논문 <a href="https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/">BeyondCorp: A New Approach to Enterprise Security</a>를 통해 전통적인 '성곽과 해자(Castle-and-Moat)' 모델을 버렸습니다. VPN을 타고 회사 네트워크 안에 들어왔다는 이유만으로 내부 시스템을 믿는 대신, 매 요청마다 <strong>"누구인가(사용자 신원)"</strong>와 <strong>"어떤 기기에서 왔는가(디바이스 보안 상태)"</strong>를 확인하는 방식입니다.

두 번째 전환점이 바로 앞서 본 <strong>Capital One(2019)</strong>입니다. 방화벽 대신 신원(IAM) 중심으로 옮겨 갔더니, 이번에는 클라우드 특유의 구조적 사각지대가 드러났습니다.

AWS S3나 Google Cloud의 Cloud Storage(GCS)·BigQuery·Vertex AI 같은 관리형 서비스는 VPC 안의 사설 IP가 아니라, <strong>인터넷에서 누구나 두드릴 수 있는 멀티테넌트 API 엔드포인트</strong>로 열려 있습니다. 그러니 전통적인 L3/L4 방화벽은 <em>"지금 이 정상 API 호출이 우리 회사 버킷에 쓰는 건지, 공격자의 개인 버킷(Bring Your Own Bucket, BYOB)으로 빼내는 건지"</em>를 구분하지 못합니다. 일단 유효한 열쇠 하나만 손에 넣으면 네트워크 바깥에서도 데이터를 합법처럼 복사해 갈 수 있는 셈입니다.

<figure>
  <img src="/images/cloud-data-perimeter-evolution.svg" alt="Capital One 2019년 SSRF·IMDSv1 기반 정상 IAM 악용 유출 경로와 Netflix·AWS·GCP가 구축한 열쇠 축소 및 데이터 경계 방어선 비교" />
  <figcaption>Figure 1. 상: 방화벽과 IAM을 우회하지 않고 정상 열쇠로 데이터가 빠져나간 2019년 Capital One 패턴 / 하: 열쇠 자체를 줄이고(Netflix Repokid · IMDSv2) 관리형 API 바깥에 데이터 경계(AWS Data Perimeter · GCP VPC-SC)를 세운 업계의 해법</figcaption>
</figure>

물론 2019년 사건을 옛날 이야기로만 넘길 수는 없습니다. 2024년 전 세계 기업 데이터 웨어하우스 환경을 노린 <a href="https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion">UNC5537(Snowflake 고객사 표적) 캠페인</a>에서도 소프트웨어 취약점 하나 없이, 유출된 정상 자격증명과 미흡한 MFA·네트워크/데이터 경계의 빈틈만으로 대규모 데이터 반출이 반복됐습니다. 여기에 2025~2026년 들어 기업들이 <strong>RAG와 AI 에이전트(MCP·툴 호출)</strong>를 사내 데이터에 직접 연결하기 시작하면서(<a href="https://owasp.org/www-project-top-10-for-large-language-model-applications/">OWASP Top 10 for LLM Applications</a>), 과도한 서비스 계정 권한이나 빠진 문서 ACL 하나가 프롬프트 인젝션 한 번으로 기밀 반출 통로가 되는 위험까지 겹쳤습니다. '정상 열쇠가 뚫렸을 때 어디서 멈춰 세울 것인가'라는 질문은 오히려 2019년보다 지금이 더 절박합니다.

---

## 2. 같은 구멍을 막는 세 가지 해법: Netflix · AWS · Google Cloud

재미있는 점은 이 하나의 구멍을 두고 글로벌 테크 기업들과 클라우드 벤더들이 꽤 다른 성격의 해법을 발전시켜 왔다는 것입니다. 특정 제품 하나를 정답으로 외우는 것보다, 각 접근이 <strong>무엇을 막아 주고 어디서 운영 부담이 생기는지</strong> 나란히 놓고 보면 그림이 훨씬 선명해집니다.

### ① 열쇠 자체를 자동으로 깎아내기 — Netflix (`Aardvark` · `Repokid`)
사람이 손으로 최소 권한(Least Privilege)을 유지하는 일은 조직이 조금만 커져도 거의 불가능합니다. 일단 에러가 나니 임시로 넓은 권한을 붙여 두고, 배포가 끝나면 아무도 회수하지 않기 때문입니다.

Netflix 보안 팀은 <a href="https://github.com/Netflix/repokid">Repokid (GitHub 오픈소스)</a>와 Aardvark라는 도구를 만들어 이 문제를 자동화했습니다. 90일 동안 한 번도 쓰이지 않은 IAM 권한을 실제 API 호출 로그로 찾아내 주기적으로 깎아내고, 동시에 CloudTrail 로그에서 비정상 호출을 감시합니다. 공격자가 열쇠를 훔치더라도 <strong>피해 반경(Blast Radius)</strong>을 확 줄여 주는 영리한 방법입니다.

다만 한계도 분명합니다. 만약 어떤 서비스 계정이 <em>업무상 진짜로</em> 민감한 버킷 읽기 권한이 필요하고, 바로 그 열쇠가 유출됐다면? 권한을 아무리 깔끔하게 줄여 놔도 "정상 권한 내 반출"은 여전히 막기 어렵습니다.

### ② 정책 조건키로 '데이터 경계' 짜기 — AWS (`IMDSv2` · Data Perimeter)
Capital One 사건 직후 AWS는 메타데이터 서비스에 세션 토큰 방식을 강제하는 <strong>IMDSv2</strong>를 내놔 SSRF 직격 경로를 먼저 닫았습니다. 그리고 여기서 한 걸음 더 나아가 <a href="https://docs.aws.amazon.com/whitepapers/latest/building-a-data-perimeter-on-aws/introduction.html">Building a Data Perimeter on AWS</a> 공식 백서로 <strong>데이터 경계(Data Perimeter)</strong> 프레임워크를 정립했습니다.

핵심 문장은 아주 직관적입니다. <em>"신뢰할 수 있는 신원(Trusted Identities)만, 예상된 네트워크(Expected Networks)에서, 신뢰할 수 있는 리소스(Trusted Resources)에 접근하게 한다."</em> 이를 구현하기 위해 AWS는 조직 단위 정책(<code>SCP</code>, <code>RCP</code>), VPC Endpoint 정책, S3 버킷 리소스 정책에 <code>aws:PrincipalOrgID</code>, <code>aws:SourceVpc</code> 같은 조건키를 촘촘히 결합합니다. 기존 멀티 어카운트 환경에 매우 유연하게 맞물리지만, 계정이 수십 개로 늘어나고 서비스마다 정책 형식이 달라지면 <strong>일관된 가드레일을 빠짐없이 유지·감사하는 거버넌스 부담</strong>이 커집니다.

### ③ 관리형 API 바깥에 독립 울타리 긋기 — Google Cloud (`VPC Service Controls`)
Google Cloud는 이 지점에서 조금 다른 설계 철학을 택했습니다. 개별 리소스나 IAM 정책마다 조건키를 일일이 끼워 넣는 대신, <code>Cloud Storage</code>, <code>BigQuery</code>, <code>Vertex AI</code> 같은 관리형 API 묶음 바깥에 IAM과는 <strong>별도의 서비스 경계(Service Perimeter)</strong>를 하나 더 그리는 <a href="https://cloud.google.com/vpc-service-controls/docs/overview">VPC Service Controls(VPC-SC)</a>를 제공합니다.

쉽게 비유하면 IAM이 <em>"출입증 검사"</em>라면, VPC-SC는 <em>"사내 문서를 건물 밖으로 들고 나가지 못하게 막는 보안 검색대"</em>에 가깝습니다. 출입증이 정상이어도, 허용되지 않은 외부 프로젝트로 데이터를 복사하는 호출은 경계선에서 막힙니다.

실무 관점에서 눈에 띄는 기능은 <strong>Dry Run 모드</strong>입니다. 보안 경계를 운영 환경에 곧장 <code>Enforced(강제 차단)</code>로 켜면, 외부 CI/CD나 사내 연동 파이프라인이 하루아침에 <code>403</code> 에러로 멈춰 버리기 쉽습니다. Dry Run을 먼저 켜 두면 실제 트래픽은 <strong>한 건도 막지 않으면서</strong> 경계 위반 이력만 감사 로그(<code>Cloud Audit Logs</code>)에 차곡차곡 쌓입니다. 1~2주간 그 로그를 분석해 진짜 필요한 <code>Ingress/Egress</code> 예외 규칙만 최소한으로 연 뒤 차단을 켜면 운영 사고 없이 경계를 세울 수 있습니다.

| 구분 | Netflix (`Repokid`) | AWS Data Perimeter | Google Cloud (`VPC-SC`) |
| :--- | :--- | :--- | :--- |
| <strong>방어 초점</strong> | 안 쓰는 IAM 권한 자동 회수 | 신원 · 네트워크 · 리소스 3축 조건키 | 관리형 API 데이터 이동 경계 |
| <strong>핵심 장치</strong> | `Aardvark` · `Repokid` · 로그 감시 | `SCP` · `RCP` · VPC Endpoint · 리소스 정책 | `Service Perimeter` · `Ingress/Egress` 규칙 |
| <strong>강점</strong> | 빠른 개발 속도와 최소 권한 자동 유지 | 멀티 어카운트 환경에 매우 유연한 적용 | IAM과 분리된 일괄 경계 + <strong>Dry Run 사전 검증</strong> |
| <strong>현실적 트레이드오프</strong> | 업무상 필수인 권한의 유출은 단독 방어 불가 | 계정·서비스가 늘수록 정책 파편화 관리 필요 | 초기 예외 규칙 설계를 놓치면 정상 연동 차단 위험 |

---

## 3. 국내 기업 현장의 진짜 벽: "통제"와 "속도" 사이에서

기술적으로 경계를 긋는 원리를 알고 나도, 실제 국내 기업 회의실에서는 전혀 다른 벽이 하나 더 나타납니다. <strong>보안팀의 통제 요구와 현업·AI팀의 실험 속도가 정면으로 부딪히는 문제</strong>입니다.

이건 해외 빅테크도 똑같이 겪었던 숙제였습니다. <a href="https://engineering.atspotify.com/2015/10/designing-the-spotify-perimeter/">Spotify 엔지니어링 블로그(Designing the Spotify perimeter)</a>를 보면, 서비스가 수백 개로 불어난 뒤에도 개발자 자율성을 해치지 않으면서 인터넷 노출을 막기 위해 중앙 엣지 프록시와 자동화된 경계를 세운 과정이 나옵니다. 결국 조직이 커지면 보안은 암호학 문제가 아니라 <strong>"누가 어디까지 책임지고 건드릴 수 있는가"를 나누는 조직 설계 문제</strong>가 됩니다.

국내 기업 환경에서는 이 긴장이 한층 더 팽팽합니다. 망분리 원칙과 감사 책임이 엄격한 만큼, 모든 방화벽과 서브넷 변경을 보안팀 티켓으로만 돌리면 AI·데이터 파일럿이 몇 주씩 밀립니다. 반대로 사업부마다 급하다고 VPC와 스토리지를 제멋대로 만들어 쓰면, 보안팀은 하루아침에 통신 경로와 데이터 소재지를 잃어버립니다.

클라우드 환경에서 이 충돌을 줄이는 대표적인 구조는 <strong>네트워크·보안의 책임과 애플리케이션·비용의 책임을 프로젝트/계정 단위로 쪼개는 것</strong>입니다. AWS라면 멀티 어카운트와 Transit Gateway 조합으로, Google Cloud라면 <strong>Global VPC와 <a href="https://cloud.google.com/vpc/docs/shared-vpc">Shared VPC</a></strong>로 <code>Host Project</code>와 <code>Service Projects</code>를 나눕니다.

<figure>
  <img src="/images/enterprise-security-ownership-split.svg" alt="기업 IdP SSO와 온프레미스 망을 중앙 보안·네트워크팀의 허브에 연결하고, AI/RAG 및 데이터 팀은 Data Perimeter 안에서 독립 배포·빌링으로 운영하는 책임 분리 구조" />
  <figcaption>Figure 2. 중앙 보안·네트워크팀(AWS Transit Gateway / GCP Shared VPC Host)이 연결·방화벽·감사를 통제하고, 현업 AI·데이터팀은 독립 배포·비용 구조를 갖는 책임 분리 패턴</figcaption>
</figure>

* <strong>중앙 보안·네트워크팀 (Host)</strong>: 사내 AD/Entra ID 기반 SSO, 온프레미스 전용선, 방화벽, 라우팅, 감사 로그를 한 곳에서 일관되게 관리합니다. (특히 Google Cloud는 VPC 자체가 글로벌 리소스이고 서브넷만 리전 단위라, 여러 리전에 걸친 사설망 구성이 비교적 단순합니다.)
* <strong>AI/RAG · 데이터 팀 (Service)</strong>: 위임받은 서브넷 위에 서비스를 올리되, 네트워크 뼈대 자체는 수정할 수 없습니다. 대신 각 팀 프로젝트 안에서 배포, 쿼터, 비용(Billing)은 독립적으로 빠르게 굴립니다.

저도 사내에서 AI 서비스와 해외 소프트웨어 벤더를 붙일 때, SSO·방화벽·REST API 연동을 IT 보안팀과 조율하면서 뒤늦게 깨달은 게 하나 있습니다. 예전엔 보안팀이 속도를 늦추는 부서처럼 느껴지기도 했지만, 입장을 바꿔 생각해 보니 그분들은 사고가 났을 때 <strong>감사관과 경영진 앞에서 설명할 근거</strong>가 필요한 분들이었습니다.

그래서 <em>"저희 권한 최소화했고 문제없을 겁니다"</em>라고 말하는 것보다, <strong>Dry Run 감사 로그, 데이터 경계, 문서 단위 접근 권한(ACL), 고객 관리형 암호화 키(CMEK)</strong>처럼 두 팀이 같은 화면에서 눈으로 확인할 수 있는 증거를 먼저 들고 가는 편이 훨씬 빠르게 합의로 이어집니다.

---

## 4. 마치며: 자물쇠의 강도보다 '함께 검증할 수 있는 경계'

2019년의 Capital One 사건을 따라가며 정리된 그림은 생각보다 단순했습니다. <strong>방화벽은 길(경로)을 지키고, IAM은 열쇠(자격)를 지키며, 데이터 경계는 데이터가 밖으로 빠져나갈 수 있는 출구를 지킵니다.</strong> 어느 하나가 완벽하다고 다른 하나를 내려놓을 수 있는 구조가 아니었습니다.

클라우드와 AI를 막 도입하려는 기업일수록 가장 먼저 부딪히는 질문도 비슷한 것 같습니다. "가장 강한 자물쇠가 무엇인가"보다 <strong>"보안팀이 운영을 멈추지 않으면서도 안심하고 승인할 수 있는, 함께 검증 가능한 경계를 어떻게 그릴 것인가"</strong>에 가깝습니다. Dry Run 로그처럼 아무도 다치지 않고 먼저 눈으로 볼 수 있는 장치, 그리고 중앙 통제와 현업 속도를 깔끔하게 가르는 책임 분리 구조가 그래서 기술 스펙 이상으로 중요하게 다가옵니다.

---

### 참고 문헌 및 1차 출처
* AWS Security Whitepaper, [Building a Data Perimeter on AWS](https://docs.aws.amazon.com/whitepapers/latest/building-a-data-perimeter-on-aws/introduction.html)
* Netflix Open Source, [Repokid (GitHub)](https://github.com/Netflix/repokid)
* Google Research, [BeyondCorp: A New Approach to Enterprise Security](https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/)
* Mandiant / Google Cloud Threat Intelligence, [UNC5537 Targets Snowflake Customer Instances for Data Theft and Extortion](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion)
* OWASP, [Top 10 for Large Language Model Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
* Spotify Engineering, [Designing the Spotify perimeter](https://engineering.atspotify.com/2015/10/designing-the-spotify-perimeter/)
* Google Cloud Docs, [VPC Service Controls overview](https://cloud.google.com/vpc-service-controls/docs/overview)
* Google Cloud Docs, [Shared VPC overview](https://cloud.google.com/vpc/docs/shared-vpc)
