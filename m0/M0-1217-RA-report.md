M0-1217-RA · relay PR #339 · 설계심 G · 단위 376 · e2e 2/2 · sim-flow 103/103 · 헌장 36(main 36) · head d2f287db1

**쉬운 말 결론**
1. 시안(제안) 위에 단 말풍선이 이제 채널 json 맨 위에 "제안 N 위의 말" 표시(`on_proposal` · `chain_from_bubble_id`)를 달고 간다. 보내기 · 실패 저장 두 길 모두. 감시 장치(G')가 이걸 보고 "다시 제안" 일감을 낸다.
2. 팝업 머리에 "제안 2 위에 다는 말 — 보내면 이걸 바탕으로 다시 제안해요"가 나오고, 사이드바 '제안' 칸에 부모 말풍선 → 제안 1 · 제안 2 → 되물음 1 (접수 상태) 줄기가 보인다. 상태 문구는 E 의 것을 그대로 쓴다.
3. 앱 이름 · POS 경로 없이 만들었고, 같은 e2e 가 POS 스택과 견본 앱(sample-toy) 둘 다에서 통과했다. 머지는 안 했다 (R0 · CI 뒤 오케).

막힌 것: 없음.

## 링크
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/339 (가지 `M0-1217-RA` · 커밋 d2f287db1 · 1개)
- 워크트리: ~/projects/curiocity-relay-wts/M0-1217-RA

## 저장 모양 (REQ 1)
| 필드 | 전 | 후: 제안 위 | 후: 보통 |
|---|---|---|---|
| `on_proposal` (맨 위 키) | 없음 | `{bubble: 부모 BB, n}` | `null` |
| `chain_from_bubble_id` | 늘 `null` | 부모 BB | `null` |
- 두 길: `serve.mjs` 1004·1017 (`/sim/inbox`) · 1212·1215 (`/sim/failures`). 계산 = 새 파일 `sim/core/build/bubble-chain.mjs` `bubbleChain`.
- G' 대조: `scripts/__tests__/sim-channel-watch.test.mjs` 749줄 고정물(`on_proposal {bubble,n}` · chain 부모 우선) · 761줄(`on_proposal: null` = 보통 말풍선)과 같은 모양. serve-chain 시험이 감시 장치 `proposalOf` 를 직접 불러 같은 값을 읽는지 확인 · watch 시험 63/63.

## 팝업 머리 위치 (REQ 2)
- 그리는 함수: `sim/core/shell/proposal.js` `proposalPopoverHead` · 부르는 곳: `sim/core/shell/flow.js` 208줄 (`renderBubblePopover` 머리 1줄만 더함).
- 종류 기본 `change` · `want_proposal` true = 기존 `tagPicked` · `app.js` 그대로 (e2e 에서 확인).

## 사이드바 (REQ 3)
- `proposal.js` `renderProposalChain` → `sidebarSection('proposals', …)` (DOMContentLoaded 에 등록 · sidebar.js 는 안 고침).
- 되물음 목록 = `GET /sim/proposals` items 의 `reproposals` (routes/proposal.mjs · `withReproposals` · 옛 `testid[].proposal` 도 읽음).
- 상태 = `/sim/intake` + intake.js `intakeLabel` (새 문구 0).

## 실측 (돌린 명령 · 종료 · 합계)
| 명령 | 결과 |
|---|---|
| `node --test sim/core/build/__tests__/serve-chain.test.mjs` | 6/6 |
| 망가뜨리기(scratch · 커밋 안 함): 두 길 chain/on_proposal → null | 2 fail → 되돌림 → 6/6 |
| `cd sim && npm run test:unit` | 초록 · 파일 38 · 376 (바닥 370 → 376) |
| `npx playwright test -c scripts/__tests__/sim-flow2-reproposal` (own-stack POS) | 1/1 · 종료 0 |
| 같은 spec · 견본 앱 sample-toy (직접 띄운 serve + 시험 채널 · run.sh 안 씀) | 1/1 · 종료 0 |
| sim-flow2-sidebar / intake / popover / proposal | 8 / 2 / 6 / 9 pass (+1 원래 skip) · 모두 종료 0 |
| `npx playwright test -c scripts/__tests__/sim-flow` | 103 passed (14.6m) · 종료 0 |
| `bash scripts/sim-charter-check.sh --mode report` | 36 · main 36 |
- 로그 · 스샷: `~/curiocity-live/m0-1217-ra-shots/` (e2e-*.log · reproposal-1-popover-head.png · reproposal-2-sidebar-chain.png · toy/)

## 선택지 · 채택 · 이유
1. 되물음 목록 출처: `/sim/bubbles` 필드 추가 vs `/sim/proposals` 에 `reproposals` → 후자 (파일 주인 범위 안 · 화면이 이미 받는 목록 하나).
2. 상태: 화면이 지음 vs E 의 `intakeLabel` → 후자 (REQ 3).
3. 계산 자리: routes/proposal.mjs vs 새 `bubble-chain.mjs` → 새 파일 (순수 함수 · 두 길 공용 · 서버 없이 시험).

## 주의
- `sim/apps/sample-toy/e2e/run.sh` 는 `pkill -f sim/core/build/serve.mjs` 를 해서 상시 서버(8094/8095)도 죽인다 — 이번엔 쓰지 않고 serve 를 직접 띄웠다. 손볼 후보 (이번 범위 밖).
- 실채널 · 상시 서버 · 러너 relay 폴더 · Air 설치본에는 쓰지 않음.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
