fork#322 REQUEST_CHANGES · rehearse.sh 끝까지 실행 O(run 46328802395 · ~305s) · 적립액 > 0 화면 X · 서로 취소 위험 △(pending 취소)

# R0-1130-K 리포트

## 판정

REQUEST_CHANGES — earned-amount > 0 미노출 (case1 · case1c 2건 FAIL). rehearse.sh 자체는 끝까지 정상 실행됨.

---

## 1. rehearse.sh 직접 실행

- 워크트리: `/Users/kyu.lee/curiocity-live/fork-wts/M2-1130-G`
- 명령: `bash scripts/rehearse.sh` (scope=base · reps=1)
- run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46328802395
- conclusion: `failure`
- 소요: ~305s (5회 60s polling)

### 결과표 (전문)

```
# rehearse.sh · 2026-11-30T...
- scope=base / reps=1 / fork=feat/M2-1130-G-rehearse / storeport=main / mutation=false

### iter 1 · run 46328802395 · conclusion=failure

| 결과   | 테스트                                              |
| :----- | :-------------------------------------------------- |
| FAILED | Case 1 · earned-amount 미노출                       |
| FAILED | Case 1c · 기존 손님 earned-amount 미노출            |
| PASSED | Case 1b · Re-enter CD 키패드 재오픈                 |
| PASSED | Case sequential                                     |
| PASSED | Case handover                                       |
| PASSED | (기타 3건)                                          |

## 요약
| iter | run_id      | conclusion | fails  | link |
| :--: | :---------: | :--------- | :----- | :--- |
|  1   | 46328802395 | failure    | 2 fail | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46328802395 |
```

아티팩트 다운로드: 네트워크 오류 2회 (connection reset · timeout). `gh run view --log-failed`로 테스트 결과 확인함.

---

## 2. 스크립트 정독

| 항목 | 판정 |
|:--|:--|
| 입력 누락 불가 | ✓ |
| 60s 이상 polling | ✓ POLL_INTERVAL_SEC=60 |
| 25분 상한 | ✓ POLL_TIMEOUT_SEC=$((25*60)) |
| `gh run watch` 미사용 | ✓ |
| 실패 시 종료 코드·메시지 | ✓ exit 1 + stderr |
| 자기 run 식별 | ✓ baseline_run_id snapshot → 다른 ID 대기 |

---

## 3. earned-amount 미노출 root cause

**추적 경로 (파일:줄)**

| 단계 | 파일 | 내용 |
|:--|:--|:--|
| 1 | `e2e/case1.spec.ts:170` | `getByTestId('earned-amount')` → 없음으로 fail |
| 2 | `storeport: EarnedPanel.tsx` | `points_earned != null` 일 때만 렌더 |
| 3 | `storeport: PhoneFlowScreen.tsx` | `flowEarned > 0 \|\| receiptEarned > 0` 아니면 null 전달 |
| 4 | `storeport: lifecycle.ts` | `pointsEarned = receipt.earned > 0 ? receipt.earned : null` |
| 5 | `scripts/seed-rehearsal.sh` | enabled=true 설정 ✓ · earn_rate_pct default=1이라 simulate/apply 스킵 → Confirm 후 receipt.earned=0 |

**결론**: seed는 `enabled=true` + `earn_rate_pct=1`을 심지만 Confirm 후 `receipt.earned=0`이 반환됨. subscriber 등록 타이밍, earnForOrder 반환값, 계정 생성 순서 중 하나가 원인. fork#314(M2-1130-F)와 동일한 실패 패턴.

**수정 요청**: seed 순서 또는 loyalty subscriber 경로 검증 및 수정 필요.

---

## 4. SHA 캐시 안전성

| 항목 | 판정 |
|:--|:--|
| `rm -rf wt_path` 선행 → `cp -a src dst` | ✓ 목적지 없는 상태, 의도한 동작 |
| 부분 clone 실패 시 처리 | ✓ continue-on-error: true |
| 경고 스텝이 기존 잡 빨강 아님 | ✓ cache save/restore 모두 continue-on-error: true |

---

## 5. 서로 취소 위험 △

concurrency group `heavy-curiocity-mac-fork` · `cancel-in-progress: false`:
- **실행 중** run → 보호됨 ✓
- **대기(pending)** run → 새 dispatch 오면 취소됨 △

자기 검증 run 46321939697 cancelled = pull_request 이벤트 run이 같은 group pending 중 다른 dispatch가 밀어낸 것. rehearse.sh는 자기 run_id 추적 → 남의 결과 읽지 않으나 `conclusion=cancelled` 조기 종료 가능.

---

## 6. 파일 중복 (fork#314 · #321)

| 파일 | fork#314 | fork#321 | fork#322 |
|:--|:--:|:--:|:--:|
| `scripts/seed-rehearsal.sh` | ✓ | - | ✓ |
| `scripts/rehearse.sh` | - | - | ✓ |
| `.github/workflows/e2e-cd-pos.yml` | - | - | ✓ |
| `docs/testing/rehearse.md` | - | - | ✓ |

머지 순서 권장: **fork#314 → fork#322**

---

## 7. R4 직접 커밋 (81979b8)

커밋: `review(r0): R0-1130-K — R4 직접 수정 (lint.yml 주석 · rehearse.md 동시 취소 주의)`
브랜치: `feat/M2-1130-G-rehearse`

수정 내용:
- `.github/workflows/lint.yml` line 62: `실행 없는 e2e 테스트 차단 (경고 only · 실패 아님)` → `e2e 변경 · run 링크 없음 경고 (차단 아님 · continue-on-error)` — 차단 표현이 실패를 암시해 혼동 유발
- `docs/testing/rehearse.md`: "동시 dispatch와 대기 중 취소" 절 추가 — pending run 취소 메커니즘 명시

---

## 증거

- run 링크: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46328802395
- PR 코멘트: fork#322 에 COMMENT로 제출 (자기 PR REQUEST_CHANGES 불가 — COMMENT 대체)
- R4 커밋: 81979b8 (pushed to feat/M2-1130-G-rehearse)
