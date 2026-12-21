---
layout: ../../layouts/PostLayout.astro
lang: ko
slug: 12-scaling-era-control-chain-and-declaude
alt: /en/posts/12-scaling-era-control-chain-and-declaude/
category: Essay
title: "보이지 않는 AI를 막으려다 칩과 #DeClaude에 부딪힌 이유"
subtitle: "『스케일링 시대』 2부: 물리적 통제 사슬, Scaling for Performance, 그리고 투명성의 역설"
date: "2026.12.21"
---

## 도입: 열흘 만에 현실로 내려온 책의 질문들

[1부](/posts/11-scaling-era-compute-and-paradox/)에서는 『스케일링 시대』를 덮으며 남은 세 가지 철학적 역설을 짚었습니다. 컴퓨트가 고정돼도 알고리즘만으로 벽을 뚫을 수 있을지, 효율 최적화 바깥의 비합리성이 돌파구가 될지, 그리고 완벽한 정렬이 어려운 AI를 어떻게 통제할지였습니다.

그런데 2026년 12월의 불과 열흘 남짓한 기간 동안, 이 질문들은 책장 밖으로 튀어나와 실제 정책과 시장의 충돌로 번졌습니다. 12월 10일 앤스로픽(Anthropic)이 자율 AI 연구개발 위험 평가를 상향 조정했고, 12월 17일 Epoch AI가 소프트웨어 지능 폭발(SIE)의 문턱을 다시 계산한 워킹페이퍼 *Scaling for Performance*를 냈으며, 하루 뒤인 12월 18일에는 앤스로픽이 공개 모델의 LLM 사전학습 연구를 차단하겠다고 발표하면서 SNS에 `#DeClaude` 불매 운동이 터졌습니다.

이번 2부에서는 눈에 보이지 않는 AI 소프트웨어를 통제하려 할 때 어떤 <strong>2중 통제 사슬(Control Chain)</strong>이 작동하는지, 그리고 왜 그 사슬의 끝마다 새로운 역설이 튀어나오는지 2026년 12월의 최신 자료를 토대로 정리해 봅니다.

---

## 1. 1차 방어선: 소프트웨어를 못 막으니 칩과 전력으로 돌아오다

AI 안전과 안보 논의가 가장 먼저 부딪히는 물리적 사실은 단순합니다. **알고리즘과 모델 가중치는 한 번 복사되면 회수할 수 없습니다.** 핵물질처럼 봉인하거나 추적을 강제하기 어렵습니다. 그래서 정책가들과 연구자들은 소프트웨어 바깥, 즉 가장 무겁고 눈에 잘 띄는 물리적 병목으로 눈을 돌렸습니다. 바로 최첨단 반도체와 전력망입니다.

<figure>
  <img src="/images/silicon-wafer-physical.jpg" alt="빛을 반사하는 실리콘 웨이퍼 클로즈업 사진" loading="lazy" />
  <figcaption>Figure 1. 눈에 보이지 않는 AI 모델도 결국 물리적인 실리콘 웨이퍼와 거대 전력망 위에서 학습됩니다. (출처: <a href="https://commons.wikimedia.org/wiki/File:Silicon_Wafer_20190210.jpg" target="_blank" rel="noopener">Wikimedia Commons</a>, CC BY-SA 2.0)</figcaption>
</figure>

과거 핵확산을 막기 위해 우라늄 농축 시설을 위성으로 감시했듯, AI에서는 최첨단 칩의 수출 경로와 기가와트(GW)급 데이터센터의 전력 공급을 관리하는 <strong>연산 거버넌스(Compute Governance)</strong>가 1차 방어선이 됐습니다. 실제로 독립 연구기관 Epoch AI의 [AI 데이터센터 추적 데이터](https://epoch.ai/data/ai-data-centers)를 보면, 2026년 말 기준 단일 캠퍼스가 이미 원전 1기급 규모를 넘어서고 있습니다. xAI의 `Colossus 2` 가동 IT 전력용량이 약 1,246 MW, 앤스로픽과 아마존의 `New Carlisle`이 약 1,037 MW 수준으로 집계됩니다.

흥미로운 건 이 거대한 물리적 발자국이 뜻밖의 브레이크를 부른다는 점입니다. 영화처럼 망치를 들고 서버실을 부수는 상상은 역효과만 낼 가능성이 큽니다. 폭력적 파괴가 벌어지면 정부와 빅테크가 "핵심 안보 시설 보호"를 명분으로 AI 개발을 더 깊은 비공개 영역으로 밀어 넣을 뿐이기 때문입니다. 정작 현실에서 데이터센터 확장을 늦추고 있는 건 훨씬 현실적인 <strong>지역 정치와 전력망의 마찰</strong>입니다.

유럽에서는 *Stop Dirty Data Centres* 같은 시민 연대가 전력·물 소비와 소음 문제를 내걸고 연쇄 시위를 벌이고 있고, 아일랜드에서는 데이터센터가 전체 계량 전력의 약 23%를 차지하면서 일부 전력망이 포화 상태로 묶였습니다. 주민 반발과 인허가 지연, 계통 제약 때문에 유럽에서만 지연·재검토·취소된 데이터센터 프로젝트 규모가 420억 달러를 웃돈다는 집계도 나왔습니다. 1부에서 말한 "연구실의 속도"와 "현실의 속도" 사이의 간극이 전봇대와 변전소 앞에서 고스란히 드러나는 장면입니다.

---

## 2. 우회 압력: 효율 논쟁과 *Scaling for Performance*

문제는 1차 방어선인 칩·전력 통제가 시간을 벌어줄 수는 있어도, 절대적인 장벽은 못 된다는 점입니다. 적은 연산량으로도 더 강한 성능을 짜내는 알고리즘 효율화가 꾸준히 이어지기 때문입니다. 반대로 1부에서 살펴본 드와르케시 파텔의 2026년 11월 에세이처럼, AI가 연구개발 자체를 자동화하기 시작하면 한정된 칩 위에서도 진보가 크게 가속될 수 있다는 전망도 힘을 얻고 있습니다.

<figure>
  <div class="video-embed">
    <iframe
      src="https://www.youtube.com/embed/1NHPDzpfR6Y"
      title="Recursive self-improvement has started | Dwarkesh Patel"
      loading="lazy"
      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
      referrerpolicy="strict-origin-when-cross-origin"
      allowfullscreen
    ></iframe>
  </div>
  <figcaption>Figure 2. Dwarkesh Patel (2026.11.13): <em>Recursive self-improvement has started</em> (<a href="https://www.dwarkesh.com/p/rsi" target="_blank" rel="noopener">에세이 원문</a> · <a href="https://youtu.be/1NHPDzpfR6Y" target="_blank" rel="noopener">YouTube</a>)</figcaption>
</figure>

바로 이 지점에 2026년 12월 17일, 아주 시기적절한 찬물이 하나 떨어졌습니다. Epoch AI와 스탠퍼드 디지털경제연구소의 필립 트라멜(Philip Trammell)·대니얼 캐리(Daniel Carey)가 발표한 워킹페이퍼 *Scaling for Performance*입니다. 이 논문은 그동안 찬반 양쪽([코코타이로 × 에르딜 토론](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil) 등)이 무심코 섞어 쓰던 <strong>두 가지 알고리즘 효율</strong>을 칼같이 갈라 놓았습니다.

* **학습 손실 효율 ($A^L$):** 목표 예측 손실(loss)에 도달하기까지 필요한 학습 연산량을 줄이는 효율입니다. 데이터나 옵티마이저가 좋아져서 학습비가 줄어든다고 해도, 정작 모델을 배포해 굴릴 때 드는 추론 비용이 같은 비율로 줄어드는 건 아닙니다.
* **추론 성능 효율 ($A^P$):** 실제로 모델을 실행할 때 추론 FLOP당 쓸 만한 성능이 얼마나 올라가는지 재는 효율입니다. 고정된 GPU 위에서 AI 연구원들을 더 많이, 더 똑똑하게 돌리며 소프트웨어 지능 폭발(SIE)을 일으키는 진짜 레버리지는 $A^L$보다 $A^P$입니다.

<figure>
  <img src="/images/al-vs-ap-efficiency-gap.svg" alt="학습 손실 효율 A_L과 추론 성능 효율 A_P 분리 및 SIE 문턱 비교 다이어그램" loading="lazy" />
  <figcaption>Figure 3. <em>Scaling for Performance</em>(2026.12)는 학습 손실 효율(<em>A</em><sup>L</sup>)과 추론 성능 효율(<em>A</em><sup>P</sup>)을 분리해, 소프트웨어 지능 폭발의 문턱이 기존 보정보다 약 41% 높다고 추정했습니다.</figcaption>
</figure>

두 지표를 분리해 스케일링 법칙에 다시 대입해 보니, 소프트웨어만으로 지능 폭발이 터지려면 기존 모델들이 상정했던 것보다 **문턱이 약 41% 더 높다**는 결과가 나왔습니다. 두 저자는 그동안의 알고리즘 개선이 주로 적은 데이터로 같은 손실을 맞추는 샘플 효율($A_D$)에 치중됐지, 고정된 추론 연산으로 더 많은 유용한 일을 뽑아내는 파라미터·추론 효율($A_N$, $A^P$)과는 결이 다르다고 짚습니다. 이 숫자가 AI R&D 가속이 불가능하다는 뜻은 아니지만, 학습 손실을 줄이는 일과 추론 비용의 무게를 견디는 일은 별개라는 사실을 차갑게 보여 줍니다.

---

## 3. 2차 방어선: AI R&D 능력을 묶자 터진 `#DeClaude`의 역설

칩 통제가 완벽하지 않다면, 연구소 입장에서 꺼낼 수 있는 다음 카드는 무엇일까요? 아예 모델이 **차세대 AI의 연구개발을 돕는 능력** 자체에 브레이크를 거는 것입니다. 2026년 12월 앤스로픽의 연쇄 발표가 정확히 이 2차 방어선을 실행에 옮긴 사례입니다.

그 배경에는 한 달 전 독립 평가기관 METR의 감사 결과도 자리합니다. [2026년 11월 5일 공개된 앤스로픽 독립 평가 보고서](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/)에 따르면, 2026년 10월 기준 앤스로픽의 정형 과제 개선 속도는 2024–2025년 대비 <strong>약 2배(불확실성 구간 1.3–3배)</strong>로 빨라졌고 상당 부분이 내부 AI R&D 활용 덕분으로 추정됐습니다. 다만 핵심 근거의 대다수를 앤스로픽이 경쟁사 가속 방지 명목으로 비공개(Redaction) 처리하면서, 대중이 그 근거를 직접 검증하기는 어려워졌습니다. 같은 달 [20일 나온 Q4 역량 보고서](https://metr.org/blog/2026-11-20-q4-2026-capability-update/) 역시 공개 모델이 검증 가능한 최적화 과제에서는 약 3.6개월마다 2배씩 성장하지만, 피드백이 길고 일반화가 필요한 판단에서는 아직 인간 전문가보다 약하다고 진단했습니다.

먼저 12월 10일, 앤스로픽은 [8월 위험 보고서 업데이트](https://www.anthropic.com/news/risk-report-updates)를 내며 자동화된 AI R&D의 위험 등급을 '낮음(low)'에서 '불확실(uncertain)'로 끌어올렸습니다. 이어 12월 18일, 책임 스케일링 담당 공동창업자 샘 맥캔들리시(Sam McCandlish)는 [공식 블로그 글(*Expanding our safeguards on AI research*)](https://www.anthropic.com/news/expanding-safeguards-ai-research)을 통해 차세대 Opus 모델부터 공개 버전에 대한 **LLM 사전학습 연구(데이터, 토크나이저, 아키텍처, 옵티마이저, 스케일링 법칙 등) 지원을 차단**하겠다고 밝혔습니다. 공개 모델이 LLM R&D 영역에서 너무 빨리 좋아지지 않도록 학습 방식까지 조정한다는 설명도 덧붙였습니다. *(비슷한 시기에 암호화 공격과 관련한 [공동 성명](https://www.anthropic.com/news/joint-statement-cryptography)을 내며 수학적 난제 악용에 대한 경계선도 함께 그었습니다.)*

그러자 곧바로 X(트위터) 등 SNS에서 구독 해지 운동인 <strong><code>#DeClaude</code></strong>가 크게 번졌습니다. 메타의 전 수석 AI 과학자 얀 르쿤(Yann LeCun)을 비롯한 오픈소스 진영이 강하게 반발했고, 비판은 순식간에 여러 겹으로 얽혔습니다. 이 소동을 조금 멀리 떨어져 보면 세 가지 역설이 겹쳐 있습니다.

1. **사다리 걷어차기 의혹과 소비자의 박탈감:** 공개 모델은 제한하면서 앤스로픽 **자사 내부 연구 모델은 예외**로 뒀다는 점이 결정타였습니다. 정작 SNS에서 `#DeClaude`를 외치는 대다수 유료 구독자는 파운데이션 모델을 직접 학습시키는 연구자가 아닙니다. 그런데도 "내가 돈 내고 쓰는 도구가 내부용보다 뒤처진다"는 박탈감과, 안전을 명분으로 후발 주자를 묶는 규제 포획(Regulatory Capture) 아니냐는 반발이 동시에 터졌습니다.
2. **투명하게 말한 곳만 두들겨 맞는 역설:** 다른 빅테크들은 겉으로 선언만 안 할 뿐, 뒤에서 안전 필터를 걸거나 최상위 모델을 아예 내부용으로만 비공개 운영할 가능성이 열려 있습니다. 반대로 제한 조치를 공개적으로 명문화한 곳이 오히려 집중 포화를 맞는 구조가 되어 버렸습니다.
3. **2차 방어선의 죄수의 딜레마:** 안전을 위해 먼저 브레이크를 밟는 쪽과, 그 족쇄 없이 달리는 경쟁사 및 오픈소스 진영 사이의 긴장은 1차 방어선(칩 통제) 때와 똑같이 되풀이됩니다. "우리가 멈추면 상대가 먼저 만든다"는 공포가 작동하는 한, 개별 기업의 자발적 속도 조절에는 구조적 한계가 따릅니다.

파텔은 [2026년 12월 2일 에세이](https://www.dwarkesh.com/p/no-internal-external-gap)에서 이 비대칭을 거버넌스 문제로 끌어올립니다. 공개 모델에 프런티어 ML 연구 제한을 두는 선택 자체는 수긍하면서도, 내부 비밀 모델과 공개 모델의 격차를 방치하는 모순을 강하게 꼬집습니다. 대중에게 풀기엔 너무 위험한 모델을 차세대 AI 개발에 투입하는 건 <em>“공원에 데려가기엔 너무 사나운 핏불을 아기와 단둘이 집에 남겨두는 꼴”</em>이라는 비유입니다. 내부 모델이 계속 장막 뒤에 머물면, 정부와 사회가 위험을 실감하고 제도를 만들 시간과 의지마저 놓치게 됩니다.

<figure>
  <img src="/images/ai-control-chain-paradox.svg" alt="물리적 칩과 전력의 1차 방어선, AI R&D 제한의 2차 방어선, 그리고 우회 압력과 #DeClaude 역풍 구조도" loading="lazy" />
  <figcaption>Figure 4. 무한 복제 가능한 소프트웨어를 통제하려는 2중 방어선과, 각 층위에서 발생하는 우회 압력 및 시장·정치적 역설</figcaption>
</figure>

---

## 마치며: 두 부작을 덮으며

1부의 철학적 질문과 2부의 2026년 12월 현실을 나란히 놓고 보면 묘한 균형이 보입니다. 뉴스 헤드라인만 보면 당장 내일 지능 폭발이 터질 것처럼 보이기도 하고, 반대로 *Scaling for Performance*나 유럽 데이터센터 인허가 지연을 보면 현실의 마찰이 여전히 두껍다는 점도 분명합니다. 노동시장에서도 비슷한 시차가 보입니다. [2026년 12월 15일 앤스로픽 경제지수 보고서](https://www.anthropic.com/research/economic-index-december-2026-report)를 보면, 2022년 말 이후 AI 노출 산업의 미국 노동 생산성은 20% 이상 늘어난 반면(미노출 산업 3%), 전체 실업률과 임금 격차에는 아직 뚜렷한 변화가 나타나지 않았습니다. 물론 주니어 채용 둔화나 2024년 이후 미국 4년제 대학 컴퓨팅 전공 등록률의 약 20% 하락처럼 수면 아래 움직임은 이미 시작됐습니다.

『스케일링 시대』 2부작을 정리하며 제게 가장 오래 남은 기준은 단순합니다. **연구실이 말하는 '가능한 미래'와, 전력망·법·시장 심리가 허락하는 '실제 배포 속도'를 늘 분리해서 읽는 것**입니다. 대중에게는 안전과 규제를 외치면서도 뒤에서는 인프라 경쟁이 멈추지 않는 이 이중적인 시대에, 한쪽의 공포나 한쪽의 낙관에 휩쓸리기보다 물리적 병목과 실제 숫자를 따라가며 판단하는 태도가 더 중요해지는 것 같습니다.

*(1부 다시 읽기: [컴퓨트가 멈춰도 지능은 폭발할까?](/posts/11-scaling-era-compute-and-paradox/))*

---

### 참고 문헌 및 1차 출처
* Epoch AI (2026.12), [Data on AI data centers](https://epoch.ai/data/ai-data-centers) (`Colossus 2`, `New Carlisle` 가동 전력용량 추정치)
* Trammell, P., & Carey, D. (2026.12.17), *Scaling for Performance*, Epoch AI / Stanford Digital Economy Lab
* METR (2026.11.05), [*Independent Assessment of AI R&D Acceleration at Anthropic in October 2026*](https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/)
* Patel, D. (2026.11.13), [*The avalanche that hit math is coming for AI development*](https://www.dwarkesh.com/p/rsi) ([YouTube](https://youtu.be/1NHPDzpfR6Y))
* METR (2026.11.20), [*AI R&D-relevant model capabilities are improving rapidly and are getting harder to measure*](https://metr.org/blog/2026-11-20-q4-2026-capability-update/)
* Dwarkesh Podcast (2026.11), [*AI researchers debate what we should do next — Daniel Kokotajlo & Ege Erdil*](https://www.dwarkesh.com/p/daniel-kokotajlo-ege-erdil)
* Patel, D. (2026.12.02), [*Anthropic & OpenAI should release their secret internal models*](https://www.dwarkesh.com/p/no-internal-external-gap)
* Anthropic (2026.12.10), [*Updating the alignment and AI R&D risk assessments from our August Risk Report*](https://www.anthropic.com/news/risk-report-updates)
* Anthropic (2026.12.15), [*Anthropic Economic Index report: Undercurrents*](https://www.anthropic.com/research/economic-index-december-2026-report)
* Anthropic (2026.12.18), [*Expanding our safeguards on AI research*](https://www.anthropic.com/news/expanding-safeguards-ai-research) (Sam McCandlish)
* Anthropic (2026.12), [*Joint statement on cryptography*](https://www.anthropic.com/news/joint-statement-cryptography)
* Wikimedia Commons, [*File:Silicon Wafer 20190210.jpg*](https://commons.wikimedia.org/wiki/File:Silicon_Wafer_20190210.jpg) (CC BY-SA 2.0)
