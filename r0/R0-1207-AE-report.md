R0-1207-AE · PR #220 · APPROVE · CI ✓ · 테스트 7/7(직접 실행) · 재현 ✓ · 오탐 위험 없음 ✓

## CI · mergeable
- charter ✓ / dup-gate ✓ (2026-12-07T13:59 완료)
- PR 상태: OPEN (merge 금지 준수)

## 문법 검사
- `node --check scripts/hub-runner-v8.11.mjs` → 오류 없음
- `node --check scripts/lib/orphan-claim-recovery.mjs` → 오류 없음

## 테스트 직접 실행
```
node --test scripts/test/hub-runner-orphan-claim-recovery.test.mjs
# tests 7 / pass 7 / fail 0 / duration_ms 102
```
7개 케이스 전부 통과: 리포트 있→done, 없→blocked, 종결 상태 무시, minAgeMs 미만 보호, claimsDir 없음, 손상 JSON 스킵, hasReport 예외→blocked, hasReport 미주입→TypeError.

## 재현 확인
테스트 케이스 1이 실제 사고(M0-1207-R·M2-1207-K→done, M3-1207-K·R0-1207-W→blocked) 그대로 재현. ✓

## 위험 점검 (오탐)
5가지 보호 장치 확인:
1. minAgeMs=5분 — 재시작 직후 경쟁 조건 보호 ✓
2. recoveryMarked 파일 기반 멱등성 ✓
3. hasReportAnyPath — 로컬·격리·queue·status 오경로 전부 포함 ✓
4. DRY_RUN 가드 ✓
5. ORPHAN_RECOVER_MAX_PER_BOOT=20 — 대량 축적분 몰아처리 방지 ✓

러너 재시작 시점에 이전 pane 감시가 이미 끊기므로 5분 이상 started claim을 orphan으로 처리하는 것이 올바름. 오탐 경로 없음 ✓

## PR 코멘트
자기 PR 승인 불가로 COMMENT 판정 기록 제출(내용 동일).
