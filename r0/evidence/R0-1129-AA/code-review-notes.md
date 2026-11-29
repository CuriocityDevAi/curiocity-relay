# R0-1129-AA 코드 리뷰 노트

## storeport#499 — markSnapshotPaid receipt 머지 분석

### ① 환불·재결제·포인트 사용(redeem)·적립 0 정상 케이스

병합 로직:
```
earned = incomingEarned > 0 ? incomingEarned
       : existingEarned > 0 ? existingEarned
       : 0
```

케이스별 분석:
- **환불**: 새 order/session 생성 → 기존 snapshot 과 무관. 이 경로에 도달하지 않음.
- **재결제**: cash 는 `tenders/route.ts:1570` inline markSnapshotPaidByOrder → `snapshot_state === "paid"` 멱등 가드 → 두 번째 호출 차단. QRIS 는 subscriber 1회만.
- **redeem(포인트 사용)**: 새 주문이면 `receipt: null` → existingEarned = 0. incoming earned = 0 → 결과 0. ✓
- **genuine 0 earn**: loyalty-earn-on-paid 가 existingReceipt.earned=0 으로 썼다면 → existingEarned = 0, incomingEarned = 0 → 결과 0. ✓

**안전함**: `existingEarned > 0` 는 loyalty-earn-on-paid 가 이 주문에서 실제 적립한 경우만. 그 경우 보존이 올바름.

### ② 이중 적립 가드와 충돌

earn.ts: `metadata.loyalty_earn.applied` flag + `pg_advisory_xact_lock('loyalty-earn:'||order_id)` → 동일 주문 이중 호출 차단.
markSnapshotPaid 는 receipt 표시 필드만 머지. 이중 적립 가드 로직과 별개. 충돌 없음.

### ③ 다른 주문 receipt 섞임

`self = await retrieveOrderSnapshot(input.id)` → 특정 snapshot record. Cross-order 경로 없음.

### 타입 안전성

`existingReceipt as Record<string, unknown> | null` 캐스팅은 `SnapshotReceipt` 타입이 명시적 선언이면 더 엄격하게 쓸 수 있지만, 기존 코드 패턴과 일관. 기능적으로 안전.

## fork#313 — 263c61d 분석

### maxHeight 위치 (핵심 REQ)

`maxHeight` + `sheetStyle` 가 동일 `Animated.View` 에 유지됨 (분리 시 m3-1105-f Hand over 버튼 뷰포트 이탈 회귀). ✓

### testID 앵커 방식

`Animated.View` 에서 `testID` 를 제거하고 absolute `View` 앵커로 이동 → Reanimated Animated.View 의 DOM 경고 해소.

**주의**: m3-1129-i-scrim.spec.ts 의 shadow 체크:
```javascript
const shadow = await page.getByTestId('bottom-sheet-container').evaluate((el) => {
  const target = (el.firstElementChild ?? el) as HTMLElement;
  return getComputedStyle(target).boxShadow;
});
```
`bottom-sheet-container` 는 이제 Animated.View 안의 absolute anchor(자식 없음). `el.firstElementChild` = null → `target = el` → anchor div 의 box-shadow 를 조회. anchor div 는 shadow 스타일이 없으므로 "none" 이 나와야 하나, playwright 는 PASS. 

가능한 이유: (1) RNW 의 View 가 내부 div 래퍼를 추가하거나 (2) 실제 shadow 가 inner content View 에 있거나 (3) 테스트 환경에서 shadow 스타일이 적용되지 않아 체크 자체가 무의미 — 셋 중 하나. 기능 회귀는 없지만 shadow assertion 의 의미가 약해졌을 수 있음.

scrim opacity 체크도 anchor div 의 opacity (기본 1) 를 보게 되어 항상 `> 0` → 실제 scrim 애니메이션 고장 여부를 검출 못 할 수 있음.

→ 기능은 올바르나 test 감시력 약화. 비블로킹 minor concern.

## 직접 실행 항목 — 미검증

| REQ | 항목 | 상태 |
|-----|------|------|
| 2 | 4개 폭 직접 측정 (브라우저) | 미검증 — heavy-mac e2e CI 대용 (run 46275507161 PASS) |
| 3 | QRIS 선입력 → 승인 → 실제 적립값 표시 | 미검증 — 로컬/테스트 서버 없음 |
| 6 | fork#313 3개 폭 직접 측정 | 미검증 — playwright CI 대용 (run 46276763926 PASS, m3-1129-k 포함) |
