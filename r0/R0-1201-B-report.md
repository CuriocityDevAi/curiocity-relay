fork#327 수정 요청 · 남은 빨강 m3-1129-c-handover.spec.ts:56 · m1-1129-e-success-buttons.spec.ts:56 · case1c-existing-customer.spec.ts:47(seed) · fork#325 머지 가능

## 작업 요약

PR 코멘트 COMMENT 제출 (동계정 CuriocityDevAi — APPROVE/REQUEST_CHANGES 불가).

---

## diff 분석 (REQ 1)

변경 파일 4개 모두 `e2e/cd-pos/` 테스트 파일. 프로덕션 코드 변경 0.

| 변경 | 설계 일치 | 평가 |
|------|----------|------|
| case1 earned-amount 어설션 제거 | v1.1 "0 금지"와 일치 | 허용. 단 `not.toBeVisible` 추가가 더 강한 보호 |
| case1c step 9 반전 (toBeVisible→not.toBeVisible) | 규칙 7·12 반영 | 방향 맞음 |
| case1c waitForTimeout(150) 제거 | 고정 대기→상태 기반 | 개선 |
| case1c retries:2 추가 | — | 허용 (seed failure에는 도움 안 됨) |
| m3-1129-c not.toBeVisible 추가 | 규칙 7·12 반영 | 방향 맞음, 서버 미작동으로 여전히 빨강 |
| sequential 3-5 test.fixme | R-A 승인 대기 | 올바른 처리 |

---

## CI 건별 색 (REQ 2)

### run 46489410218 (pre-push)

| spec:line | 색 | 비고 |
|-----------|-----|------|
| case1:59 | ✓ | |
| case1b:47 | ✘ | locator.click timeout (환경 플리키) |
| case1c:47 | ✘ | line 150 earned-panel.toBeVisible 실패 (earned-panel 이미 사라짐) + seed already exists |
| m1-1129-e:56 | ✘ | main-screen.toBeVisible timeout line 94 |
| m3-1129-c:56 | ✘ | 41s timeout (Hand over 후 main-screen 미전환) |
| sequential:85 | - | fixme 스킵 |

### run 46489417843 (post-push 4e50909 · #327 latest)

| spec:line | 색 | #327 관련 | 비고 |
|-----------|-----|-----------|------|
| case1:59 | ✓ | 있음 | earned-amount 제거 후 PASS |
| case1b:47 | ✓ | 없음 | 환경 플리키 → 이번엔 PASS |
| case1c:47 | ✘ | 있음(간접) | seed "already exists" (이전 run 잔류 고객 +62813804420002) |
| m1-1129-e:56 | ✘ | 없음 | main-screen.toBeVisible timeout line 94 — 서버 CD 행동 문제 |
| m3-1129-c:56 | ✘ | **있음** | earned-panel.not.toBeVisible 타임아웃(15s) — 서버 규칙 7·12 미작동 |
| sequential:85 | - | 있음 | fixme 스킵 (정상) |

### m3-1129-c:56 상세

- **#327 전**: earned-panel 등장 즉시 Hand over(occ=confirmed) → main-screen 미전환 → 41s 실패
- **#327 후**: earned-panel.not.toBeVisible { timeout:15s } 타임아웃 → 41s 실패
- 서버에서 confirmed+5s → occ=finished(earned-panel 종료) 전환이 15s 내 발화하지 않음
- 방향은 맞으나 서버 행동 미확인 상태로 머지하면 m3-1129-c:56 영구 빨강

---

## fork#325 머지 가능 여부 (REQ 3)

**가능.**

남은 빨강 3건:
- case1c:47 → DB seed 환경 문제 → #325 testID 추가와 무관
- m1-1129-e:56 → main-screen.toBeVisible timeout(line 94) — 버튼(`hand-over`) 클릭은 성공, CD 전환 실패 → #325 testID 추가와 무관
- m3-1129-c:56 → earned-panel 종료 서버 문제 → #325 무관

#325(동작 변경 없음, testID 6개 추가)는 현재 빨강과 인과관계 없다. 머지 후 e2e 색 변화 없음.

---

## 결론

- **fork#327**: 수정 요청 — m3-1129-c:56의 `earned-panel.not.toBeVisible` 어설션이 서버 미작동으로 여전히 빨강. `test.fixme` 추가(서버 fix 대기) 또는 T.settle 증가 + 서버 타이밍 조사 필요.
- **fork#325**: 머지 가능.
