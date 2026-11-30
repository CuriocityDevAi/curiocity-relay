# 시뮬레이터 약속 문서 (v1 · 오케 작성 2026-11-30)

## 0. 무엇을 만드나
실제 POS 웹 빌드(fork · `expo export --platform web` · 8.1MB)와 실제 손님 화면(CD) 웹 빌드(storeport `apps/customer-display` · 1.9MB)를 한 화면에 iframe 두 개로 나란히 띄운다. 두 앱의 서버 요청은 **바깥 틀(shell) 안의 가짜 서버** 하나가 받는다(상태 공유). 싱크 판단은 storeport 실제 순수 함수 13개 번들(M2-1130-S 에서 10.7KB 확인)로 한다. POS↔CD 싱크는 **상태 기계(XState v5) 하나**로 모델링하고, 거기서 가능한 경로를 자동으로 뽑는다.

## 1. 폴더와 주인 (파일 하나 = 주인 하나)
| 경로 | 주인 | 내용 |
|---|---|---|
| `build/` | M2 | POS·CD 웹 빌드 · 순수 함수 번들(`vendor/sync-logic.js`) · `dist/` 조립 · 각 앱 html 에 `bridge.js` 주입 · `dist/sim.zip` |
| `bridge/` | M2 | iframe 안에서 도는 스크립트: fetch·XHR 가로채기 → 부모로 전달 · 동작 기록 · 동작 재생 |
| `server/core.js` · `server/store.js` · `server/router.js` · `server/clock.js` | M2 | 가짜 서버 뼈대 · 상태 저장 · 경로 매칭 · 가상 시계 |
| `server/cd/` | M2 | `/customer-display/*` 처리 + 스냅샷 도우미(`server/cd/snapshots.js`) |
| `server/pos/` · `server/seed/` | M1 | `/admin/*` 처리(POS 36개 경로 중 범위 안) · 테스트 상품·설정 데이터 |
| `model/` | M0 | 상태 기계 · 경로 생성 · 서버 요청 → 모델 이벤트 변환 · 경로 대조 |
| `shell/` | 오케 | 바깥 틀 화면(하단 기록 · 경로 지도 · 단계 이동 · 말풍선 · 비교 · 승인) |

남의 폴더 파일은 고치지 않는다. 고쳐야 하면 리포트 `## 다음 허브가 알아야 할 것` 에 적는다.

## 2. 첫 범위 (Kyu 승인 15:13)
1. 기본 판매: Sell → 상품 담기 → Checkout → 현금 결제 → 결제 완료·영수증 → Hand over → 다음 손님 (CD 장바구니 미러 포함)
2. 번호 입력: POS "손님 화면에 번호 묻기" → CD 키패드 → 입력 / No thanks / 시간 초과
3. QRIS: 대기 → 결제됨 (취소 포함)

빼는 것: 환불 · Orders 목록 · 영업 시작/마감(시작 시 자동 open) · X/Z 리포트.

## 3. bridge ↔ 부모 메시지 (postMessage · 같은 출처)
- 요청: iframe → 부모 `{type:'sim:req', id, app:'pos'|'cd', method, path, query, headers, body}`
- 응답: 부모 → iframe `{type:'sim:res', id, status, body, headers}`
- 가로채는 경로: `/admin/`, `/customer-display/`, `/store/`, `/auth/` 로 시작하는 요청 전부(나머지는 원래대로). 앱의 API 주소는 빌드 때 같은 출처(`""`)로 맞춘다.
- 화면 동작 기록: iframe → 부모 `{type:'sim:ui', app, kind:'click'|'input'|'key', selector, value, screen, label, t}`
  - selector 우선순위: `[data-testid]` → role+보이는 글자 → 마지막 수단 CSS 경로. 재생 때 같은 요소를 다시 찾을 수 있어야 한다.
  - `screen` = 그 순간 앱의 경로(location.pathname) 또는 화면 이름
- 재생: 부모 → iframe `{type:'sim:do', action:{kind, selector, value}}` → iframe 이 실제 DOM 에 클릭·입력 → `{type:'sim:done', ok, error?}`
- 화면 안정 신호: iframe → 부모 `{type:'sim:idle', app}` (진행 중 요청 0개 + 300ms 변화 없음)

## 4. 가짜 서버 인터페이스
```js
// server/core.js
createServer({ seed, clock }) → {
  handle(req) → Promise<{status, body, headers?}>,
  getState() → 직렬화 가능한 객체,   // 저장
  setState(s),                        // 복원
  onEvent(cb),                        // 모델 이벤트 구독 (§5)
  clock                               // 가상 시계: now(), advance(ms)
}
// 처리기 모양 (server/pos/*.js, server/cd/*.js)
export const routes = {
  'POST /admin/pos/orders/:orderId/tenders': (ctx) => ({ status: 200, body: {...} }),
}
// ctx = { params, query, body, headers, store, now(), emit(eventName, data) }
```
- store 열쇠 주인: `sessions` · `snapshots` · `displayConfig` · `devices` = M2 / `products` · `draftOrders` · `orders` · `customers` · `receipts` · `settings` · `users` · `inventory` = M1.
- POS 처리기가 스냅샷을 바꿔야 하면 M2 의 `server/cd/snapshots.js` 도우미만 쓴다(직접 만지지 않음): `upsertActiveSnapshot(store, registerId, patch)` · `getActiveSnapshot(store, registerId)` · `setCustomerFlow(store, snapshotId, flow)` · `releaseCd(store, registerId)`. 이 4개 이름과 인자는 고정 — 안쪽 구현은 M2.
- 응답 모양은 실제 서버와 같아야 한다(실제 앱 코드가 그대로 읽으므로). 근거는 storeport 서버 코드 파일:줄.
- 시간: 처리기는 `Date.now()` 대신 `ctx.now()` 만 쓴다(단계 이동·시간 초과 재현용).

## 5. 모델 이벤트 (처리기가 `ctx.emit` 으로 낸다 · 상태 기계 입력)
임시 목록 — M0 가 `model/EVENTS.md` 에서 확정·추가한다(이름 변경 시 M1·M2 에 알림).
`SESSION_OPENED` · `ITEM_ADDED` · `ITEM_REMOVED` · `CHECKOUT_OPENED` · `PHONE_ASKED` · `PHONE_TYPED` · `PHONE_SUBMITTED` · `PHONE_SKIPPED` · `PHONE_TIMEOUT` · `TENDER_CASH` · `QRIS_PENDING` · `QRIS_PAID` · `QRIS_CANCELLED` · `PAID` · `RECEIPT_SHOWN` · `HANDED_OVER` · `CD_RELEASED` · `NEXT_CUSTOMER`

## 6. 기록 형식 (= 단계 이동 = Playwright 대본의 원본)
```json
{ "version": 1, "id": "run-...", "seed": "default",
  "steps": [ { "n": 1, "app": "pos", "kind": "click", "selector": "[data-testid=product-tile-croissant]", "label": "Croissant", "value": null,
               "screen": "/sell", "modelEvents": ["ITEM_ADDED"], "modelState": "building",
               "values": { "pos.cartTotal": "Rp 25.000", "cd.screen": "cart" }, "serverState": "<getState() 저장>" } ] }
```
- `serverState` 는 단계마다 저장한다. 단계 이동 = 서버 상태 복원 + 두 iframe 새로고침 + 그 단계까지 화면 동작 빠른 재생(앱 내부 상태는 저장 불가하므로 재생으로 맞춘다).
- `values` = 그 단계에서 화면에 보인 핵심 값(설계서 칸 `expect` 항목과 같은 이름). Kyu 가 확인한 경로의 테스트 데이터로 보관.

## 7. 경로 지도 (Kyu 15:13)
- M0 가 상태 기계에서 경로(경우의 수)를 뽑는다: `model/paths.json` = `[{id, title, events:[...], states:[...], cells:[설계서 칸 ID...]}]`. 순환은 1회까지 · 경로 수 상한을 두고 상한에 걸리면 리포트에 적는다.
- 경로 상태 3가지: **미확인**(아직 아무도 안 걸어 봄) · **걸어 봄**(Kyu 가 자유롭게 눌러 본 기록이 이 경로와 일치) · **확인됨**(Kyu 가 승인). 대조 함수 `model/match.js`: `matchTrace(trace, paths) → [{pathId, coveredUpTo, complete}]` — Kyu 가 생각나는 대로 누른 기록도 어느 경로를 덮었는지 자동으로 표시.
- 확인됨 경로는 기록(§6)을 그대로 보관 → 단계 클릭 시 그 단계로 Kyu 데이터가 들어간 상태로 이동 → 다시 눌러 볼 수 있음.
- 확인 상태 저장은 바깥 틀(아티팩트 db)이 한다. 모델은 계산만.

## 8. 공통 금지
relay 공개 저장소이므로 `dist/` · `vendor/` · storeport·fork 소스 사본은 커밋 금지(.gitignore). 8081·8082 포트 금지(시험 서버 8093~8099). Kyu 폴더(`~/projects/agilo-fork-test` · `~/projects/storeport` · `~/projects/kyu-display`) 변경 금지 — 빌드는 `~/curiocity-live/<ID>` 워크트리. 운영 서버·DB 접근 금지.
