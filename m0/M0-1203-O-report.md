#163 REQUEST_CHANGES · unmapped 실제 111 · 빠진 액션 0 · 규칙 ✓ · 가드 ✗

## 결과 요약

| 항목 | 결과 | 근거 |
|---|---|---|
| unmapped 실제 N | **111개 · 전부 앱 testid** | names 157개(pos 86+cd 71) 중 46개 선언. fixture 아님 |
| 계획서 95 vs yaml 73 | **차이 22 = CD 추정 오류** | 계획서 §3.3 테이블 합산 = CD 21개 (≈45는 과대 추정) |
| 앞 세 화면 Kyu 예시 | **✓** | 테스트 12~14 pass · yaml 직접 대조 |
| 깊이 3단 가드 | **✓** | dup/goes_to/depth>3 inject → exit 1 확인 |
| 멱등성 diff 0 | **✓** | 빌더 출력 `재실행 diff: 0` 확인 |
| unmapped 가드 | **✗** | threshold 불일치 · js-yaml 없어 테스트 silent pass |

---

## REQ 1 — unmapped 111이 무엇인지 · 가드가 0 기준으로 실제 막는지

**unmapped 111 = 모두 실제 앱 testid**
- names/pos.json: 86개, names/cd.json: 71개 → 합계 157개
- pos-cd.yaml에 선언된 testid: 46개 (157 - 111 = 46)
- unmapped 111개는 명세 fixture가 아닌 앱 UI 요소 (order-list-screen, cart-grand-value, qris-qr-svg 등)
- display-only testid(panel, screen, badge 류)가 대부분

**가드가 0 기준으로 막는지: ✗**
- builder `main()`: unmapped > 0이면 warn 출력 후 계속 진행, `process.exit(1)` 없음
  ```
  node scripts/build-action-map.mjs > /tmp/out.txt 2>&1 && echo "RC=$?"
  RC=0  ← unmapped 111개여도 exit 0
  ```
- 테스트 `THRESHOLD = 200` (계획서 조건 0과 다름)
- 테스트 파일 2행 주석 `CI 가드: ... unmapped 0` ≠ 실제 `THRESHOLD = 200`
- 계획서 §7.2: "초기 threshold = 0", R-α2 수용 조건: "unmapped 0줄 (초안 기준)"
- **결론**: "가드 ✓" 체크리스트는 오도적. 계획서 발부 조건(R-α2 unmapped 0) 미충족.

---

## REQ 2 — 계획서 ≈95 vs yaml 73 · 빠진 화면·액션 목록

**POS**: 계획서 ≈50 · 실제 52 → 거의 일치 ✓

**CD**: 계획서 ≈45 · 실제 21 → 차이 24개
- 계획서 §3.3 CD 테이블 직접 합산: C2(1)+C3(13)+C4(2)+C5(2)+C6(1)+C9(1)+C12(1) = **21**
- "CD ≈ 45" 집계 자체가 계획서 테이블과 불일치한 과대 추정이었음
- 차이 24개는 display-only CD testids (panel/screen/badge 등) → 액션 아님

**빠진 화면**: 0개 (24화면 모두 yaml에 있음)
**빠진 액션**: 0개 (계획서에서 명시한 액션은 모두 yaml에 있음)
- yaml 주석 `# 액션 약 95개` → `# 액션 73개(POS 52 + CD 21)` 수정 권장

---

## REQ 3 — Kyu 확정 규칙 검증

**깊이 3단**: ✓
- 현재 yaml 최대 depth = 2 (3.3.1 · 3.3.2)
- depth>3 inject 테스트: `['액션 깊이 > 3: screen=pos.cart near number=3.3.1.1.1']` + exit 1 ✓
- 자식 박스(3A, goes_to/returns_to): 현재 케이스 없음 → R-α3 적용 예정

**명세 이름 정본 + label_actual**: ✓ (규약 선언됨)
- 현재 yaml에 `label_actual` 사용 케이스 없음 → R-α3에서 실 버튼 라벨 대조 시 보완

**앞 세 화면 Kyu 예시 일치**: ✓
- 1 INITIAL SCREEN (1.1 Choose Sell · 1.2 Choose Orders · 1.3 Settings)
- 2 SELL (2.1~2.7)
- 3 CART (3.1~3.6 + 3.3.1 · 3.3.2)
- 테스트 12~14 모두 pass
- ledger/decision-action-map-20261203.md Kyu 5개 결정("기본대로") 반영 ✓

---

## REQ 4 — 생성기 두 번 실행 diff 0 · 스키마 가드 직접 fail 확인

**멱등성**: ✓ — 빌더 출력 `재실행 diff: 0`

**스키마 가드 inject 테스트**:
```
중복번호 inject  → errors: ['중복 액션 번호: 1.1']          · exit 1 ✓
bad goes_to inject → errors: ['goes_to 대상 화면 없음: ...']  · exit 1 ✓
depth 4 inject  → errors: ['액션 깊이 > 3: near 3.3.1.1.1'] · exit 1 ✓
```

**테스트 silent pass 이슈**: ✗
- js-yaml NOT available: `ERR_MODULE_NOT_FOUND`
- 테스트 6~9 (validate 직접 호출)가 `if (!yaml) return`으로 실행 없이 `ok` 반환
- `node --test` 결과: `14 pass / 0 skipped` ← 실제론 10개만 검증
- builder validate() 로직은 올바르나 CI 보호막으로서 테스트 미작동

---

## PR 리뷰 링크

https://github.com/CuriocityDevAi/curiocity-relay/pull/163#pullrequestreview-6168364211

(자체 PR 제한으로 COMMENT로 제출, 판정은 REQUEST_CHANGES)

---

## 수정 범위 (최소)

1. `scripts/__tests__/test-action-map-schema.mjs` 테스트 6~9: `if (!yaml) return` → `t.skip()` 또는 js-yaml 없이 `mod.loadSource()` + `mod.validate()` 직접 사용
2. 테스트 2행 주석 `unmapped 0` → `unmapped ≤ THRESHOLD(200)` (현실 반영)
3. `pos-cd.yaml` 5행 `# 액션 약 95개` → `# 액션 73개(POS 52 + CD 21)`
