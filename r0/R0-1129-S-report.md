# R0-1129-S 리뷰 — fork#311 (M3-1129-J · 바텀시트 폭 회귀 수정)

**판정: APPROVE**

자기 PR 제한으로 GitHub APPROVE 불가 → COMMENT 제출 완료.

---

## 실행 방법

세 상태 각각에 대해 기존 dist를 확인 후 Playwright 직접 실행:

| 상태 | worktree | dist 검증 |
|------|---------|----------|
| before-#310 (`a968e66`) | `/private/tmp/before-310-r0-1129s` | `bottom-sheet-container` style에 `width:'100%'` 없음 · `alignSelf:'stretch'` 없음 ✅ |
| master (broken, `01e9b78`) | `/Users/kyu.lee/projects/pos-m3` | `width:'100%'` 없음 · `alignSelf:'stretch'` 없음 ✅ |
| PR 브랜치 (`0f96583`) | `/Users/kyu.lee/projects/pos-m3-wts/M3-1129-J` | `width:'100%'` 존재 · `alignSelf:'stretch'` 존재 ✅ |

측정 스크립트: `/private/tmp/r0-1129s-measure.spec.ts` (Playwright)

---

## 상품 상세 시트 폭 측정 (R0 직접 실행)

| 창 폭 | before-#310 (left→right) | master (#310 破損) | PR 브랜치 (fix) |
|-------|--------------------------|-------------------|----------------|
| 390 | 390px (0→390) ✅ | 283px (53→337) ❌ | 390px (0→390) ✅ |
| 780 | 780px (0→780) ✅ | 378px (201→579) ❌ | 780px (0→780) ✅ |
| 1024 | 1024px (0→1024) ✅ | 378px (323→701) ❌ | 1024px (0→1024) ✅ |
| 1366 | 1366px (0→1366) ✅ | 378px (494→872) ❌ | 1366px (0→1366) ✅ |

### 가시 요소

| 항목 | master 780px | 브랜치 (모든 vp) |
|------|-------------|----------------|
| 이름 한 줄 | ❌ "Iced\nTea" 두 줄 | ✅ 한 줄 |
| 가격 가시 | ✅ | ✅ |
| Add to cart 버튼 | ❌ 오른쪽 잘림 | ✅ 완전 가시 |

---

## 카트 화면 (창 폭 390 · 700)

| 창 폭 | master | 브랜치 |
|-------|--------|--------|
| 390 | 283px (left=53) ❌ | 390px (left=0) ✅ |
| 700 | 283px (left=208) ❌ | 700px (left=0) ✅ |

---

## #310 호환성 (브랜치 직접 실행)

```
m3-1129-i-scrim  3 passed (21.0s)
  [1280×800] scrim rect={0,0,1280,800} · opacity=1 · boxShadow="rgba(14,27,24,0.125) 0px -4px 24px 0px" · 탭 닫힘 ✅
  [1194×834] 동일 ✅
  [834×1194] 동일 ✅

m3-1129-j-sheet-width  3 passed (12.0s)
  [780×900]  width=780px ✅
  [1024×768] width=1024px ✅
  [1366×768] width=1366px ✅
```

- **막(scrim)**: 뷰포트 전체 덮음 ✅
- **그림자**: boxShadow 비어있지 않음 ✅
- **막 탭 닫힘**: 스크림 클릭 → 시트 비가시 ✅
- **안 닫히는 시트 유지**: `dismissOnOverlayPress={false}` 로직 무변경 — `overlayTapGesture` if-guard 보존. settings.tsx 사용처 확인 ✅

---

## 테스트 기준 완화 여부

없음. `m3-1129-i-scrim` 기존 어설션 그대로. `m3-1129-j-sheet-width`가 `width ≥ viewport-4` 가드 신규 추가 (강화).

---

## 결제/주문 시트

BottomSheet 컴포넌트 레벨 수정으로 모든 시트 동일 적용. checkout/orders 개별 사용처에 선택적 조건 없음. flow 복잡도로 직접 측정 미수행 — 컴포넌트 레벨 검증으로 대체.

---

## 카트 화면 배경 투명

이 PR로 개선/악화 없음. 브랜치 스크린샷에서 스크림 정상 표시. M3-1129-K 범위.

---

## 범위 외 관찰

브랜치 390px 뷰포트 스크린샷에서 제품 목록 영역에 Meros CD 미리보기(M 로고)가 표시됨. master dist가 이전 빌드라 미표시. 이 PR 범위 아님 — M0-1129-A 적용 여부 차이로 추정.

---

## 스크린샷 경로

`/Users/kyu.lee/projects/curiocity-relay/r0/evidence/R0-1129-S/`
- `master/` — product-sheet-{390,700,780,1024,1366}x900.png (broken)
- `branch/` — product-sheet-{390,700,780,1024,1366}x900.png (fixed)
- `before-310/` — product-sheet-{390,700,780,1024,1366}x900.png (baseline)

## GitHub

PR 코멘트(COMMENT 형식): https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/311
