시제품 P-1130-1718 · R-A·R-B·R-C·R-C2·R-D·R-E · dist ~/curiocity-live/proposals/P-1130-1718/{pos,cd} · draft PR fork#332 storeport#519 · 설계심 조립 대기

# M1-1130-AH — 첫 시제품 P-1130-1718 (Kyu 1718·1730·1740 결정 R-A~R-E)

## 결과

- 브랜치
  - fork `proposal/P-1130-1718` (@ origin master 96a7896) · 커밋 fb4dc8d · worktree `~/projects/curiocity-relay-wts/fork-wts/P-1130-1718`
  - storeport `proposal/P-1130-1718` (@ origin main 6e2c0b9f) · 커밋 50c21a4 · worktree `~/projects/curiocity-relay-wts/storeport-wts/P-1130-1718`
- Draft PR (제목 앞 `[제안 P-1130-1718]` · 본문에 R-A~R-E 대사표 · "Kyu 설계심 승인 전 머지 금지")
  - fork#332 https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/332
  - storeport#519 https://github.com/CuriocityDevAi/storeport/pull/519
- 산출물
  - POS 웹 dist · `~/curiocity-live/proposals/P-1130-1718/pos` (8.1M · `index.html` 외 `_expo`·`assets`·`metadata.json`)
  - CD 웹 dist · `~/curiocity-live/proposals/P-1130-1718/cd` (1.9M · `cart.html`·`cd-sync.html`·`keypad-after.html` 등 expo-router 라우트 산출)
  - server-patch · `~/curiocity-live/proposals/P-1130-1718/server-patch.md`
- 설계심 조립 · **대기** (M0-1130-AH `assemble.mjs --proposal P-1130-1718 --pos-dist ~/curiocity-live/proposals/P-1130-1718/pos --cd-dist ~/curiocity-live/proposals/P-1130-1718/cd` 발부 뒤 키 1 전환 확인)

## 구현 목록 (R-A~R-E)

| 요구 | 처리 | 파일 |
| ---- | ---- | ---- |
| R-A — Hand over 뒤 무입력 대기 30s (매장 설정) | `handover_wait_sec` 신설(기본 30) · `DEFAULT_CD_SETTINGS`·`DisplayConfig.timers`·`CdSettings`·admin validator·CdPreviewResponse·`DisplayConfigShape.timers` 전부 반영 · 서버 lifecycle 전이는 M0/M3 몫(server-patch 3) | storeport: `apps/commerce-core/src/modules/customer_display_settings/service.ts` · `apps/commerce-core/src/api/admin/pos/customer-display/settings/_validate.ts` · `apps/commerce-core/src/admin/lib/customer-display-api.ts` · `apps/customer-display/src/lib/display-config-source.ts` |
| R-B — 마지막 입력부터 30s SKIP (매장 설정) | 기존 `keypad_timeout_sec=30` 재의미화 — 서버가 `last_digit_at` 기준으로 재는 전이는 M0/M3 몫(server-patch 3). 11-29 "자동 타이머 삭제" 뒤 대체 타이머. | storeport: 서버 코드는 대기 · 대사표만 PR 본문·server-patch 에 명시 |
| R-C — 손님 화면 비초기 상태 전부에서 POS [초기화] | `CustomerPhoneStatus.tsx` — 칩이 null 렌더되는 경우에도 `onResetDisplay` 가 있으면 reset 아이콘은 유지(비초기 상태 감지는 호출 화면 책임 유지) | fork: `components/customer-display/CustomerPhoneStatus.tsx` |
| R-C2 — Re-enter · Ask again → Ask Phone 통일 | v1.3 폴백 3곳(Ask·done Reenter·skipped Ask again) + v1.4 `CustomerFlowChip` 5곳(none Ask·confirmed Re-enter·skipped Ask again·unconfirmed Ask again·accessibilityLabel) 일괄 "Ask Phone" | fork: `components/customer-display/CustomerPhoneStatus.tsx` |
| R-D — 수기 입력 뒤 "이 번호 맞으세요?" | Order 상세 수기 입력 → `customer_flow.state='confirming'` → `ConfirmPanel` 경로 유지(서버 매핑 확인 M0/M3). 코드 변경 없음, 대사표만 server-patch 7 · PR 본문. | — |
| R-E — earned 5s 뒤 이름·포인트 가림 | `EarnedPanel` — 마운트 뒤 5s 타이머 · 초과 시 체크마크 + "Thank you" 만 남김 (`+Rp …` · `New balance` 숨김). 화면 완전 비우기는 다음 손님 카트 · 캐셔 초기화 책임(상위 unmount). | storeport: `apps/customer-display/src/components/cd-sync/EarnedPanel.tsx` |

## 보존 요소 확인

- 머지 금지 — 두 PR 모두 draft, 본문에 "Kyu 설계심 승인 전 머지 금지" 명시.
- main/master 직접 push 금지 — 두 저장소 모두 `proposal/P-1130-1718` 로만 push.
- 운영 서버/DB 접근 금지 — 수행 안 함.
- 포트 8081/8082 금지 — 수행 안 함.
- CI 대기 금지 — `gh run watch` 미사용, 결과 미대기.
- 러너 재시작 금지 — 수행 안 함.
- 단위 테스트 기존 깨지지 않게만 — `DEFAULT_CD_SETTINGS.keypad_timeout_sec`·`done_to_idle_sec`·`post_pay_link_grace_sec` 테스트 비변경(특정 값 비교), `handover_wait_sec` 신설 테스트는 승인 뒤 추가.
- e2e 금지 — 미실행.
- Kyu 폴더 직접 수정 금지 — `git worktree add` 로 각 저장소를 `~/projects/curiocity-relay-wts/{fork,storeport}-wts/P-1130-1718` 에 체크아웃 후 작업.
- 러너 폴더 쓰기 금지 — 리포트는 `~/.hub-runner/reports/m1/M1-1130-AH/report.md`, relay 저장소에는 보고 push 만.

## 비고

- "Re-enter" · "Ask again" 잔존 문자열 — CustomerPhoneStatus.tsx 본문 코드는 전부 "Ask Phone" 으로 통일, 남은 4건은 주석(개정 설명·과거 액션 참조). 삭제 대상 아님.
- fork 쪽 R-C 는 "null 칩이어도 reset 노출" 까지. 각 호출 화면에서 "손님 화면이 초기인 상태"를 감지해 `onResetDisplay={undefined}` 로 넘기는 세부 가드는 승인 뒤 M1 패치 몫(현행 코드는 `tender-*`·`success`·`checkout` 4곳이 콜백을 항상 전달 — 초기 상태에서 reset 아이콘이 보일 수 있음).
- 서버 쪽 `lifecycle.ts` / `customer-flow/transitions.ts` 의 `entering_started_at`·`last_digit_at` 기반 state 전이 코드는 담지 않음(server-patch 3에 명세). M0/M3 쪽에서 실 반영.
- 빌드 노드 모듈은 `~/projects/pos-m1/node_modules` · `~/projects/storeport/node_modules` 심볼릭 링크로 재사용(pnpm/npm install 생략 · package.json 변경 없음).

## 조립 안내

```
assemble.mjs \
  --proposal P-1130-1718 \
  --pos-dist /Users/kyu.lee/curiocity-live/proposals/P-1130-1718/pos \
  --cd-dist  /Users/kyu.lee/curiocity-live/proposals/P-1130-1718/cd
```
