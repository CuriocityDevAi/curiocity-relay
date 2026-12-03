# 진단 — M2-1203-M: 설계심 POS 영수증 옛 번호(No. R-) 원인

날짜: 2026-12-03  
진단자: Claude Code (M2 · hub-m2)

---

## 1줄 결론

**원인 = 옛 dist** · `dist fork sha = a7afef7 (Nov 30)` vs `fork master = 2cf6600 (Dec 3)` · 권장 = M1-1130-S를 fork master로 업데이트 후 dist 재빌드 + assemble 재실행

---

## REQ 1 — 설계심 POS 화면은 무엇을 띄우나

| 항목 | 값 |
|------|-----|
| 화면 종류 | 미리 빌드된 `dist` (캐시/정적) |
| dist 경로 | `~/curiocity-live/M1-1130-S/dist` |
| dist 만든 시각 | **2026-11-30 13:54** (파일 mtime) |
| dist 빌드 기준 fork 커밋 | `a7afef7` — `M1-1130-R · classifyPhoneStatus 3개 테스트에 칩 id 태그 추가` (Nov 30) |
| 어디에 선언 | `sim/apps/meros-pos-cd/sim.config.json` → `dist_default.pos` |
| 어떻게 사용 | `assemble.mjs` 가 `M1-1130-S/dist` 를 복사 → `sim-out/meros-pos-cd/pos/` → `sim-artifact/meros-pos-cd/pos/` |

**캐시 여부**: sim-out은 Dec 3 15:01에 재어셈블됐지만 `dist_default.pos` 소스인 `M1-1130-S/dist` 자체가 Nov 30에 고정돼 있어 재어셈블해도 같은 옛 dist가 복사됨.

---

## REQ 2 — 영수증 문자열 근거

```
파일: sim-artifact/meros-pos-cd/pos/_expo/static/js/web/__common-820499b39f7450b49631e45f206bee6d.js
패턴: "No. R-" — grep 결과 1건 (존재함)
```

```
RECEIPT_LINES_VENDORED_FROM = "d890f626"
```

`d890f626` = storeport commit **2026-11-29** (`M1-1129-C — partial_refund 전용 배너 라벨 분리`)  
→ 이 커밋 시점에는 `No. R-` 번호 형식 수정 전

fork master HEAD `2cf6600` 의 `lib/receipt-lines/index.ts`:
```
RECEIPT_LINES_VENDORED_FROM = "fe5f828b"
```

`fe5f828b` = storeport PR #533 · `M2-1203-A` 적용된 최신 commit — `No. R-` 제거됨

**dist fork sha vs fork master 비교**:

| | SHA | 날짜 | 영수증 번호 형식 |
|---|---|---|---|
| dist (`M1-1130-S`) | `a7afef7` | 2026-11-30 | `No. R-` 포함 (옛 형식) |
| fork master | `2cf6600` | 2026-12-03 | `No. R-` 제거됨 (신 형식) |

---

## REQ 3 — 손님 화면(CD)은 왜 맞게 나오나

CD dist 경로: `~/curiocity-live/G-S1-1130N/apps/customer-display/dist`  
CD는 **storeport** `apps/customer-display` 앱 (fork 無).

**둘이 다른 이유**:
- POS 영수증: fork의 `resolveReceiptLines`(`lib/receipt-lines`) 를 거쳐 출력 → `No. R-` 접두어 로직이 옛 dist에 그대로 번들됨
- CD 영수증: `display_id` · `pos_order_num` 필드를 CD snapshot에서 직접 읽어 렌더링 → `receipt-lines` 라이브러리 미사용 · 처음부터 `No. R-` 접두어 없음

---

## REQ 4 — 권장 수정안

### 즉시 수정 (1회성)

```bash
# 1) M1-1130-S 를 fork master 로 업데이트
cd ~/curiocity-live/M1-1130-S
git fetch origin
git reset --hard origin/master    # 2cf6600

# 2) POS dist 재빌드
pnpm expo export --platform web   # 또는 npm run build:web

# 3) sim 재어셈블
cd ~/projects/curiocity-relay
node sim/core/build/assemble.mjs apps/meros-pos-cd
```

### 근본 방지책 (규칙 1줄)

> **설계심 어셈블/기동 시 dist의 `RECEIPT_LINES_VENDORED_FROM`(빌드 기준 storeport SHA)이 storeport `origin/main` HEAD와 다르면 "POS dist 오래됨 · 재빌드 필요" 배너를 sim 화면에 표시하고 sim-boot.log 에 STALE 경고를 기록한다.**

구현 위치 후보:
- `assemble.mjs` 에서 dist 복사 시 `RECEIPT_LINES_VENDORED_FROM` 추출 → `git rev-parse origin/main` 과 비교 → 다르면 `[WARN] POS dist stale` stdout
- 또는 `sim/core/build/serve.mjs` 에서 `/sim-config.json` 응답에 `dist_stale: true` 추가 → 셸 머리 배지

동일 문제가 다른 앱에 번지지 않으려면:
- `sim.config.json` 에 `dist_version_check.env_key` 필드 선언 → `assemble.mjs` 가 각 앱별로 stale 여부 확인

---

## 타임라인 요약

| 날짜 | 이벤트 |
|------|--------|
| 2026-11-30 13:54 | M1-1130-S dist 마지막 빌드 (`a7afef7`) |
| 2026-11-30 22:48 | sim-artifact 최초 어셈블 |
| 2026-12-03 13:34 | fork PR #334 · #338 · #340 master 머지 (2cf6600) — `No. R-` 제거 + receipt-lines sync |
| 2026-12-03 15:01 | sim-out 재어셈블 — 그러나 `M1-1130-S/dist` 소스 미변경으로 옛 dist 그대로 복사 |
| 2026-12-03 (현재) | 설계심 POS 영수증에 `No. R-` 여전히 출력 |
