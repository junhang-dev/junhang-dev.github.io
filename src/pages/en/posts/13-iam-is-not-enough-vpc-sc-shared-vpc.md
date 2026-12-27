---
layout: ../../../layouts/PostLayout.astro
lang: en
slug: 13-iam-is-not-enough-vpc-sc-shared-vpc
alt: /posts/13-iam-is-not-enough-vpc-sc-shared-vpc/
category: Architecture
title: "We Locked Down Every IAM Role—So Why Can Data Still Leak Out?"
subtitle: "Four-Layer Cloud Defense (Firewall, IAM, VPC Service Controls) and Shared VPC Boundaries for Enterprise Workloads"
date: "2026.12.27"
---

## Introduction: Why Security Teams Still Say No After Least Privilege

Almost every team trying to ship an internal AI service or data platform in the cloud hits the same wall during security review. From the builders' side, it feels frustrating: *"We closed every unnecessary port in the firewall, and we trimmed IAM roles down to least privilege. What else is missing?"*

Security teams rarely let go of one final question: **"If a legitimate service account credential is leaked—or an insider accidentally copies a table to a personal project—what actually stops the data from leaving?"**

Even engineers with years of AWS or on-premises experience pause here. Multi-tenant managed services such as Cloud Storage (GCS), BigQuery, and Vertex AI are exposed through public-facing API endpoints, not just private VM interfaces. Traditional L3/L4 VPC firewalls cannot inspect which destination project a valid API call writes to. Armed with a stolen token, an attacker looks indistinguishable from normal traffic while silently pulling sensitive assets outside your organization—classic **API-based data exfiltration**.

This post breaks down how enterprise cloud architectures close that gap across four practical angles: **① three constraints to clarify before drawing any security diagram, ② the four non-overlapping defense layers (Edge, Network, Identity, and VPC Service Controls), ③ rolling out perimeters without production outages via Dry Run mode, and ④ separating security control from team velocity with Global VPC and Shared VPC.**

---

## 1. Three Constraints to Clarify Before Drawing a Security Diagram

Jumping straight into architecture boxes often produces designs that are either over-engineered or misaligned with real regulatory boundaries. Three questions should sit on the left side of the whiteboard before a single component is drawn:

1. **Data Sensitivity, Residency, and Key Ownership**: How sensitive are the internal documents or plant datasets? Must data stay strictly inside a specific region (e.g., `asia-northeast3` in Seoul)? Does compliance require **Customer-Managed Encryption Keys (CMEK)** rather than default cloud-managed keys?
2. **Existing IdP and On-Premises Boundaries**: Most enterprises already run centralized identity systems such as Active Directory (AD) or Microsoft Entra ID. Deciding whether to federate via **Cloud Identity + SSO (SAML/OIDC)** and whether plant or corporate networks must avoid the public internet via private connectivity determines the entire network topology.
3. **Separation of Ownership**: Does a central network/security team need strict governance over subnets, routes, and firewalls while individual AI and data teams keep independent deployments, quotas, and billing? That split dictates how you structure projects and VPCs.

---

## 2. Firewall, IAM, VPC-SC, and Edge: Four Layers That Don't Replace Each Other

A common misconception is treating security controls as interchangeable—assuming strict firewall rules make data perimeters optional, or that VPC Service Controls (VPC-SC) lets you relax IAM. In reality, they form a **defense-in-depth** stack where each layer answers a distinct question.

<figure>
  <img src="/images/cloud-defense-four-layers.en.svg" alt="Four-layer cloud defense model with Cloud Armor/IAP, VPC Firewall, Cloud IAM, and VPC Service Controls backed by Cloud Audit Logs" />
  <figcaption>Figure 1. Defense in depth across L1 Edge (request legitimacy), L2 Network (allowed paths), L3 Identity (principal permissions), and L4 Data Perimeter (where API data can move)</figcaption>
</figure>

* **L1 · Edge Security (Cloud Armor / Cloud IAP)**: For internet-facing apps and APIs, placing **Cloud Armor** in front of a Global External Application Load Balancer adds L7 WAF (OWASP CRS rules), geo/IP filtering, L3/L4 DDoS mitigation, and ML-backed Adaptive Protection. For internal employee portals or AI tools, **Cloud IAP (Identity-Aware Proxy)** enforces identity- and context-aware access without forcing users onto a legacy VPN.
* **L2 · Network Security (VPC Firewall Rules)**: Controls L3/L4 packet flow by IP range, protocol, and port. Essential for locking down east-west traffic between workloads, but blind to the semantic destination of managed API calls.
* **L3 · Identity Security (Cloud IAM)**: Governs *who* (Principal) can perform *what action* (Role) on a given resource. Google Cloud IAM inherits downward along **Organization → Folder → Project → Resource**. Production baselines avoid Basic roles (`Owner/Editor/Viewer`), grant Predefined roles (or Custom roles only when needed) to **Google Groups** rather than individuals, and bind workloads to dedicated least-privilege Service Accounts.
* **L4 · Data Perimeter (VPC Service Controls)**: Even after IAM passes, VPC-SC draws an API-level **Service Perimeter** around multi-tenant managed services (GCS, BigQuery, Vertex AI). Data cannot cross that boundary into untrusted or personal projects unless explicitly permitted—containing the blast radius even when valid credentials are compromised.

Mapping these concepts from an AWS mental model highlights the structural differences that trip teams up most often:

| Area | AWS Mental Model | Google Cloud Equivalent | Key Architectural Difference |
| :--- | :--- | :--- | :--- |
| **Permission Hierarchy** | Independent accounts + JSON policies (SCPs at root/OU) | **Org → Folder → Project → Resource** inheritance | Overly broad roles granted at a Folder cascade down to every nested Project |
| **Network Scope** | Regional VPC + Transit Gateway | **Global VPC** + Regional Subnets + Shared VPC | One VPC spans regions natively, simplifying private multi-region routing |
| **Edge Defense** | AWS WAF + Shield | **Cloud Armor** (WAF · DDoS · Adaptive Protection) | Pair Armor for public apps with **Cloud IAP** for internal zero-trust portals |
| **API Exfiltration Guard** | VPC Endpoint Policy + IAM Conditions + SCPs | **VPC Service Controls (VPC-SC)** | Dedicated API-level **Service Perimeter** around managed services with native Dry Run mode |

In short: **Firewalls guard the path, IAM guards the caller, and VPC-SC guards where data can travel.** Framing security reviews around those three separate questions keeps design debates sharp and concrete.

---

## 3. Rolling Out Perimeters Without Breaking Production: Dry Run and Ingress/Egress

Despite how strong VPC-SC is, the fastest way to cause an outage is flipping a brand-new perimeter straight into **Enforced** mode. CI/CD runners, SaaS connectors, and cross-project analytics jobs that quietly call managed APIs immediately start failing with `403` errors.

A safe enterprise rollout follows four deliberate steps:

1. **Start in Dry Run Mode**: Requests that violate the proposed perimeter are **logged, not blocked**. You gain full visibility into real cross-boundary dependencies with zero production downtime.
2. **Analyze Cloud Audit Logs in BigQuery**: After collecting 1–2 weeks of Dry Run logs, classify violations into genuine exfiltration risks versus legitimate operational flows.
3. **Carve Minimal Ingress / Egress Rules and Access Levels**: Open only narrow exceptions—**Ingress rules** for authorized external callers (identities, IP/device-based Access Levels, specific methods) and **Egress rules** for approved outbound destinations. When two protected perimeters need to talk, both the source Egress and destination Ingress rules must align.
4. **Promote to Enforced Once Clean**: Only after unexpected legitimate violations drop to zero—reviewed jointly with security—do you flip enforcement on, keeping Dry Run configs handy when onboarding new pipelines.

Operationally, Dry Run changes the tone of security reviews. Instead of arguing *"trust us, it's secure,"* builders and security teams look at the same **Cloud Audit Logs** table and approve each minimal rule based on evidence.

---

## 4. Balancing Security Control and Team Velocity: Global VPC and Shared VPC

Even with a solid perimeter, multi-team enterprises quickly hit an organizational bottleneck. If every AI and data team creates its own VPC and firewall rules, security loses visibility. If security handles every subnet change via manual tickets, delivery stalls.

Google Cloud's standard landing-zone pattern for resolving this tension is **Global VPC combined with Shared VPC**.

<figure>
  <img src="/images/shared-vpc-landing-zone.en.svg" alt="Enterprise Shared VPC landing zone with Corporate IdP SSO, Host Project Global VPC and regional subnets, and Service Projects inside a VPC-SC perimeter" />
  <figcaption>Figure 2. Centralized Host Project controls the Global VPC, regional subnets, firewalls, and private interconnects, while Service Projects keep independent billing, quotas, and fast deployment inside a VPC-SC perimeter</figcaption>
</figure>

* **Host Project (Central Network & Security Team)**: Owns the **Global VPC**, regional subnets (e.g., `asia-northeast3` in Seoul and `us-central1`), firewalls, routes, and private connectivity (Cloud Interconnect / HA VPN).
* **Service Projects (AI/RAG & Data Teams)**: Attached to the Host Project and granted access only to designated subnets via `compute.networkUser`. Application teams cannot alter corporate network rules, yet retain **isolated billing, quotas, IAM, and rapid deployment** for Cloud Run, Vertex AI, and BigQuery workloads.
* **Paired with VPC-SC**: Wrapping the sensitive AI/RAG and data Service Projects in a **VPC-SC Service Perimeter** unifies blast-radius control, cost isolation, and exfiltration protection on a single diagram.

In my own experience coordinating SSO, firewall changes, and REST API integrations between internal IT security teams and overseas software vendors, the same principle held true: treating security as a shared engineering checklist rather than a last-minute gate unlocks momentum. Pairing **enterprise no-training guarantees, document-level ACL filtering in RAG, CMEK, and VPC-SC Dry Run logs** turns cautious reviewers into active partners.

---

## 5. Closing: Security as the First Line on the Whiteboard

Shipping enterprise AI and data systems safely is less about how fast a prototype launches and more about **closing exfiltration paths structurally while keeping teams fast enough to iterate.** Before finalizing any cloud design, three checks deserve a permanent spot on the board:

* **Are we assuming firewalls and IAM alone prevent managed-API data exfiltration?** Wrap sensitive services in `VPC Service Controls` and promote to `Enforced` only after auditing **Dry Run** logs.
* **Are production permissions free of Basic roles and individual user bindings?** Leverage `Org → Folder → Project` inheritance with Google Groups and dedicated least-privilege Service Accounts.
* **Are network governance and application delivery decoupled?** Use `Shared VPC` to split Host (network/security) from Service (app/AI/billing) responsibilities over a shared source of truth in `Cloud Audit Logs`.

In the next post, we'll build directly on this foundation and examine **why AWS-first enterprises selectively connect BigQuery and Google Cloud over Cross-Cloud Interconnect** instead of attempting a risky big-bang migration.

---

### References & Primary Sources
* Google Cloud Docs, [VPC Service Controls overview](https://cloud.google.com/vpc-service-controls/docs/overview)
* Google Cloud Docs, [Shared VPC overview](https://cloud.google.com/vpc/docs/shared-vpc)
* Google Cloud Docs, [IAM overview](https://cloud.google.com/iam/docs/overview)
* Google Cloud Docs, [Cloud Armor overview](https://cloud.google.com/armor/docs/cloud-armor-overview)
* Google Cloud Architecture Center, [Reference architectures for Cloud Identity](https://cloud.google.com/architecture/identity/reference-architectures)
* Google Cloud Architecture Center, [Google Cloud Well-Architected Framework](https://cloud.google.com/architecture/framework)
