R0-1207-AF · #221 APPROVE · #222 REQUEST_CHANGES · 실측 캡처 3장 · 테스트 103/103

## #221 fix(tower): 허브 큐 줄 — all.json current null 시 claim 폴백 (M3-1207-L)

### CI
- charter: SUCCESS ✓
- dup-gate: SUCCESS ✓
- main 충돌 없음

### tower.mjs --once 실측 (all.json current=null + started claim 조건)
```
─ 허브 큐 (claim 폴백 실측)
  m0  M0-1207-S  51분 +19 (claim)
  m1  M1-1207-K  51분 +17 (claim)
  m2  M2-1207-M  51분 +17 (claim)
  m3  M3-1207-L  34분 +9  (claim)
  r0  R0-1207-AF  1분      (claim)
```
all.json current=null 조건에서 허브 줄에 ID·경과·(claim) 태그 정상 표시. 잔존(isStale) 케이스 "리포트 착지 · claim 미정리" 표시 확인.

### 테스트 (ci-watch-hubqueue-claim.test.mjs)
9/9 통과 — REQ1~7 전항목.

### f 필터 회귀
renderLayout이 _reqsFilterWaiting 미수신 구조 → 허브 큐 섹션 f 필터 완전 독립. 회귀 없음.

**판정: APPROVE** — CI 녹색·테스트 전통과·실측 확인.

---

## #222 fix(sim): M0-1207-S — 타임라인 화면 이름 한국어 전수

### CI
- dup-gate: SUCCESS ✓
- charter: **FAILURE** ✗ — 위반 수 main=35 → PR=73 (+38)

로컬 재현:
```
main:  A4=0  A5=30  합계=30
PR:    A4=33 A5=34  합계=67
```

### 타임라인 화면 이름 실측 캡처 (3장)
PR 포함 demo-shots PNG 3장 직접 확인:

| 시나리오 | 이름 없는 화면 | 영어 대문자 ID | 한국어 화면 이름 |
|---|---|---|---|
| scenario-1-cash | 0 ✓ | 0 ✓ | 판매→장바구니→결제 수단→현금 결제→결제 완료 ✓ |
| scenario-2-qris-cancel-cash | 0 ✓ | 0 ✓ | QRIS 결제·QRIS 화면 포함 전체 한국어 ✓ |
| scenario-3-phone-entry | 0 ✓ | 0 ✓ | 번호 입력·번호 확인·적립 완료·영수증 ✓ |

### 테스트 (screen-name.test.js)
94/94 통과 ✓

### Charter 위반 원인

**A4 위반 +33**: `sim/core/shell/__tests__/vlite-m0-1207-s.e2e.spec.mjs` 가 sim/core/ 안에서 앱 특화 용어(meros-pos-cd, pos, PAY-BUILD-01 등) 노출.
→ 수정: e2e spec + playwright config → `sim/apps/meros-pos-cd/__tests__/shell/` 이동.

**A5 위반 +4**: screen-name.test.js 등 신규 파일이 어댑터 명세 외 실행 코드로 판정.

**판정: REQUEST_CHANGES** — 화면 이름 수정 내용은 정확하나 charter CI 통과 선행 필요. vlite e2e spec sim/core/ → sim/apps/meros-pos-cd/__tests__/shell/ 이동 후 재push 요청.

---

## 원장 대사 확인

- R092(M3-1207-L · PR #221): claim 폴백 실측 확인. APPROVE.
- R074·R075(M0-1207-S · PR #222 타임라인 화면 이름): 화면 이름 한국어 전환 실증. 단 charter CI 통과 필요.
- decision-quality-gate-20261207: #222 charter 실패는 실측 위반. REQUEST_CHANGES 타당.
