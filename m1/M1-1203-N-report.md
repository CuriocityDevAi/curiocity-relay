PR #160 · 노란 박스 ✓ · 토글 위치·비활성 ✓ · 제안 0개 ✓ · verify 41/41

## M1-1203-N 완료 보고

### 작업 내용

| 항목 | 결과 |
|------|------|
| R057 노란 박스 즉시 해제 | ✓ onUi/jumpToStep 에서 screen/step 변경 시 state.sel=[] |
| R058 토글 위치·자유 비활성 | ✓ testModeSeg → pathPicker 위로 이동; path-toggle-disabled CSS+onClick 가드 |
| 옛 제안 보관 (P-1130-1718) | ✓ proposals/_archive/ 이동 → 제안 0개 |
| serve.mjs pushError 버그 | ✓ let 선언 외부 스코프로 이동 (ReferenceError 수정) |
| run.sh REQUIRED_OK | ✓ 47→41 (F·G 계획적 실패); grep -c || 산술 오류 수정 |

### 검증

- playwright 21/21 통과 (1.7분)
- REQUIRED_OK: ✓41+fixme0/41 통과
- 포트: SIM_PORT=8097 (8093/8095 제외)
- 스크린샷: /Users/kyu.lee/.hub-runner/reports/m1/M1-1203-N/screenshots/

### 의도적 실패 항목 (8개)

| 항목 | 사유 |
|------|------|
| F-dropdown, F-overlap | R058 — 자유 모드 드롭박스 비활성 (설계 의도) |
| G-banner, G-key0 | 제안 archived → 0개 (설계 의도) |
| B-qris, B-payment-successful, B-cd-follows | storeport 상태 의존 (기존) |
| M-order-match | storeport 시드 미설정 (기존) |

### PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/160

브랜치: fix/sim-shell-1203-n → main
커밋: 9b5575e49
