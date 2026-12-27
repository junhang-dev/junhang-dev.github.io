---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 13-why-cloud-data-leaks-past-iam
alt: /posts/13-why-cloud-data-leaks-past-iam/
category: Architecture
title: "We Locked Down IAM—So Why Can Cloud Data Still Walk Out the Door?"
subtitle: "From the 2019 Capital One Breach to How Netflix, AWS, Google BeyondCorp, and Spotify Redefined the Data Perimeter"
date: "2026.12.27"
---

## Introduction: The Firewall Was Closed, IAM Was Tight—So Why Did Security Still Say No?

If you have ever tried to connect internal company data to a cloud AI service, you have probably met that quiet moment in a security review. You spent days building a working prototype, walked in confident, and still hit a firm pause.

From a builder's seat, it can feel frustrating: *"We closed every unnecessary port in the firewall and trimmed IAM down to least privilege. What else do you want?"*

Looking back at the July 2019 **Capital One breach (100M+ customer records, roughly 30 GB of S3 data)** makes that hesitation immediately understandable. In that incident, the attacker did not break encryption, defeat a firewall port, or exploit a flaw inside the IAM policy engine.

The chain was startlingly simple. Using one SSRF (Server-Side Request Forgery) bug in a web application firewall (WAF) running on EC2, the attacker coaxed the server into querying AWS's local metadata address (`169.254.169.254`, IMDSv1 at the time). With no extra check required, it handed back a **completely valid temporary IAM credential**. Holding that key, the attacker issued ordinary S3 API calls and copied sensitive buckets straight out the front door.

The firewall did its job. IAM enforced its rules faithfully. And the data still walked out.

I am not a ten-year cloud security specialist—I am an AI and data engineer inside a Korean enterprise who works across AWS, on-premises networks, and external vendors, trying to navigate SSO and firewall reviews without stalling delivery. Studying the Capital One case left me with one plain question:

**"When a legitimate key leaks completely intact, where does the cloud draw its second fence—and how do security teams and builders inside traditional enterprises stop talking past each other?"**

---

## 1. Two Moments That Shook the Castle (Firewall) and the Key (IAM)

Modern cloud security evolved through two clear mental shifts.

The first was **giving up on trusting the corporate network itself**. After the 2010 Operation Aurora attacks, Google published the 2014 USENIX *;login:* paper [BeyondCorp: A New Approach to Enterprise Security](https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/), moving away from the traditional castle-and-moat VPN model. Being "inside the office network" no longer earned implicit trust; every request had to prove **who the user is** and **the security state of the device**.

The second turning point was **Capital One (2019)**. Moving trust from networks to identities solved one problem—but exposed a blind spot unique to managed cloud platforms.

Services like Amazon S3 or Google Cloud's Cloud Storage (GCS), BigQuery, and Vertex AI are not hidden behind private server IPs inside a single VPC; they are **multi-tenant APIs reachable over public endpoints**. Traditional L3/L4 firewalls cannot tell whether a valid API request is writing to a company bucket or exfiltrating records to an attacker's personal bucket—often called *Bring Your Own Bucket (BYOB)*. Once a legitimate credential leaks, ordinary API calls blend right into normal traffic.

<figure>
  <img src="/images/cloud-data-perimeter-evolution.en.svg" alt="Capital One 2019 SSRF and IMDSv1 breach path contrasted with Netflix Repokid, AWS Data Perimeter, and GCP VPC Service Controls" />
  <figcaption>Figure 1. Top: the 2019 Capital One flow where neither firewall nor IAM was bypassed—a valid key walked out. Bottom: industry responses combining key reduction (Netflix Repokid · IMDSv2) with cloud data perimeters (AWS · GCP)</figcaption>
</figure>

Nor is 2019 a museum piece. In 2024, the [UNC5537 campaign targeting Snowflake customer environments](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion) repeated the exact same pattern at enterprise data-warehouse scale—no software vulnerability, just stolen valid credentials combined with missing MFA and network/data perimeters. Entering 2025–2026, as organizations wire **RAG pipelines and AI agents (with MCP and tool calling)** straight into internal data ([OWASP Top 10 for LLM Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)), a single overly broad service account or missing document ACL lets prompt injection pull sensitive records straight across boundaries. Asking *"where do we stop a valid key?"* is more urgent in 2026 than it was in 2019.

---

## 2. Three Industry Responses to the Same Blind Spot

What makes this space interesting is that major tech companies and cloud providers tackled the exact same gap from distinct angles. Comparing **what each approach blocks—and where operational friction creeps in**—is far more useful than memorizing a single product name.

### ① Automatically Shrinking the Key — Netflix (`Aardvark` · `Repokid`)
Keeping least-privilege IAM clean by hand almost never survives rapid engineering growth. Someone adds a broad permission to unblock a launch, and nobody remembers to revoke it afterward.

Netflix's security team automated the cleanup with [Repokid (GitHub open source)](https://github.com/Netflix/repokid) alongside Aardvark. By tracking real API usage logs, Repokid strips unused IAM permissions automatically after an observation window while monitoring CloudTrail for anomalies. If a credential leaks, the blast radius is dramatically smaller.

Yet one gap remains: if a workload *legitimately* needs read access to sensitive data and that exact key leaks, shrinking unused permissions alone cannot stop in-scope exfiltration.

### ② Building a Data Perimeter With Policy Conditions — AWS (`IMDSv2` · Data Perimeter)
Immediately after Capital One, AWS introduced session-oriented **IMDSv2** tokens to block simple SSRF metadata fetches. It then formalized the [Building a Data Perimeter on AWS](https://docs.aws.amazon.com/whitepapers/latest/building-a-data-perimeter-on-aws/introduction.html) whitepaper to codify defensive guardrails.

The guiding rule is crisp: ensure *trusted identities* access *trusted resources* only from *expected networks*. Practically, teams combine `SCPs`, `RCPs`, VPC endpoint policies, and resource policies using condition keys such as `aws:PrincipalOrgID` and `aws:SourceVpc`. It fits multi-account AWS setups flexibly, though keeping consistent guardrails across dozens of accounts and services demands steady governance discipline.

### ③ Drawing an Independent Fence Around Managed APIs — Google Cloud (`VPC Service Controls`)
Google Cloud took a structurally different route. Instead of weaving condition keys into individual IAM and resource policies, [VPC Service Controls (VPC-SC)](https://cloud.google.com/vpc-service-controls/docs/overview) places an explicit API-level **Service Perimeter** around multi-tenant services (`GCS`, `BigQuery`, `Vertex AI`), independent of IAM.

If IAM checks the *employee badge*, VPC-SC acts like the *exit gate that keeps confidential binders from leaving the building*. Even with a valid credential, copying protected data outside the perimeter is denied unless an explicit `Ingress/Egress` rule allows it.

From an operations standpoint, the standout feature is **Dry Run mode**. Turning enforcement straight on in production is a fast way to break CI/CD pipelines and external integrations with unexpected `403` errors. Dry Run logs every would-be violation to `Cloud Audit Logs` **without blocking live traffic**. Teams review a week or two of logs, open only the minimal legitimate exceptions, and flip to `Enforced` with confidence.

| Dimension | Netflix (`Repokid`) | AWS Data Perimeter | Google Cloud (`VPC-SC`) |
| :--- | :--- | :--- | :--- |
| **Core Focus** | Auto-revoking unused IAM | Identity · network · resource conditions | Managed-API data boundary |
| **Mechanism** | `Aardvark` · `Repokid` · monitoring | `SCP` · `RCP` · VPC endpoint & resource policies | `Service Perimeter` · `Ingress/Egress` rules |
| **Strength** | Keeps least privilege intact at speed | Flexible fit for AWS multi-account setups | Decoupled boundary + **native Dry Run logs** |
| **Trade-off** | Valid required keys can still exfiltrate | Policy sprawl grows across accounts/services | Poor initial rules risk blocking legit flows |

---

## 3. The Real Wall Inside Korean Enterprises: Control vs. Velocity

Even after the technical design clicks, enterprise reality adds a second tension: **security governance versus delivery speed**.

Global tech firms ran into the exact same wall. In [Designing the Spotify perimeter](https://engineering.atspotify.com/2015/10/designing-the-spotify-perimeter/), Spotify explains how scaling to hundreds of services forced them to replace ad-hoc exposure with centralized edge proxies and automated guardrails so developers could move fast without opening doors to the public internet. At scale, security stops being purely cryptographic—it becomes an **ownership boundary problem**.

Inside Korean enterprises—where network isolation expectations and audit accountability run high—that tension is even sharper. Route every subnet and firewall tweak through manual tickets, and AI pilots stall for weeks. Let every business unit spin up its own ad-hoc VPCs and buckets, and central security loses visibility overnight.

Across major clouds, the pragmatic answer is splitting **network/security ownership** from **application/billing ownership**. AWS pairs multi-account landing zones with Transit Gateway; Google Cloud pairs **Global VPC with [Shared VPC](https://cloud.google.com/vpc/docs/shared-vpc)**, separating a central `Host Project` from team `Service Projects`.

<figure>
  <img src="/images/enterprise-security-ownership-split.en.svg" alt="Corporate IdP SSO and on-premises networks connected to a central security/network hub, with AI/RAG and Data/ML teams running independently inside a Data Perimeter" />
  <figcaption>Figure 2. Separating central hub governance (AWS Transit Gateway / GCP Shared VPC Host) from independent team delivery, billing, and quotas inside a Data Perimeter</figcaption>
</figure>

* **Central Security & Network Team (Host)**: Manages corporate AD/Entra ID SSO, private links, firewalls, routing, and centralized audit logs in one place. (Because a GCP VPC is global while subnets are regional, spanning private connectivity across regions stays relatively straightforward.)
* **AI/RAG & Data Teams (Service)**: Deploy into delegated subnets without being able to alter core network rules, while retaining independent releases, quotas, and billing.

When I worked through SSO, firewall changes, and REST API integrations between internal IT security and overseas software vendors, I learned to stop viewing security teams as innovation blockers. They are the people who have to present **verifiable evidence** to auditors and executives if something breaks.

Saying *"trust us, we trimmed IAM"* rarely closes a review. Bringing **shared, observable controls—Dry Run violation logs, explicit data perimeters, document-level ACLs, and customer-managed encryption keys (CMEK)**—turns a stalled meeting into a concrete checklist both sides can approve.

---

## 4. Closing: Boundaries Both Sides Can Verify Together

Tracing the 2019 Capital One incident leaves a surprisingly simple mental model: **firewalls guard the path, IAM guards the key, and a data perimeter guards the exit.** None of the three makes the other two obsolete.

For enterprises just bringing cloud and AI into production, the most practical question isn't *"what is the strongest lock on the market?"* It is **"how do we draw boundaries that security teams can verify calmly—like Dry Run logs and clean Host/Service ownership—without freezing delivery?"**

---

### References & Primary Sources
* AWS Security Whitepaper, [Building a Data Perimeter on AWS](https://docs.aws.amazon.com/whitepapers/latest/building-a-data-perimeter-on-aws/introduction.html)
* Netflix Open Source, [Repokid (GitHub)](https://github.com/Netflix/repokid)
* Google Research, [BeyondCorp: A New Approach to Enterprise Security](https://research.google/pubs/beyondcorp-a-new-approach-to-enterprise-security/)
* Mandiant / Google Cloud Threat Intelligence, [UNC5537 Targets Snowflake Customer Instances for Data Theft and Extortion](https://cloud.google.com/blog/topics/threat-intelligence/unc5537-snowflake-data-theft-extortion)
* OWASP, [Top 10 for Large Language Model Applications](https://owasp.org/www-project-top-10-for-large-language-model-applications/)
* Spotify Engineering, [Designing the Spotify perimeter](https://engineering.atspotify.com/2015/10/designing-the-spotify-perimeter/)
* Google Cloud Docs, [VPC Service Controls overview](https://cloud.google.com/vpc-service-controls/docs/overview)
* Google Cloud Docs, [Shared VPC overview](https://cloud.google.com/vpc/docs/shared-vpc)
