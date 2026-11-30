storeport#515 APPROVE · fork#326 APPROVE · e2e 건 5·6 초록 · CI #515 초록

## 제약

동계정(CuriocityDevAi) PR 이라 GitHub APPROVE API 거부 → 양쪽 모두 COMMENT 로 리뷰 의견 제출.

---

## storeport#515 — feat(cd): M1-1130-AA 손님 화면 testID 추가

**판정: APPROVE**

### diff 검사

| 파일 | 변경 |
|------|------|
| `apps/customer-display/src/screens/MainScreen.tsx` | VariantA(135) · VariantB(325): `testID="main-store-name"` 추가 |
| `apps/customer-display/src/screens/OrderListScreen.tsx` | 173: `testID="earn-hint"` 인라인 추가 |

- testID 외 스타일·문구·로직 변경 **0건**.
- `main-store-name`: VariantA · VariantB 동일 ID — 한 번에 하나만 렌더되므로 충돌 없음.
- 이름 관례: kebab-case, `checkout-pay-cash` 등 기존 패턴 일치.

### CI

- run 46411839770: heavy-mac-pos ✅ · heavy-mac-cd ✅ · 전체 초록.
- customer-display 테스트 새 빨강 없음.

---

## fork#326 — test(e2e-cd-pos): M1-1130-Z sequential beforeEach 세션 초기화

**판정: APPROVE**

### diff 검사

변경 파일: `e2e/cd-pos/sequential.spec.ts` 1개, 제품 코드 변경 0건.

```diff
+import { test, expect, MEDUSA_URL } from "./fixtures/two-browser";
 ...
 async function setup(posPage: Page, cdPage: Page) {
   const session = await signIn();
+  await fetch(
+    `${MEDUSA_URL()}/admin/pos/registers/${session.register_session_id}/next-customer`,
+    { method: "POST", headers: { authorization: `Bearer ${session.token}` } },
+  ).catch(() => {});
```

- `setup()` 은 beforeAll 1회만 호출. 이전 spec 파일이 남긴 CD 점유 잔류를 초기화.
- 패턴: `m1-1129-e-success-buttons.spec.ts:33-39` 그대로 복제.
- `.catch(() => {})`: 초기화 용도이므로 오류 무시 적절.

### 점유 잠금 확인 테스트 가림 여부

`setup()` 1회 실행 → sequential 내부 순서(3-5→3-6a→b→c) 불변. CD 점유 잠금을 명시 검증하는 테스트 없음. 가림 없음.

### CI run #46408949840 결과

| 건 | 테스트 | 결과 |
|----|--------|------|
| 5 | sequential 3-6b (`checkout-pay-cash` 활성) | ✅ PASS |
| 6 | sequential 3-6c (키패드 복원) | ✅ PASS |

**기존 실패(건 1·2·3) 그대로:**

| 건 | 테스트 | 결과 |
|----|--------|------|
| 1 | case1c (기존 손님 paid_age>30s) | ✗ FAIL (unchanged) |
| 2 | m1-1129-e (reset 아이콘 · CD main-screen 미전환) | ✗ FAIL (unchanged) |
| 3 | sequential 3-5 (Order A hand-over → Order B 영수증) | ✗ FAIL (unchanged) |

건 2 근본 원인: `release-cd` API 발화(200)·`cd_released_at` 세팅 OK, CD 앱이 `cd_released_at`/`cd_occupancy_state:"released"` 무시 → `main-screen` 미전환. 수정 위치: `storeport/apps/customer-display/app/index.tsx` ~324 `useMemo` + `order-snapshot.ts` 타입 (이 PR 범위 외).
