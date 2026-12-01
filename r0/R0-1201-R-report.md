PR #114 APPROVE · 7칸 미구현 확인 7/7 · 제외 차이 정확히 7 ✓ · vitest pass ✓ · main 실패 재현 ✓

## PR #114 리뷰 — fix(sim/machine-test): M2-1201-J

### 1. 7칸 spec 블록 + 미구현 근거

| 칸 ID | spec status | spec code | machine.js |
|---|---|---|---|
| PAY-PHONE-IDLE-SKIP-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩)"` | spec_refs 없음 (0건) |
| PAY-PHONE-ASK-PHONE-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩 — PAY-PHONE-REENTER-01 Re-enter 명칭 변경)"` | spec_refs 없음 (0건) |
| PAY-ORDER-MANUAL-CONF-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩)"` | spec_refs 없음 (0건) |
| PAY-PHONE-ASKAGAIN-RENAME-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩 — ⑤ Ask again → Ask Phone 명칭 변경)"` | spec_refs 없음 (0건) |
| PAY-OCC-EARNED-HIDE-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩)"` | spec_refs 없음 (0건) |
| PAY-OCC-HANDOVER-WAIT-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩)"` | spec_refs 없음 (0건) |
| PAY-OCC-RESET-COND-01 | 결정됨 | `"미구현 (설계심 확인 후 코딩)"` | spec_refs 없음 (0건) |

검색 명령: `grep "PAY-PHONE-IDLE-SKIP-01|PAY-PHONE-ASK-PHONE-01|PAY-ORDER-MANUAL-CONF-01|PAY-PHONE-ASKAGAIN-RENAME-01|PAY-OCC-EARNED-HIDE-01|PAY-OCC-HANDOVER-WAIT-01|PAY-OCC-RESET-COND-01" sim/apps/meros-pos-cd/model/machine.js` → 0건.
7칸은 `proposals/P-1130-1718-v1.json`(미채택 제안)에만 존재.

### 2. 커버리지 대상 칸 수 비교

- before(main): `status: 결정됨` 칸 **41개**
- after(branch): `status: 결정됨` AND NOT `code: "미구현..."` 칸 **34개**
- 차이: **7** (정확히 7) ✓

다른 결정됨 칸(34개)은 제외되지 않음. 필터 조건 = "결정됨 + 미구현" 한정.

### 3. vitest 실행

- branch (`efa6f44`): `sim/core/model $ npx vitest run` → **Tests 70 passed (70) · 9 test files** ✓
- main (`8e54588`): 동일 명령 → **1 failed** (`경로 생성 > 설계서의 결정됨 칸이 최소 한 경로에 등장한다`) ✓

### 결론

**APPROVE**. 테스트 느슨화 아님 — spec에 `code: "미구현"` 명시된 칸만 정확히 제외. 7칸 모두 machine.js 미반영(실제 미구현) 확인. 제외 차이 = 7, 오탐·누락 없음.

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/114#issuecomment-7327148571
