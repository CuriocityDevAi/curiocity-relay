M0-1212-A · 원인 fallback seed 상품 4종에 thumbnail/images 가 아예 없음 · 상품 이미지 4/4 · 테스트 6/6 · PR #244

## 원인 표
| 가설 | 결과 |
|---|---|
| seed 에 이미지 자체 없음 | **해당** — `idr-seed.ts` 의 상품 4종에 thumbnail/images 필드 0 |
| URL 은 있는데 브라우저가 못 받음 (localhost·https 혼합) | 해당 없음 (URL 자체가 없었음) |
| POS 필드와 seed 불일치 | POS Sell 타일은 product.thumbnail 사용 · seed 가 안 채움. 재현: 8089/8093 기동 후 thumbnail 비우자 Kyu 스샷과 동일한 회색 4칸 |

## 고침
- `seed/img/*.svg` 4장(자체 생성 단색+상품명, 각 ~0.5KB) → seed 가 `thumbnail` + `images[0]` 에 data URI 로 주입. 출처 무관(https 상시·로컬 sim-try 둘 다), 혼합콘텐츠·localhost 문제 원천 없음.
- `sim-boot-storeport.sh` fallback_seed 분기에서만 `SIM_SEED_IMG_DIR` export → devdb_copy(MBP sim-try) 동작 무변경.
- 수정 파일: idr-seed.ts · seed/img/*.svg(4) · sim-boot-storeport.sh · scripts/__tests__/sim-seed-images.test.mjs · sim/apps/meros-pos-cd/__tests__/seed-images/{playwright.config,spec}.

## 테스트
- node:test 5/5 (정적 계약: 4종 seedImage · svg 존재/크기 · data URI · 분기 위치 · 비밀 무포함)
- Playwright 1/1: fresh 부팅(8093 BE + 8089 설계심)에서 Sell 이미지 4개 naturalWidth=240.
- Air 상시(8092/8094~8098) 미접촉. dev-db.env 사용·복사 없음.

## 전후 스샷
- 전: /Users/kyu.lee/.hub-runner/reports/m0/M0-1212-A/before.png (회색 4칸)
- 후: /Users/kyu.lee/.hub-runner/reports/m0/M0-1212-A/after.png (컬러 4칸)

## 참고 / 한계
- Playwright 는 relay 에 package.json 이 없어 ~/projects/pos-m1 의 playwright 로 실행(워크트리에 임시 node_modules 심링크 → 제거함). CI 편입은 하지 않음(범위 밖).
- 기동 시 `SIM_APP_ID=meros-pos-cd` env 가 필요(직접 호출 시 unbound variable) — 기존 동작, 미수정.
- 머지 후 Air 에서 반영되려면 시험 DB 가 재생성(seed 재실행)되는 재배포여야 함 — Kyu 확인 항목.

## 이연 순증감
순증 0 · 순감 0 (신규 이연 없음).
