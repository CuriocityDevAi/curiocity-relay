R0-1219-BD · storeport #664 · head 9f264b4aaef48a84488dcc1b0f0fb35b494acfdc · 묶은 PR 3개(#651 · #654 · #660, 바탕 #658) · 뺀 것 0 · 충돌 파일 5 · 충돌 풀기 밖의 변경 0 · 로컬 시험 초록

## 쉬운 말 결론
1. 흐름 그림 계산 · 비용 약속 · 설정 저장을 첫 묶음 위에 합쳐 PR 하나(#664)로 만들었다. 셋 다 들어갔고 뺀 것은 없다.
2. 상담봇 시험과 기존 시험이 모두 초록이다. 무거운 맥 검사(`heavy-mac-pos`)는 아직 돌지 않았다(미검증).
3. 머지 순서는 #658 먼저, 그다음 이 가지에 main 을 합치고 #664 다.

## 상태
- https://github.com/CuriocityDevAi/storeport/pull/664 · 머지하지 않음 · GitHub 표시 MERGEABLE
- 네 PR 의 head 는 지시와 모두 같았다(`b941ee5` · `712226b` · `8ae521e` · `01b3e71`).
- 맨 끝에 origin/main `f5efb5c`(#653)를 충돌 없이 합쳤다. push 하는 사이 main 에 #659 가 더 들어갔다. 로컬 `git merge-tree` 로 충돌 없음을 확인했고, push 는 한 번이라 더 올리지 않았다.

## 충돌 표
모두 #654 를 합칠 때 났다(#651 의 옛 판 위에 쌓여 있었다). #658 · #651 · #660 은 충돌 0. 자리는 `packages/careagent-contracts/`.

| 파일 | 고른 쪽 |
| --- | --- |
| `README.md` | 양쪽 (#654 표 + 알림 연결 줄) |
| `package.json` | 양쪽 글, 10가지 → 11가지, 판은 #654 의 0.0.5-alpha.0 |
| `src/check.ts` | 양쪽 import |
| `src/common.ts` | 양쪽 (`notify: 2` · `message_line: 1`) |
| `tests/lock.test.ts` | 충돌 표시는 없었지만 뜻이 부딪힘. 양쪽이 각자 10가지로 세어서 이름과 숫자를 11 로 |

잠금 파일 둘(`contract-lock.json` · `pnpm-lock.yaml`)은 저절로 합쳐졌다.

## 돌린 것
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `pnpm install --frozen-lockfile` | 오류 없이 끝남(코드는 따로 안 적음) | |
| `pnpm check:pr` (head 9f264b4) | 0 | PASS 5 · FAIL 0. 두뇌 786(할 일 2) · 약속 308 · 줄 지우기 37/37 · 관리자 화면 48 |
| `git push` 훅의 `pnpm -r test` (head 9f264b4) | 0 | 위와 같음 + commerce-core 1,189(건너뜀 1) · 손님 화면 696 · event-contracts 21 · receipt-lines 50 · receipt-view-model 15 |
| `pnpm --filter ./apps/careagent-admin e2e` | 0 | 8 통과 (#653 합치기 직전 head) |

- 첫 `check:pr` 는 도는 사이 main 이 앞서가서 "뒤처짐" 한 건으로 빨강이었다. main 을 합친 뒤 다시 돌려 초록.
- 005 마이그레이션의 올리기와 내리기는 `postgres-store.test.ts` 가 임시 Postgres 로 시험한다.
- 로그: `/private/tmp/claude-501/s/352342560806/scratchpad/precheck2.log` · `push.log` · `e2e.log`
- 진짜 결제 · 메시지 · LLM 호출 0. 안에 든 PR 가지에 push 0.

## 오케가 알 것
- #664 를 squash 로 머지하면 #651 · #654 · #660 은 저절로 닫히지 않는다. 손으로 닫는다.
- #658 본문은 "squash 말고 merge commit" 이라고 적고 있다. 그대로 해야 #664 에 main 을 합칠 때 충돌이 적다.
- `005_configs` 는 #661 의 `005_manager_notices` 와 번호가 겹친다(#660 리뷰 nit 6). #661 을 묶을 때 번호를 바꾸면 덜 헷갈린다.

## 선택
- 선택지: A #651 을 빼고 #654 만(옛 판이 딸려 옴) / B #651 최신 먼저, #654 를 그 위에
- 채택: B
- 이유: 지시한 순서이고, 옛 흐름 그림이 최신으로 덮인다

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0). 번호 겹침은 M2-1219-AO 가 이미 센 것이다.
