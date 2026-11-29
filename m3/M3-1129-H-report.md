DONE

## 재현 조건

| 조건 | 에러 발생 |
|---|---|
| 빈 카트 첫 담기 | 없음 (toAdd 경로) |
| **카트에 이미 있는 상품 재담기** | **400 "update[0].item_id required"** |
| 옵션 상품 같은 옵션 재담기 | 400 (위와 동일 경로) |
| Hand over 직후 기존 카트에서 재담기 | 400 (위와 동일 경로) |

## 원인 파일:줄

| 파일 | 줄 | 내용 |
|---|---|---|
| `api/hooks/draft-orders.tsx` | 729 | `oneshotBody.update = toUpdate` — `{id}` 그대로 전송 |
| `api/hooks/draft-orders.tsx` | 751 | catch-up: `{ id: addedLine.id, ... }` |
| `api/hooks/draft-orders.tsx` | 1011 | `useUpdateDraftOrderItem` oneshot: `{ id: item.id, ... }` |

서버(`storeport route.ts` line 99-102)는 `update[i].item_id`(string)를 요구하지만,  
`mergeCartItems`가 반환하는 `toUpdate`는 `{ id, quantity }[]` 형태 → 필드명 불일치.

## 회귀 출처

PR **#189** (M3-1117-U, 2026-11-17) — oneshot 도입 시 `id`→`item_id` 변환 누락.  
오늘 머지된 #292·#303·#306·#308 과는 무관.

## PR 번호

**#309** https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/309

## master 빨강 / 브랜치 초록 증거

- **master 빨강**: `toOneshotUpdateItems` 미존재 → import 에러 → 8/8 실패  
  (`__tests__/m3-1129-h-item-id.test.ts` — `TypeError: toOneshotUpdateItems is not a function`)
- **브랜치 초록**: 101 test files passed | 1291 passed | 6 expected fail

precheck: PASS=5 FAIL=0 (머지여부·origin/master·lint·typecheck·단위테스트)

## 어설션 파일

`__tests__/m3-1129-h-item-id.test.ts`

## 착지 전 Playwright 실기 로그

단위 테스트만 실행됨. Playwright(브라우저 실기)는 실서버 연결 환경 필요 — **미실행·미검증**.
