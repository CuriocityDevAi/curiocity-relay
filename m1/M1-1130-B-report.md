storeport#508 REQUEST_CHANGES · storeport#509 REQUEST_CHANGES · fork#316 APPROVE(오류 재현 X)

---

## A — storeport#508 (번호 이어쓰기)

### REQ 1 — 이어쓰기 6칸 표

M0 Playwright e2e 9/9 pass 로그 기반. M1 실 브라우저 미실행 → 핵심 항목 미검증.

| 경로 | ①5자리까지 멈춘 경우 | ②전체 번호 OK 후 Yes 없는 경우 |
|---|---|---|
| (a) Re-enter(확정 후) | `08\|12-345` 채워짐 (Playwright O) | `08\|12-3456-7890` 채워짐 (Playwright O) |
| (b) Ask again | `08\|12-345` 채워짐 (Playwright O) | `08\|12-3456-7890` 채워짐 (Playwright O) |
| (c) Enter phone number | `08\|12-345` 채워짐 (Playwright O) | `08\|12-3456-7890` 채워짐 (Playwright O) |

**확정 전 Re-enter**: 불가능 — Re-enter 액션은 confirmed→entering 전환만 존재. 미확정(entering) 상태에서 Re-enter 버튼 없음.

**확정 후 Re-enter**: orchestrator.ts:193-200 isReenter 분기에서 phone_partial=null 리셋 → 재진입 시 빈 입력(의도: 새 번호 입력). PR diff 직접 확인.

### REQ 2 — 지워져야 하는 경우

| 사건 | 처리 | 근거 |
|---|---|---|
| 다음 주문/손님 | snapshot.id 교체 → initialDigits=null | service.ts:1240, 1718 (코드 직접 확인) |
| 캐셔 초기화 아이콘 | reset action → orchestrator.ts:339 phone_partial=null | 코드 직접 확인 |
| 번호 확정 (Yes) | submit_phone → confirmed → partial 흐름 멈춤 | M0 보고 + 코드 |
| 다음 주문 Playwright | REQ2 1/1 pass (빈 입력) | M0 Playwright 로그 |

### REQ 3 — CI 잡별 표 (#508)

| 잡 | 상태 | 시간 |
|---|---|---|
| route | pass | 16s |
| markers-and-forbidden | pass | 23s |
| changes-filter | pass | 20s |
| check | pass | 30s |
| heavy-mac-cd | pass | 2m30s |
| **heavy-mac-pos** | **pending** | — |
| fork e2e-cd-pos 트리거 | pass | 16s |
| heavy-cloud | skipping | — |

마이그레이션: 없음 (apps/customer-display + apps/commerce-core/src/api 만).

### #508 판정: REQUEST_CHANGES

블로커 1: heavy-mac-pos pending → 필수 CI 미완료.  
블로커 2: A-1 실 브라우저 미검증 (핵심 항목 — 착지 보고 규칙 "직접 못 본 항목이 핵심이면 APPROVE 금지").

---

## B — storeport#509 (자동 Skipped 제거)

### REQ 4 — 60초 타이머 테스트

M0 Playwright (가짜 타이머 clockForward 60s) 3/3 pass 로그 확인. M1 실 브라우저 미실행 → B-4 미검증.

코드 레벨 직접 확인:
- `KeypadPanel.tsx` (origin/feat/M0-1130-B-cd-skip-timer `git show`): `SKIP_TIMEOUT_MS` / `timerRef` / `resetTimer` / `setTimeout → onSkip` / `useEffect([resetKey])` / `useEffect([digits])` / `resetKey prop` **전부 없음** → 출력 0건 확인.
- `onSkip` prop(수동 Skip 버튼 용) line 39 유지 ✓

다른 화면 자동 넘김 grep 표:

| 위치 | 효과 | 이 PR 조치 |
|---|---|---|
| KeypadScreen/KeypadAfterScreen | 20s+30s computeCountdown+onTimeout | 이미 비활성 (keypadTimeoutSec=0 · keypad-countdown.ts:45 early return) — git show 직접 확인 |
| SkippedPanel 5초 (SKIPPED_DISMISS_MS=5000) | Skipped → 영수증+Enter phone | **유지** (정본 규칙) — app/index.tsx:439 직접 확인 |
| EarnedPanel 5초 (receiptTimerRef) | Points earned → 다음 손님 | **유지** (정본 규칙) — app/index.tsx:468 직접 확인 |
| ConfirmPanel 20s | 자동 skip | M0-1129-H 에서 이미 삭제 — M0 보고 |

결제 전·후 두 단계: M0 Playwright 양쪽 pass (결제 전 `payment_phase=building` · 결제 후 `paid`).

### REQ 5 — CI 잡별 표 (#509) + #508 충돌·머지 순서

| 잡 | 상태 | 시간 |
|---|---|---|
| route | pass | 19s |
| markers-and-forbidden | pass | 24s |
| changes-filter | pass | 18s |
| check | pass | 27s |
| heavy-mac-cd | **pass** | 2m23s |
| heavy-mac-pos | **pass** | 14m36s |
| fork e2e-cd-pos 트리거 | pass | 15s |
| heavy-cloud | skipping | — |

**#508 과 같은 줄 충돌**: 없음.
- #508: KeypadPanel.tsx props/useState/normalize 추가 (타이머 로직 안 건드림)
- #509: KeypadPanel.tsx 타이머 상수/ref/effect 제거 (initialDigits 쪽 안 건드림)
- 양쪽 모두 origin/main `6706d16d` 에서 직접 분기 → merge 시 자연 통합 (M0 보고 확인)

**머지 순서 제안**: #509 → #508 (이유: #509 CI 완료 · #508 heavy-mac-pos 대기 중 → 준비된 쪽 먼저. 순서 반대도 충돌 없음).

### #509 판정: REQUEST_CHANGES

블로커: B-4 실 브라우저 미검증 (핵심 항목).  
코드 레벨로는 타이머 완전 제거 직접 확인했으나 "직접 못 본 항목이면 APPROVE 금지" 규칙 적용.

---

## C — fork#316 (POS 빈 글자 오류)

### REQ 6 — diff 줄 단위 확인

| 파일:줄 | 수정 전 | 수정 후 | 숫자 0 사라짐 여부 |
|---|---|---|---|
| `sell.tsx:186` | `{thumbnail && <Image>}` | `{!!thumbnail && <Image>}` | 없음 (thumbnail=URL 문자열) |
| `_layout.tsx:76,81,84` | `{...&&isSetupComplete && <C>}` | ternary | 없음 (boolean 체인) |
| `_layout.tsx:163` | `guard={...&&settings.isSuccess&&...}` | `guard={!!(…)}` | 없음 (boolean 강제 변환) |
| `checkout/[draftOrderId].tsx:43` | `{thumbnail && <Image>}` | `{!!thumbnail && <Image>}` | 없음 |
| `SellTopBar.tsx:39,44` | `{isOpen && <C>}` | ternary | 없음 (isOpen=boolean) |
| `CartPanel.tsx:128` | `{thumbnail && <Image>}` | `{!!thumbnail && <Image>}` | 없음 |
| `CartPanel.tsx:132` | `{...length > 0 && …}` | ternary | 없음 (length>0=boolean) |
| `CartPanel.tsx:225` | `{item.campaign && …}` | ternary | 없음 (객체/null) |
| `CartPanel.tsx:710` | `{(A>0\|\|B\|\|C) && <Spinner>}` | ternary | 없음 (비교식=boolean) |

결론: 순수 `!!`/삼항 정리. 의미 변화 없음. 숫자 0이 사라지는 부분 없음 ✓.

### REQ 7 — 재현 시도

실 브라우저(localhost:8081 · Chrome) 미실행 — 미재현.

코드 분석: `CustomerPhoneStatus` (fork#316 미수정) 내 `prefix`/`partial`/`masked` 빈 문자열 경로를 소스로 추적했으나 string+expression 혼합 패턴 미발견. 실기 조건(SSE/polling 타이밍) 재현 환경 미구축 → 재현 불가.

### REQ 8 — CI 잡별 표 (#316) + 충돌 파일 표

| 잡 | 상태 | 시간 |
|---|---|---|
| route (workflow 1) | pass | 27s |
| lint | pass | 48s |
| route (workflow 2) | pass | 34s |
| unit-tests | pass | 44s |
| assertions | pass | 1m15s |
| flow-tests | pass | 36s |
| playwright | pass | 7m5s |
| heavy-cloud | skipping | — |

충돌 파일 표:

| 대상 PR | #316 과 겹치는 파일 | 실제 충돌 가능성 |
|---|---|---|
| #312 (CD 점유 P3+P4) | `app/(tabs)/sell.tsx`, `app/checkout/[draftOrderId].tsx` | 낮음 (#316=1줄 thumbnail 수정 · mergeable_state:clean 확인) |
| #315 (번호 칩 가림+dots) | 없음 | — |
| #318 (QRIS CD signal) | 없음 | — |
| #319 (QRIS 폴링 1s) | 없음 | — |
| #320 (영수증 pos_order_num) | 없음 | — |

#312 머지 전에 #316 먼저 머지 권장 (충돌 위험 선제 차단).

### #316 판정: APPROVE (오류 재현 X)

CI 전체 pass. diff 순수 lint 정리 확인. 의미 변화 없음. 충돌 없음.  
자체 PR APPROVE API 제한으로 COMMENT 형식으로 판정 게시.

---

## 미검증 사항 요약

| 항목 | 사유 | 영향 |
|---|---|---|
| A-1 실 브라우저 6칸 표 + 스크린샷 | M1 환경에서 storeport CD dev server 미구동 | #508 APPROVE 불가 |
| B-4 실 브라우저 60초 타이머 | 동일 | #509 APPROVE 불가 |
| C REQ7 오류 재현 | 실기 조건 (SSE 타이밍 · 운영 CD 페어링) 미구성 | APPROVE 미영향 (미재현=허용) |
