# M0-1202-H — "AI 가 진짜 코드로 제안" 계획서 (R-β · 코드 0)

PR #134 · 대사 5줄 · 라운드 8개 · Kyu 질문 3 · 참고 OSS 3(+1 기각)

## 산출물

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/134
- 파일: `plans/sim-ai-proposal-20261203.md` (1 파일 · 226줄 · 코드 0)
- 브랜치: `docs/sim-ai-proposal` (main 직접 push 금지 — 지시 준수)

## 커버한 [REQ]

1. **현재 대사표** §1 — bubble draft(`sim/core/shell/app.js:457`, `:512`) → `channel.mjs:81 saveBubble` → curiocity-sim-channel 커밋 → 큐(`queue/m0/*.md`) → 러너(`scripts/hub-runner-v8.8.mjs`) → PR → T0(§11). "제안" = 지금은 overlay 패치(`proposals/P-*/server/routes-overlay.js` · `_patches/*.patch.json`) · 진짜 브랜치 아님.
2. **목표 흐름** §2 — 6단 사슬 + 매니페스트 `proposal_run{mode,base_cmd,port_env,data_source}` 블록 + 셸 iframe 2분할 compare. 코어는 앱 이름 모름(헌장 A4·A5). 승인 → R017 포인터만(실제 대본화는 R-β6).
3. **기술 위험** §3 — 재빌드 · 디스크 · 포트 · DB 격리 · 캐시 · push 범위 · 재요구 v2.x · 범위 밖 파일 · 포트 꼬임 9항 + 권장.
4. **라운드 β3-a~β3-h** §4 — 8개 · 각 30~45분 · 파일 주인 1명 · 교집합 없음 · 기계 판정 + Kyu 실기 1줄 · clock ≈ 3h.
5. **Kyu 질문 3** §5 — 비교 뷰 배치(권장 A 좌/우) · 동시 제안 상한(권장 B 2개) · 승인 자동 범위(권장 B PR approve + T0 수동 머지).
6. **참고 OSS** §6 — OpenHands · Aider · GitButler. (+bolt.diy 레퍼런스 기각.)

## 제약 준수

- `~/projects/curiocity-relay-wts/M0-1202-H` 워크트리에서만 작업.
- 러너 폴더(`~/projects/curiocity-relay`) 는 안 건드림.
- `git push origin HEAD:main` 금지 지시 → 본 지시(`브랜치 docs/sim-ai-proposal · main 직접 push 금지 · 이 지시가 우선`) 에 따라 `docs/sim-ai-proposal` 로 push + PR 열기.
- 커밋 메시지 느낌표 없음.
- 리포트 1회 저장 (중간 수정 없음).
- 45분 상한 준수.

## 다음(오케 할 일)

- Kyu 아침 응답 받기 → Q1·Q2·Q3 답에 따라 라운드 β3-a 큐 발부 (선후: M-α → V-2~V-7 → 본 R-β3).
- overlay 방식 신규 사용 금지 1줄을 M-α 이후 모든 트랙 큐 템플릿(`ledger/prompt-template-sim-proposal.md` β3-e 로 신설) 에 포함.
