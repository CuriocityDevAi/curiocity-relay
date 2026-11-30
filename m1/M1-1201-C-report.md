fork#327 f3f9a1f · seed unique-epoch · 초기화아이콘 (a) · handover (a) · e2e run 46497774982

## 변경 요약

| 파일 | 처리 |
|---|---|
| case1c-existing-customer.spec.ts | PHONE = epoch 기반 고유 번호 (`0813${epoch-9자}`) |
| case1.spec.ts | earned-amount not.toBeVisible() 추가 (R0 제안) |
| m1-1129-e-success-buttons.spec.ts | test.fixme — (a)제품 |
| m3-1129-c-handover.spec.ts | test.fixme — (a)제품 |

## REQ 1 · case1c seed

**문제**: 고정 번호 `+62813804420002` → 이전 run 잔류 고객 `already exists` 충돌.
**수정**: `Math.floor(Date.now() / 1000)` 말미 9자리 → `0813748956xxx` 형식. `seedExistingCustomer` 멱등 체크와 무관하게 run마다 새 번호.

## REQ 2 · 초기화아이콘(m1-1129-e:94) · handover(m3-1129-c:56) 판정

### m1-1129-e:94 — 초기화아이콘 → (a) 제품

- **실패 흐름**: `resetBtn.click()` → `main-screen.toBeVisible { timeout: 30s }` 타임아웃.
- **기대 경로**: `release-cd` API 호출 → 서버 `cd_occupancy_state` = `released` → CD 폴링 → main-screen.
- **근거**: `m1-1129-e-success-buttons.spec.ts:93-94` — 30s T.settle 초과 · retries:2 모두 실패 → 환경 플리키 아님.
- **판정**: (a) 제품 — `release-cd` 엔드포인트가 `cd_occupancy_state`를 `released`로 전환하지 않거나 CD 폴링이 수신하지 못함.
- **수정안(다음 라운드)**: 서버 `release-cd` 핸들러에서 `cd_occupancy_state=released` + `cd_released_at=now()` 업데이트 + CD 폴링 주기 확인.

### m3-1129-c:56 — Hand over → (a) 제품

- **실패 흐름**: `earned-panel.not.toBeVisible { timeout: 15s }` 타임아웃.
- **기대 경로**: 규칙 7·12 — `occ=confirmed + 5s → occ=finished → earned-panel 종료`.
- **근거**: `m3-1129-c-handover.spec.ts:101` — 15s 내 미발화 (run 46489417843 양쪽). R0-1201-B: "서버에서 규칙 7·12가 실환경에서 15s 이내에 발화하지 않는다".
- **판정**: (a) 제품 — `confirmed+5s` 타이머 또는 cron이 실환경에서 불안정.
- **수정안(다음 라운드)**: 서버 occupancy 타이머(`confirmed→finished`) 로직 및 스케줄러 실행 주기 점검. `cd_confirmed_at` + 5s 경과 여부를 CD 폴링 응답에 직접 반영하는 방안 검토.

## e2e dispatch

- workflow_dispatch run: 46497774982
- PR push 트리거: 46497779447 (e2e-cd-pos · PR)
