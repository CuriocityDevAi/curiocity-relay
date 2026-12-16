M0-1217-B · storeport #588 · APPROVE · blocker 0 · nit 2 · 본 head 6a1530d

쉬운 말 결론
1. 번호를 바꾸는 구멍은 다 막혔다. 앞 리뷰가 찾은 길(잠긴 화면 Skip → 건너뜀 화면 번호 단추)과 그 전에 막은 두 길을 6개 화면 크기 × 스크롤 맨 위/맨 아래에서 실 브라우저로 다시 눌렀더니 B 주문으로 간 번호가 0 건이다.
2. 정상 손님 흐름은 괜찮다: 번호 넣고 결제 → 다음 손님 안 잠김, 번호 없이 Skip → 다음 손님 안 잠김, 잠긴 뒤 Continue → 번호 입력 정상.
3. 남은 것: 잠긴 채 Skip 하면 다음 손님도 Continue 를 한 번 눌러야 한다(Kyu 12-17 결정대로 · 실기 때 한 번 보기). CI 빨강은 upstream STALE 날짜 게이트(제품 무관). 실제 iPad 는 미검증.

## 링크
- PR 리뷰: https://github.com/CuriocityDevAi/storeport/pull/588#pullrequestreview-6380445355 (COMMENT 리뷰 · 본문 첫 줄 `판정: APPROVE` · 같은 계정이라 approve 가 "Can not approve your own pull request" 로 막힘). 올리기 전 `gh pr view 588 --repo CuriocityDevAi/storeport` → 588 · head 6a1530d · 리뷰 html_url 이 `storeport/pull/588` 임을 다시 확인.
- 중간 PR 코멘트 · 리포트 뼈대 early push: **안 함**(리뷰 하나로 끝까지 한 번에 진행 · 리포트는 마지막에 한 번만 저장 지시를 따름).

## 코드 확인 (6a1530d)
- `apps/customer-display/app/index.tsx:506-510` Skip 분기에서 `setInterrupted(false)` 제거. 잠금이 풀리는 곳은 Continue onPress(`:1074`)와 최초 화면 30초(`:640-647`)뿐.
- 잠긴 동안 Skip 외 모든 동작(start_entry · submit_phone · confirm · change_number)은 `handleCdAction`(`:508`)에서 return. 건너뜀 화면 번호 단추도 `PhoneFlowScreen.tsx:171-177` → onAction → 같은 문. 우회 길 없음.
- `restartNoticeOver` 웹 `position: fixed`(`:1128`) — Continue 가 스크롤과 무관하게 y 13~77.

## 1. P2 재현 (R0-1216-A 절차)
A 키패드 `12` → B(entering) 잠김 → Skip → 건너뜀 화면 → A 의 `0` 키 가운데 +3px · +10px · 아래 가장자리 → `34567890` → OK → A 키 13자리 9점 sweep.

| 크기 | 스크롤 0 | 스크롤 끝 |
|---|---|---|
| 1180×820 · 820×1180 · 744×1133 · 1133×744 · 1024×768 · 768×1024 | 요청 = skip 1 건만 · 번호 0 건 · 키패드 안 열림 · 잠금 유지 | 동일 |

## 2. 앞선 두 길
| 길 | 경우 | 결과 |
|---|---|---|
| (가) 잠긴 B 키패드 · 키 자리 sweep(Skip 자리 제외) | 6 크기 × 스크롤 2 = 12 | 요청 0 · B partial 빈 값 · 잠금 유지 |
| (나) B 가 주문 화면 · 9 아래 단추 등 sweep | 6 크기 | 요청 0 |
| PR spec 의 기존 재현(M1-1214-O/Q 3크기 등) | 47 시험 | 47 통과 |

## 3. R0-1216-A 지적 대사표
| 지적 | 상태 | 근거 |
|---|---|---|
| blocker P2: 잠긴 B Skip → 건너뜀 화면 번호 단추로 번호 제출 | 닫힘 | index.tsx:506-510 · e2e `M1-1217-A · 리뷰 재현 P2` 3크기 통과 · 탐침 P2 12/12 통과(요청 skip 만) |
| nit: 1133×744 Continue 처음엔 위로 밀려 안 보임 | 닫힘 | index.tsx:1128 · 탐침 1133×744 스크롤 0/끝 y 13~77 · 스샷 M0-1217-B-top/scrolled-1133x744.png |
| nit: 1024×768 Continue 위쪽 잘림 | 닫힘 | 같음 · 1024×768 y 13~77 · 스샷 M0-1217-B-top/scrolled-1024x768.png |

## 4. 정상 흐름 (탐침)
- A 번호 → 확인 → 결제 → C: 안 잠김 · submit_phone@snap_C 0881111222 ✅
- 번호 없이 Skip → C: 안 잠김 · 요청 skip@snap_A 하나 ✅
- 잠긴 채 Skip 뒤 C: 잠김(notice=1) → Continue → 번호 OK → submit_phone@snap_C 0881111333 ✅ (nit 1)
- 직원 쪽 바꾸는 길: 이 PR 은 서버·POS diff 없음(customer-display 2 파일만) → 영향 없음 · 실제 POS 미검증.

## 5. 화면 크기 스샷
- 이 폴더: `M0-1217-B-top-1133x744.png` · `M0-1217-B-scrolled-1133x744.png` · `M0-1217-B-top-1024x768.png` · `M0-1217-B-scrolled-1024x768.png` · `M0-1217-B-p2-1133x744-s0.png` · `M0-1217-B-p2-1024x768-s9999.png` · `M0-1217-B-C-after-locked-skip.png`
- 전체 30장 + 탐침 spec + 실행 로그: `~/curiocity-live/m0-1217-b-shots/` (로컬)
- Continue: 6 크기 모두 스크롤 0 = 끝 = y 13~77 (1133×744 x974~1102 · 1024×768 x865~993). 1024×768 잘림 nit 은 고쳐짐.

## 6. 시험 (실제로 친 명령 · 워크트리 ~/curiocity-live/storeport-wts/M0-1217-B detach 6a1530d · 끝난 뒤 제거)
| 명령 | 종료 | 합계 |
|---|---|---|
| `pnpm install --frozen-lockfile --filter customer-display...` | 0 | |
| `pnpm build:web` | 0 | Exported: dist |
| `CI=1 CD_E2E_PORT=4193 npx playwright test e2e/zz-m0-1217-b-probe.spec.ts -g "M0-1217-B"` 1차 | 1 | 70 passed · 12 failed — 실패는 전부 탐침 자체 단정 오류(`phone_partial` 이 `""` 인데 null 기대) |
| 같은 명령 2차(단정 고침) | 0 | 82 passed (PR spec 사본 47 + 탐침 35) |
| `npx vitest run` | 0 | 25 files · 696 passed |
| `npx tsc --noEmit -p .` | 0 | |
- 손님 화면 e2e 전체(307) 는 다시 안 돌림 — M1 주장, 미검증. commerce-core 통합 시험 미검증(서버 diff 없음).

## CI
- run 49897372875 (head 6a1530d): `markers-and-forbidden` ❌ = upstream-tracking STALE(external-refs 4곳 last_rebase 2026-11-04 · 43 > 42 일). 제품 무관 · M2-1217-D 가 푸는 중. heavy-cloud · heavy-mac-pos · heavy-mac-cd skipped(미검증). check · changes-filter · route · fork 트리거 ✅.

## nit
1. 잠긴 채 Skip 하면 다음 손님 C 도 Continue 1 번 필요(최초 화면 30초면 풀림) — Kyu 결정과 같은 규칙 · 실기 확인 권장.
2. M1 이 pre-push 날짜 게이트 때문에 작업 가지에 `git push --no-verify` — main 아님 · STALE 해소 뒤에는 쓰지 말 것.

## 기타
- 코드 수정 없음 · 탐침 spec 커밋 안 함 · 흉내 서버 · 가짜 번호만 · 실제 기기/DB 안 씀.
- 이연 순증감: 0 (새로 미룬 것 1: 손님 화면 e2e 전체 307 재실행 미검증 − 끝낸 미룬 것 1: R0-1216-A blocker 확인 · nit 2 는 M1 이 이미 닫음).
- 소요 약 45분.
