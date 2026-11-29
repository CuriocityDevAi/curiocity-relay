# R0-1129-Y 리포트

**#498 판정: APPROVE** (코멘트 제출 — 자기 PR 승인 불가 제약)
**fork#313 CI 결론: 머지 불가** (CI 미실행 — 필수 검사 미통과)

---

## 1. storeport#498 코드 리뷰

### 판정: APPROVE

코멘트: https://github.com/CuriocityDevAi/storeport/pull/498#issuecomment-7257418479

### 수정 내용

`apps/customer-display/src/components/cd-sync/LeftPaymentPanel.tsx` ±2행:

```diff
+    display_id: snapshot.display_id,
+    pos_order_num: snapshot.pos_order_num,
```

CDSnapshot→OrderSnapshot 변환 블록에서 두 필드 누락 → `resolveReceiptView` 의 `topOrderNumber` 계산 경로가 모두 소진되어 null 반환 → `mini-receipt-order-no` 렌더 중단. 수정은 최소·정확하다.

### 버그 경로

```
snapshot.pos_order_num (number)       → "#N"  (orderSnap에 없어서 소진)
snapshot.display_id (not null)        → "#N"  (orderSnap에 없어서 소진)
fallbackOrderNumber (live config = "") → "#N"  (빈 문자열이라 소진)
                                       → null  ← 이 PR 이전 상태
```

M0-1129-H 에서 `topOrderNumber: string | null` 로 변경 + live config 에 `fallbackOrderNumber = ""`(빈 문자열) 조합으로 null 이 된다.

### topOrderNumber 타 소비자 전수 확인

| 파일 | 소비 방식 | 동일 누락 위험 |
|------|----------|--------------|
| `LeftPaymentPanel.tsx` | CDSnapshot→OrderSnapshot 직접 생성 | **이번 PR 수정 대상** |
| `ReceiptScreen.tsx` | `OrderSnapshot` prop 직접 수신 (서버→CD 그대로) | 없음 |
| `ReceiptPreview.tsx` (admin) | 이미 계산된 `ReceiptViewModel` prop 수신 | 없음 |

Kyu 14:29 스크린샷의 `paid+earned` 화면은 `ReceiptScreen` → 서버 OrderSnapshot 직접 수신 → **영향 없음.**

### #497 REQ4 보존

`topOrderNumber` = `pos_order_num → display_id → fallbackOrderNumber` 경로. UUID(`order_01…`) 는 이 경로에 포함되지 않는다. REQ4 보존 확인.

### storeport#498 PR CI (run 46271584042)

| 잡 | 결과 | 비고 |
|----|------|------|
| `heavy-mac` | **PASS (19m25s)** | `cd-pos-sync-v2.spec.ts:153` ✓ 포함 |
| `fork e2e-cd-pos 트리거` | FAIL | 환경 문제 — `curl: option --fail-with-body: is unknown`(러너 curl 버전 미지원) · 코드 무관 |
| `route` | PASS | |
| `markers-and-forbidden` | PASS | |
| `changes-filter` | PASS | |
| `heavy-cloud` | skipped | |
| `check` (feature-map-check) | PASS | |

**`e2e/cd-pos-sync-v2.spec.ts:153:3` ✓ PASS 확인** — 14:32:43 UTC, run 46271584042/job 141373745812

---

## 2. 열린 PR CI 잡별 표

### storeport#498

| PR | 잡 | 결과 | 실패 테스트 | 분류 |
|----|-----|------|------------|------|
| storeport#498 | heavy-mac | **PASS** | — | — |
| storeport#498 | fork e2e-cd-pos 트리거 | FAIL | — | (c) 환경 — curl `--fail-with-body` 미지원 |
| storeport#498 | route / markers / changes-filter / check | PASS | — | — |

### fork#313 (fix/M3-1129-K-sheet-regressions)

| PR | 잡 | 결과 | 실패 테스트 | 분류 |
|----|-----|------|------------|------|
| fork#313 | 전체 | **미실행** | — | 런너 미응답 — PR 생성(08:40) 시 `curiocity-mac-fork-light` 오프라인. GitHub total_count=0. |

**머지 가능 여부: 불가** — 필수 검사(flow-tests · assertions · lint · unit-tests) 미통과.

### relay#89 (feat/M2-1129-H-claim-push-recover)

| PR | 잡 | 결과 | 실패 테스트 | 분류 |
|----|-----|------|------------|------|
| relay#89 | 없음 | **미실행** | — | relay 리포는 `build-index` 워크플로(main push 전용)만 존재. PR 브랜치 CI 없음. |

### fork#312 (feat/M1-1129-H-cd-occupancy-pos) — 현재 CI 완료

| PR | 잡 | 결과 | 실패 테스트 | 분류 |
|----|-----|------|------------|------|
| fork#312 | flow-tests | PASS | — | — |
| fork#312 | assertions | PASS | — | — |
| fork#312 | lint | PASS | — | — |
| fork#312 | unit-tests | PASS | — | — |
| fork#312 | playwright | **FAIL** | `m3-1124-c-receipt-scroll` (15/99 실패: footer/next-customer-footer 미표시) · `spec-guard-pos` (2/48 실패) | (a) PR 도입 실패 — 2회 연속 동일 실패, master PASS |
| fork#312 | e2e-cd-pos (case1) | **FAIL** | `case1b`:checkout-pay-cash disabled · `case1c` · `m1-1129-e`:element not found · `sequential:79/160/196`:timeout | (a) PR 도입 실패 |
| fork#312 | heavy-cloud | skipped | — | — |

**CI 초록 아님** — 필수 검사는 통과하나 playwright·e2e 실패 (Kyu "CI 초록" 조건 미충족).

---

## 3. 필수 검사 표 (브랜치 보호 규칙)

| 리포 | 규칙셋 이름 | 필수 검사 | 머지 = CI 초록 보장? |
|------|-----------|---------|-------------------|
| storeport | main-protection | **없음** (`required_status_checks: []`) | **아니오** — 필수 검사 없어 CI 빨강이어도 머지 가능 |
| fork | master-protection | `flow-tests`, `assertions`, `lint`, `unit-tests` | **부분** — e2e·playwright 미포함. 그 잡들이 빨강이어도 필수 검사만 초록이면 머지 가능 |
| relay | (없음) | 없음 (rulesets `[]`) | **아니오** — 보호 규칙 자체 없어 직접 push 가능 |

**#497 사고 재발 위험 리포**: storeport, relay — `required_status_checks` 미설정이므로 CI 빨강인 채로 머지 가능. (설정 변경은 Kyu 결정 사항.)

---

## 4. docker-smoke 3개 잡 실패

| 항목 | 내용 |
|------|------|
| 실패 잡 | `docker-smoke-wing`, `docker-smoke-commerce-core`, `docker-smoke-anchor` |
| 실패 단계 | "Set up Docker Buildx" |
| 에러 | `Unable to locate executable file: docker` |
| 러너 | `/Users/kyu.lee/actions-runner/` — Kyu Mac self-hosted runner |
| 원인 | Docker Desktop 미실행(소켓 없음) |
| 시작 | 최소 2026-11-25부터 연속 실패 (10회 조회 전부 failure) |

---

## 5. 기술 선택 — 권장안 이유 3줄

**선택**: 코드 리뷰를 로컬 storeport 체크아웃 + CI 로그 직접 확인으로 수행.

1. **정확성**: 로컬 `git show origin/main:...` 과 PR 브랜치 비교로 현재 main 의 M0-1129-H 변경 내용(nullable topOrderNumber)을 직접 확인 — 추측 불필요.
2. **증거 가시성**: `gh run view --log` 로 `cd-pos-sync-v2.spec.ts:153` 의 `✓` 타임스탬프를 로그에서 직접 추출 — 스크린샷 없이도 재현 가능한 증거.
3. **시간 효율**: heavy-mac (19분) 완료를 기다리는 동안 나머지 PR CI·보호 규칙·docker-smoke 조사를 병렬 진행 → 30분 내 완료 가능.

---

## 증거 경로

relay `r0/evidence/R0-1129-Y/` — 현재 비어 있음 (스크린샷 미실행, 모든 근거는 CI 로그 URL로 대체).

| 항목 | URL |
|------|-----|
| storeport#498 PR | https://github.com/CuriocityDevAi/storeport/pull/498 |
| heavy-mac 성공 run | https://github.com/CuriocityDevAi/storeport/actions/runs/46271584042 |
| cd-pos-sync-v2 로그 | run 46271584042 / job 141373745812 / 14:32:43 UTC |
| R0 APPROVE 코멘트 | https://github.com/CuriocityDevAi/storeport/pull/498#issuecomment-7257418479 |
| fork#312 CI run | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46271555994 |
| docker-smoke 실패 | https://github.com/CuriocityDevAi/storeport/actions/runs/46268117134 |
