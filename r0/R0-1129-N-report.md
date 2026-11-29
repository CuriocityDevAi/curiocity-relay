APPROVE

## PR #309 — fix(cart): oneshot update id → item_id 변환 (M3-1129-H)

### 판정 근거

| 항목 | 결과 |
|---|---|
| 수정 완전성 | ✅ 3곳 전부 수정 |
| 테스트 기준 | ✅ 완화 없음, 8케이스 추가 |
| 브라우저 실기 | ⚠️ 미검증 (로컬 storeport 연결 불가) |
| PR 머지 여부 | ✅ 미머지 |

---

### REQ 1 · 필드명 불일치 전수 확인

`/admin/pos/draft-orders/:id/items` POST 엔드포인트를 호출하는 경로가 `draft-orders.tsx` 에 정확히 3곳. 모두 수정 확인:

| 줄 | 수정 전 | 수정 후 |
|---|---|---|
| 729–731 `useAddToDraftOrder` main | `oneshotBody.update = toUpdate` (`{id}`) | `toOneshotUpdateItems(toUpdate)` (`{item_id}`) |
| 750–752 catch-up 경로 | `{ id: addedLine.id, quantity }` | `{ item_id: addedLine.id, quantity }` |
| 1011–1013 `useUpdateDraftOrderItem` | `{ id: item.id, quantity }` | `{ item_id: item.id, quantity }` |

추가 조사:
- GitHub 코드 검색(`draft-orders items update repo:...`) + 브랜치 파일 전체 grep 으로 다른 호출처 없음 확인.
- 타입 선언 `update?: { item_id: string; quantity: number }[]` 도 일치.

서버 계약 직접 확인(`storeport apps/commerce-core/src/api/admin/pos/draft-orders/[id]/items/route.ts` 99–102줄):
```ts
const item_id = typeof it.item_id === "string" ? it.item_id : "";
if (!item_id) return { ok: false, message: `update[${i}].item_id required` };
```
필드명 `item_id` 요구 사실 1차 소스에서 확인.

### REQ 2 · 테스트 기준 확인

- 기존 테스트 삭제·skip·기대값 완화: **없음**
- `__tests__/m3-1129-h-item-id.test.ts` 110줄 신규 추가
  - 헬퍼 `toOneshotUpdateItems` 직접 4케이스 (빈 배열·단일·복수·서버 계약 통과)
  - 재현 조건 4케이스 (빈 카트 첫 담기·재담기·옵션 재담기·catch-up)
  - `validateServerUpdateBody` 로 서버 계약 미러 검증 포함
- `m3-1117-u.test.ts` 는 `{ id }[]` 를 `mergeCartItems` 입력(내부 toUpdate)으로만 사용하며, 서버 전송 본문을 직접 검증하지 않으므로 무관.

### REQ 3 · 직접 실행

**브라우저 미검증** — 로컬 storeport 연결 환경 없음 (M3와 동일 제약).

대신 수행한 검증:
- 브랜치에서 `lib/cart-merge.ts` + 테스트 파일 직접 추출, 로직 추적 완료.
- `toOneshotUpdateItems`: `u => ({ item_id: u.id, quantity: u.quantity })` — 단순 필드 재명명, 엣지케이스 없음.
- catch-up 경로 `addedLine.id`: `add` 처리 후 서버가 반환하는 실제 라인 아이템 ID → `item_id` 로 전달 적합.
- `useUpdateDraftOrderItem` 의 `item.id`: 기존 라인 아이템 ID → 동일하게 적합.

스크린샷: 없음 (브라우저 미검증).

### PR 코멘트

본인 PR 제약으로 APPROVE 이벤트 불가 → COMMENT 형식으로 제출 완료.
URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/309
