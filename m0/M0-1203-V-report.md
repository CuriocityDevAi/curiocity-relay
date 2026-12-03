진단 · 8095 POS sha 2cf6600 · CD sha 3760863 · server sha 37608636 · 원인 register-session race: tender 시점 order.metadata.pos_order_num null → receipt.pos_order_num=None → Queue 미표시, receipt_no=R-261203-0001 → No.R- 표시 · 폴더 공유 덮어쓰기 Y

## SHA 현황

| 대상 | sha | 비고 |
|------|-----|------|
| 8095 POS dist | `2cf6600` | fork master HEAD ✓ 최신 |
| 8095 CD dist | `3760863` | storeport #536 ✓ 최신 |
| 8093 storeport | `37608636` | storeport #536 ✓ 최신 |
| fork master | `2cf6600` | ← POS sha 일치 |
| storeport main (로컬) | `2c6b08e5` | #487 STALE — sim-boot이 origin/main 직접 사용하므로 무관 |

## "No. R-" 원인

POS 번들(`2cf6600`)에 "No. R-" 하드코딩 **없음**.  
레이블 객체: `receipt_no: "No."` → 런타임에 `"No. " + server.receipt_no` 조합.  
서버가 `receipt_no = "R-261203-0001"` 반환 → 화면에 **"No. R-261203-0001"** 표시.

## Queue 미표시 원인 (직접 원인)

POS 번들 Queue 조건: `show_queue === true && pos_order_num != null`.

curl `/admin/pos/receipts/rec_01M8Y21FECMKT67ERXJGZGB4Y2`:
```
receipt_no    = "R-261203-0001"
pos_order_num = None   ← receipt DB에 null 저장
```

curl `/admin/pos/registers/rss_.../snapshot`:
```
snapshot.receipt.order.pos_order_num = None   ← receipt에 없음
snapshot.pos_order_num               = 1      ← 세션 레벨에는 존재
```

**Race**: `tenders/route.ts:1564` — `order.metadata.pos_order_num` 읽는 시점이 너무 이름.  
register session 생명주기가 `order.metadata.pos_order_num`을 비동기로 기록하므로,  
`POST /tenders` 완료 시점엔 null → receipt DB에 null 저장 → Queue 영원히 미표시.

경고 (코드 내): `tenders/route.ts:1292` — `[M0-1130-H] pos_order_num will be null if snapshot is new`

## 폴더 공유 덮어쓰기

`assemble.mjs:105`:
```javascript
const defaultOut = path.resolve(HOME, 'curiocity-live/sim-out', config.id);
// config.id = 'meros-pos-cd' (포트 없음)
```

모든 포트(8195, 8196, 8295, 9095, 8095)가 `~/curiocity-live/sim-out/meros-pos-cd/` 공유.  
M3-1203-S 리포트: "hub-runner(PID 7376)가 19:20에 구버전으로 sim-out 재조립."  
단, fake server 제거(R-α2) 이후 sim-out/server.mjs는 영수증 API에 무관 — 폴더 덮어씀이 직접 원인 아님.

오늘 덮어쓴 타임라인:

| 시각 (WIB) | 허브 | 포트 |
|------------|------|------|
| 18:33 | M2-1203-S | p8195 |
| 18:40 | M2-1203-S | p8196 |
| 19:17 | M3-1203-S | p8295 |
| 19:20 | (hub-runner 자동) | — |
| 19:23 | M2-1203-U | p9095 |
| 20:38 | Kyu 재기동 | p8095 |

## 고칠 곳

| 항목 | 내용 |
|------|------|
| **직접 원인 파일** | `apps/commerce-core/src/api/admin/pos/orders/[id]/tenders/route.ts:1564` |
| **수정 방향** | `order.metadata`가 아닌 register session snapshot의 `pos_order_num` 사용. 또는 tender 호출 전 `order.metadata.pos_order_num` 선기록. |
| **고칠 허브 제안** | M0 (server-side tender/receipt race fix) |
| **폴더 분리 파일** | `apps/meros-pos-cd/assemble.mjs:105` — `config.id` 대신 `config.id + '-p' + port`로 경로 분리 |

## Kyu 우회 명령

```bash
# 새 주문 생성 (기존 세션 폐기)
bash ~/projects/sim-try/scripts/sim-try.sh
```

race condition이 여전하면 같은 증상 반복 가능.  
포트별 sim-out 분리 우회:
```bash
SIM_OUT=~/curiocity-live/sim-out/meros-pos-cd-p8095 bash ~/projects/sim-try/scripts/sim-try.sh
```
(receipt race는 별도 수정 필요)
