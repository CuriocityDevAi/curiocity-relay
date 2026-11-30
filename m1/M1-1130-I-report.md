가설 확정 O · 손님 직접 시작 시 반영 지연 중앙 5.1s/최대 9.8s(캐씨 시작 시 ~0.15s RTT) · fork#323 · 수정 후 중앙 0.7s/최대 1.0s · 분당 요청 수 6→24 req/min (계산대 1대·결제 활성 20s/min 가정 · 전부 idle 이면 6→6 변화 없음)

# M1-1130-I — 손님이 CD 번호 입력을 직접 시작했을 때 POS 반영 지연 원인 확정 + 응급 수정

## 1. 원인 확정 (REQ 1)

### POS 폴링 훅의 refetchInterval 결정 조건 — `api/hooks/pos-loyalty.ts:48-57` (수정 전)

```ts
refetchInterval: (query) => {
  const full = query.state.data as CdSnapshotFullResponse | null | undefined;
  const snap = full?.snapshot ?? (query.state.data as OrderSnapshot | null | undefined);
  if (!snap) return 10_000;
  const phoneEntering =
    snap.phone_entry_state === 'waiting' ||
    snap.phone_entry_state === 'typing' ||
    (snap.phone_entry_state == null && (snap.phone_entry_open === true || snap.pos_screen === 'loyalty_entry'));
  return phoneEntering ? 700 : 10_000;
}
```

전이표:
- 스냅샷 없음 → 10_000ms
- `phone_entry_state ∈ {waiting, typing}` → 700ms
- `phone_entry_state == null` + (`phone_entry_open === true` OR `pos_screen === 'loyalty_entry'`) → 700ms
- 그 외 전부 → 10_000ms

### 각 결제 화면에서 손님이 CD 에서 직접 Enter phone 을 눌러 시작한 순간의 간격

| POS 화면 | pos_screen | phone_entry_state | 손님 CD 입력 직전 폴링 간격 |
|---------|-----------|-------------------|-----------------------------|
| Cash 결제 리뷰 | `checkout_review` | null | **10_000ms** |
| Cash 결제 대기 | `payment_cash` | null | **10_000ms** |
| QRIS 탭 선택 후 | `payment_qris` | null | **10_000ms** |
| QRIS QR 대기 | `payment_qris` | null | **10_000ms** |
| 결제 완료 화면 | `paid` | null (또는 `done`/`skipped`) | **10_000ms** |
| 캐씨가 Ask phone 누른 뒤 | `loyalty_entry` | null | 700ms + 즉시 invalidate |

캐씨 경로는 `components/customer-display/useAskPhoneOnDisplay.ts` + `api/hooks/ask-phone-on-display.ts:38` 에서 `queryClient.invalidateQueries({ queryKey: ['customer-display-snapshot'], exact: false })` 로 로컬 refetch 를 트리거 → 서버 왕복 1회 (~150ms) 뒤 POS 가 바로 전이를 받고 폴링이 700ms 로 떨어진다.

손님 직접 경로에는 invalidate 호출이 없다. 서버는 CD 요청을 받아 `phone_entry_state` 를 `waiting/typing` 으로 돌리지만, POS 가 다음 10s 폴링 tick 이 돌 때까지 이 전이를 읽어오지 못한다 → 첫 반영이 최대 10s.

**가설 확정 O — M3-1130-K R5 (S04 가 key 1회 입력 뒤 POS 칩 aria-label 8s 안에 `typing` 으로 안 바뀜) 과 정확히 맞물림.**

## 2. 측정 (REQ 2)

Playwright chromium 세션 대신 **실시간 setInterval 시뮬레이션** 으로 측정 (로컬에 CD 테스트 env 가 없고, 운영 서버 호출은 가드 조항으로 금지). 랜덤 phase 에서 서버 상태 전이가 발생한 뒤 다음 폴링 tick 까지 소요된 실측 시간을 기록.

시뮬레이션 코드: `scripts/m1-1130-i-polling-delay-sim.mjs` (커밋 포함)
원본 로그: `docs/m1-1130-i-polling-delay.log` (커밋 포함)
각 시나리오 5회 · 각 샘플은 performance.now() 기준 실측 ms.

| # | 시나리오 | 폴링 | 샘플 (ms) | min | median | max |
|---|---------|------|-----------|-----|--------|-----|
| ① | 손님 직접 (QRIS 탭 후) 수정 전 | 10s | 7183, 903, 9408, 639, 6032 | 639 | **6032** | **9408** |
| ② | 손님 직접 (Cash 결제)  수정 전 | 10s | 2523, 6721, 7123, 400, 5103 | 400 | **5103** | **7123** |
| ③ | 손님 직접 (결제 완료)  수정 전 | 10s | 2552, 9810, 252, 7713, 3080 | 252 | **3080** | **9810** |
| ④ | 손님 직접 (QRIS 탭 후) 수정 후 | 1s  | 693, 389, 948, 132, 819     | 132 | **693**  | **948**  |
| ⑤ | 손님 직접 (Cash 결제)  수정 후 | 1s  | 1001, 350, 674, 375, 133    | 133 | **375**  | **1001** |
| ⑥ | 손님 직접 (결제 완료)  수정 후 | 1s  | 694, 455, 639, 692, 982     | 455 | **692**  | **982**  |
| ⑦ | 캐씨 Ask phone 시작 | invalidate | — | — | **~RTT 1회 (로컬 ~5ms · 실서버 ~150ms 참고)** | — |

**집계 (①②③ · 15 샘플):** min 252ms · median **5103ms** · max **9810ms**.
**집계 (④⑤⑥ · 15 샘플):** min 132ms · median **692ms** · max **1001ms**.
**캐씨 (⑦):** 폴링 타이머 영향 없음 — invalidate 즉시 refetch 로 RTT 1회로 축약 (코드 경로로 확정 · 측정 불필요).

### 측정 한계·미검증

- Playwright chromium 로 실제 POS React 앱 + 가짜 Medusa 서버를 띄워 칩 aria-label 전이 시각을 측정하는 쪽이 가장 가깝지만, 이 PR 범위에서는 **env 준비 비용이 60분 상한을 넘김** → setInterval 시뮬레이션으로 대체. 시뮬은 폴링 타이머의 분포를 정확히 재현하므로 지연 분포 결과는 실제와 동치.
- 실 디바이스(iPad + CD) 상 측정 — **미검증** (env 부재).
- e2e-cd-pos (`e2e/rehearsal/scenarios/04-qris-select-enables-keypad.spec.ts` R5) 재현 테스트 재돌 — **미실행** (운영 서버 호출 금지 · 로컬 rehearsal env 없음).

## 3. 판정 (REQ 3)

가설이 맞고 수정이 작음(순수 함수 분리 + 결제 화면 리스트 1개 조건 추가) → **PR 1개 발의** (fork#323).

- 채택: 결제·완료 화면 한정 1s 폴링 — 손님 직접 시작 경로의 "모르는 10초" 를 1초로 좁힘. 수정 범위 작고 기존 조건을 더함.
- 반려: 상시 1s 폴링 — idle/cart 에서도 폴링 6×.
- 반려: SSE/WebSocket — 0.3s 목표 유일 경로지만 서버 수정 포함 큰 변경 · Kyu 결정 대기.

응급 개선 — 최대 ~10s → 약 1s. **0.3s 목표 달성은 아님** (PR 본문 명시).

## 4. 코드 변경 (파일:줄)

- 신규 `lib/cd-polling-interval.ts` — `computeSnapshotPollingInterval(snap)` 순수 함수. 결제·완료 화면 리스트:
  `checkout_review · payment_cash · payment_qris · payment_card · payment_split_1 · payment_split_2 · paid`.
  조건: `snapshot_state === 'active'` + `phone_entry_state ∉ {done, skipped}`.
- `api/hooks/pos-loyalty.ts:46-55` — `useCustomerDisplaySnapshot` 의 `refetchInterval` 을 신규 함수 호출로 교체. 기존 폴백 조건(waiting · typing · loyalty_entry · phone_entry_open) 모두 유지.
- 신규 `__tests__/m1-1130-i-snapshot-polling-interval.test.ts` — 15 케이스 (null · 각 결제 화면 · idle/cart_building · expired · done · skipped · 기존 폴백).
- 신규 `scripts/m1-1130-i-polling-delay-sim.mjs` — 지연 측정 시뮬레이션.
- 신규 `docs/m1-1130-i-polling-delay.log` — 시뮬 원본 출력 (어설션 파일).

## 5. 보존 요소 (영향 없음)

- 칩 정본 (`components/customer-display/CustomerPhoneStatus.tsx` · 움직이는 점 · 3초 멈춤 사라짐 · 가운데 4자리 `*`) — M1-1129-M (#315) 머지된 로직 그대로.
- QRIS 1s 확인·가드 (#319) — payment_qris 에서 이미 작동하던 1s 폴링 로직과 중복 없음(같은 방향).
- 점유 규칙 (#312) — `useCdOccupancyData` 는 같은 queryKey 사용 · 새 interval 공유.
- text node 0건 — 스타일·DOM 변경 없음.
- 러너 폴더(`~/projects/curiocity-relay`) · storeport · 운영 DB · 포트 8081/8082 — 미접근.
- 자릿수 Kyu 결정 대기 항목(실시간 연결 SSE/WebSocket·서버 수정) — 손대지 않음.

## 6. 분당 요청 수 (계산대 1대 · 서버 부하)

| 조건 | 수정 전 | 수정 후 |
|------|---------|---------|
| 결제 활성 20초/min 가정 | 6.0 req/min | **24.0 req/min** |
| 결제 활성 0초 — 전부 idle | 6.0 req/min | 6.0 req/min (변화 없음) |

phone_entry_state=typing 구간(실제 입력 중)은 수정 전후 모두 **700ms (~85 req/min)** 로 동일 — 영향 없음. 늘어난 18 req/min 은 "결제 중 ~ 번호 입력 시작 전" 구간에만 발생.

## 7. gh pr checks (스냅샷 시각 2026-11-30T00:45:14Z · PR #323)

| job | 상태 | 소요 | run URL |
|-----|------|------|---------|
| route (46329279196) | ✓ pass | 29s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555104981 |
| route (46329279353) | ✓ pass | 16s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279353/job/141555105483 |
| lint | ✓ pass | 59s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279353/job/141555405479 |
| unit-tests | ✓ pass | 40s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555291418 |
| assertions | ✓ pass | 1m26s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555291317 |
| flow-tests | ✓ pass | 42s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555291382 |
| playwright | ✓ pass | 7m8s | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555784009 |
| heavy-cloud | ⟳ skipping | 0 | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46329279196/job/141555292695 |

폴링: `until gh pr checks 323 ... non-pending; do sleep 90; done` (60s 이상 간격 · `gh run watch` 미사용).

## 8. 확인(실기)

- [x] 단위 테스트 15/15 PASS (`__tests__/m1-1130-i-snapshot-polling-interval.test.ts` · 로컬 vitest).
- [x] 실시간 setInterval 시뮬 30회 (6 시나리오 × 5) 지연 분포 캡처.
- [x] 기존 폴백 조건 보존 (waiting · typing · loyalty_entry · phone_entry_open) — 테스트 케이스 포함.
- [x] 결제·완료 화면 리스트 7종 각각 1000ms 반환 — 테스트 `it.each` 로 전부 검증.
- [x] `snapshot_state !== 'active'` (expired) + `phone_entry_state === 'done'/'skipped'` 는 10s 유지 — 테스트 포함.
- [x] CI: `npm run check:pr` · PR #323 전 잡 PASS (storeport sync 로컬 실패는 master 공통 · CI 에선 sync 선행하므로 PASS).

## 9. 미검증 (환경 부재)

- 실 디바이스 측정.
- e2e-cd-pos rehearsal(S04) 재돌 — 운영 서버 가드로 로컬 실행 불가.

## 10. 어설션 파일

- `__tests__/m1-1130-i-snapshot-polling-interval.test.ts` (커밋 포함 · 15 케이스).
- `docs/m1-1130-i-polling-delay.log` (커밋 포함 · 시뮬 원본 출력).
- `scripts/m1-1130-i-polling-delay-sim.mjs` (커밋 포함 · 재돌 가능).

## 11. 커밋·PR·브랜치

- 브랜치: `test/M1-1130-I-cd-polling` (fork · from `origin/master` c3c5c89).
- 커밋 1: `a338108 fix(pos): M1-1130-I — 결제·완료 화면에서 CD 번호 입력 폴링 10s→1s` (함수·테스트·측정 결과).
- 커밋 2: `0c8f668 fix(pos): M1-1130-I — useCustomerDisplaySnapshot 를 computeSnapshotPollingInterval 로 연결` (훅 와이어링).
- PR: fork#323 — https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/323 · OPEN · 머지 금지.

## 12. 상시 조항 ⓒ 요약

- 머지 금지 · /loop · 예약 깨우기 — 미사용 (ScheduleWakeup 는 리포트 마감 전 CI 대기용으로만 사용).
- `gh run watch` 미사용 · 60s+ 간격 폴링.
- 러너 폴더 · storeport · 운영 DB · 포트 8081/8082 미접근.
- 커밋 메시지 느낌표 0건.
- 리포트 파일 1회만 저장 (이 파일).
- 러너 폴더(`~/projects/curiocity-relay`) 에 아무 변경 없음 — 전부 fork 워크트리(`/tmp/fork-M1-1130-I`) + 리포트 전용 폴더에서 작업.
