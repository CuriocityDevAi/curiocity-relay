PR #172 갱신 · 헌장 29/29 ✓ · 묶음 번호 ✓ · e2e ✓

## 작업 내용

### 1. 헌장 A4 — 스펙 선택자 하드코드 제거
`sim/core/shell/__tests__/shell.m3-1201-f.e2e.spec.mjs` 161·176행 `pos:` 고정 문자열 제거.
`window.__shell_state__?.config?.apps[0]?.id` 로 동적 조회 후 선택자 구성.
헌장: PR=29 / main=29 (A4=0, A5=29, A1/B1/B2=0).

### 2. C3 묶음 번호 정리 (`pos-cd.yaml`)
| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| 그룹 번호 | C3.A | C3.1 |
| 그룹 이름 | Number keys ×10 | Number keys (렌더러가 ×10 추가) |
| 멤버 digit_0~9 | C3.1~C3.10 | C3.1.1~C3.1.10 |
| del | C3.11 | C3.2 |
| ok | C3.12 | C3.3 |
| skip | C3.13 | C3.4 |

### 3. 생성기 검증
`node scripts/build-action-map.mjs` → 재실행 diff=0 ✓

### 4. e2e
포트 18799 · 17/17 통과 (R-β1·β2·β3·R-W·M3-1203-W 전체).

### 5. 스크린샷
`reports/m3/M3-1203-Y-map.png` 커밋 (전체 맵 오케 확인용).

## 커밋
`0aca9d189` → `fix/sim-action-map-flow-order`
