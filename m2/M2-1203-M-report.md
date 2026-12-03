원인 = 옛 dist · dist fork sha a7afef7 (Nov 30) vs master 2cf6600 (Dec 3) · 권장 M1-1130-S를 fork master로 업데이트 후 dist 재빌드 + assemble 재실행 · 진단 commit a326bcd3d (relay main)

## 진단 요약 (M2-1203-M)

### REQ 1 — 설계심 POS 화면은 무엇을 띄우나

- **미리 빌드된 dist** (캐시 고정)
- 경로: `~/curiocity-live/M1-1130-S/dist`
- 만든 시각: **2026-11-30 13:54**
- 빌드 기준 fork SHA: `a7afef7` (Nov 30 · "M1-1130-R")
- 선언 위치: `sim/apps/meros-pos-cd/sim.config.json` → `dist_default.pos`
- assemble.mjs 가 M1-1130-S/dist 를 sim-out → sim-artifact 로 복사
- **Dec 3 15:01 재어셈블도 M1-1130-S/dist 소스 미변경 → 같은 Nov 30 dist 복사됨**

### REQ 2 — 영수증 문자열 근거

- dist 안 `No. R-` grep: **존재** (`__common-820499b39f7450b49631e45f206bee6d.js`)
- `RECEIPT_LINES_VENDORED_FROM = "d890f626"` = storeport 2026-11-29 commit (`M1-1129-C`)
  - 이 시점 = receipt 번호 형식 수정(M2-1203-A) 이전
- fork master `2cf6600` 의 `RECEIPT_LINES_VENDORED_FROM = "fe5f828b"` (Dec 3 · 수정 후)
- dist SHA `a7afef7` ← fix 커밋 `2a1d532`(Dec 3) 보다 앞 → `No. R-` 로직 그대로 번들

### REQ 3 — 손님 화면(CD)은 왜 맞게 나오나

- CD dist: `G-S1-1130N/apps/customer-display/dist` = **storeport** `apps/customer-display` (fork 아님)
- CD 렌더러는 `resolveReceiptLines` / `lib/receipt-lines` 미사용
- CD는 snapshot의 `display_id` · `pos_order_num` 를 직접 렌더링 → 처음부터 `No. R-` 없음
- **POS와 CD가 다른 이유**: POS는 fork의 receipt-lines 라이브러리(옛 dist 번들), CD는 storeport 직접 렌더링

### REQ 4 — 권장 수정안

**즉시**:
```
1. M1-1130-S → git reset --hard origin/master (2cf6600)
2. pnpm expo export --platform web  (dist 재빌드)
3. node sim/core/build/assemble.mjs apps/meros-pos-cd  (재어셈블)
```

**규칙 1줄**: 설계심 assemble/기동 시 dist의 `RECEIPT_LINES_VENDORED_FROM`(빌드 기준 storeport SHA)이 storeport `origin/main` HEAD와 다르면 "POS dist 오래됨 · 재빌드 필요" 경고를 sim-boot.log + 셸 머리 배지에 표시한다.

## 결과물

- ledger: `curiocity-relay/ledger/diag-m2-1203-m.md` (commit a326bcd3d · relay main push 완료)
