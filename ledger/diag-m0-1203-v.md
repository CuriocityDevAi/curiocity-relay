# 진단 — M0-1203-V · 설계심 8095 "No. R-" 재등장 · Queue 미표시

날짜: 2026-12-03

## 환경 (관찰 시점: 20:38~20:46)

| 항목 | 값 |
|------|-----|
| POS dist sha | `2cf6600` (fork HEAD = M2-1203-I 포함, 최신) |
| CD dist sha | `3760863` = `37608636` (#536 최신) |
| 8093 storeport sha | `37608636` (#536) · CWD `storeport-sim-wts/p8093-1796304686` |
| fork master HEAD | `2cf6600` ✓ 최신 |
| storeport main (로컬 `~/projects/storeport`) | `2c6b08e5` = #487 · **STALE** (11월 커밋, Dec 3 미반영) |
| sim-try 워크트리 HEAD | `57a996278` (runner heartbeat 13:27 UTC) |

## REQ 1 — SHA 현황

- **8095 POS sha**: `2cf6600` = fork master HEAD
  - 커밋: `fix(test): M2-1203-I — m3-1105-d receipt-no → queue-num (M2-1203-A 반영) (#340)`
- **8095 CD sha**: `3760863` = storeport #536
  - 커밋: `fix(receipt): M2-1203-Q — snapshot 에 pos_order_num(Queue #N) 포함 (#536)`
- **8093 sha**: `37608636` (#536) ← `storeport-sim-wts/p8093-1796304686` 워크트리, PID 19586, 20:32 기동
- 로컬 `~/projects/storeport`: `2c6b08e5` = #487 (STALE — sim-try는 `origin/main` fetch로 최신 사용)

## REQ 2 — POS bundle `2cf6600` 내 "No. R-" · Queue

| 항목 | 결과 |
|------|------|
| "No. R-" 하드코딩 | **0건** (없음) |
| `receipt_no: "No."` 레이블 | 존재 — `"No. " + server.receipt_no` 로 조합 렌더링 |
| Queue 블록 코드 | 존재 (5개 파일) — `show_queue: true` + `pos_order_num != null` 조건 |

**실증값 (curl `/admin/pos/receipts/rec_01M8Y21FECMKT67ERXJGZGB4Y2`):**
```
receipt_no     = "R-261203-0001"   ← 서버가 반환
pos_order_num  = None              ← receipt DB에 null 저장됨
```

**스냅샷 (`/admin/pos/registers/rss_.../snapshot`):**
```
snapshot.receipt.order.pos_order_num = None   ← receipt에 없음
snapshot.pos_order_num               = 1      ← 세션 레벨에는 존재
```

→ POS ReceiptCard: `receipt.pos_order_num = None` → Queue 미표시  
→ POS ReceiptCard: `"No. " + receipt.receipt_no` = **"No. R-261203-0001"** 표시

## REQ 3 — sim-out / sim-artifact 폴더 분리 여부

**폴더 공유 덮어쓰기: YES (확정)**

`assemble.mjs` line 105:
```javascript
const defaultOut = path.resolve(HOME, 'curiocity-live/sim-out', config.id);
// config.id = 'meros-pos-cd' (포트 없음)
```
`sim-try.sh`에서 `SIM_OUT` 미설정 → 모든 포트가 `~/curiocity-live/sim-out/meros-pos-cd/`를 공유.

오늘 덮어쓴 허브 리뷰 타임라인:

| 시각 (WIB) | 허브 | 포트 | POS sha | CD sha |
|------------|------|------|---------|--------|
| 18:33 | M2-1203-S | p8195 | 2cf6600 | 4bab308 |
| 18:40 | M2-1203-S | p8196 | 2cf6600 | 4bab308 |
| 19:17 | M3-1203-S | p8295 | 2cf6600 | (pos only) |
| 19:23 | M2-1203-U | p9095 | 2cf6600 | 4bab308 |

M3-1203-S 리포트 확인: "hub-runner(PID 7376)가 19:20에 구버전으로 sim-out 재조립. 수동으로 `node sim-try/sim/core/build/assemble.mjs apps/meros-pos-cd` 재실행."

**단, 영향 범위 주의**: fake server 제거(R-α2) 이후 `sim-out/server.mjs`는 영수증 API에 무관. 허브 덮어씀이 sim-out server.mjs를 오염시켜도 8093이 직접 처리하므로 영수증 로직에 영향 없음.

sim-artifact (`~/curiocity-live/sim-artifact/meros-pos-cd/`): Nov 30 22:48 고정 (오늘 갱신 없음). 폴더는 존재하나 오래됨.

## REQ 4 — Kyu sim-try 실행 시 storeport 갱신

`sim-boot-storeport.sh` line 182:
```bash
git -C "$STOREPORT_MAIN" worktree add --detach "$WT_DIR" "$REF"
```
`REF=origin/main` → fetch 후 최신으로 체크아웃.  
8093 워크트리 HEAD = `37608636` (#536) ✓ 최신으로 갱신됨.

sim-try 릴레이 워크트리: relay HEAD `57a996278` (13:27 UTC = 20:27 WIB), 최신 메인 반영.

## REQ 5 — 결론 표

| 항목 | 내용 |
|------|------|
| **직접 원인** | `receipt.pos_order_num = None` — register session race: `POST /tenders` 완료 시점에 `order.metadata.pos_order_num`이 미설정 → receipt DB에 null 저장 → Queue 미표시 |
| **"No. R-" 원인** | 서버가 `receipt_no = "R-261203-0001"` 반환 + POS ReceiptCard가 이를 `"No. " + receipt_no`로 렌더 (M2-1203-A의 on-screen ReceiptCard 반영 미완 가능성) |
| **확인된 M0-1130-H 경고** | "pos_order_num will be null if snapshot is new" — 신규 세션 첫 결제 시 order.metadata에 pos_order_num 미설정 |
| **폴더 공유** | sim-out/sim-artifact 포트 미분리 (assemble.mjs config.id 고정) → 허브 리뷰가 Kyu 세션 sim-out 덮어씀 가능. 단 영수증 로직 직접 영향 없음(fake server 제거됨). |
| **고칠 곳** | `tenders/route.ts`: order.metadata가 아닌 **register session snapshot의 pos_order_num**을 사용하도록 수정. 또는 tender 호출 전 order.metadata에 pos_order_num 선기록. |
| **고칠 허브 제안** | M0 (server-side tender/receipt race fix) |
| **Kyu 우회 명령** | `bash ~/projects/sim-try/scripts/sim-try.sh` 재시작 후 **새 주문 생성** (기존 rec_01M8Y21... 세션 폐기 후). 단, race condition이 여전하면 같은 증상 반복 가능. |
| **sim-out 분리 우회** | `SIM_OUT=~/curiocity-live/sim-out/meros-pos-cd-p8095 bash sim-try.sh` 로 포트별 out 분리 가능 (sim-try.sh에 SIM_OUT 명시 전달 시 assemble.mjs가 사용) |

## 17:10 ↔ 20:38 차이 근거

- 17:10 "No. R- 없었음": 당시 storeport는 #533 이전 세션 사용, 그 세션에서의 receipt에도 `receipt_no` 존재. POS bundle은 동일 `2cf6600`. **차이는 세션 DB의 receipt 데이터 (다른 register_session, 다른 order)** — 17:10 세션에서는 pos_order_num이 order.metadata에 정상 기록되었을 가능성.
- 또는: 17:10은 허브 리뷰가 sim-out을 덮어쓰기 전 세션. 20:38은 sim-out 덮어씀 후 재기동.
- **결정적 차이 확증 불가** (17:10 세션 워크트리 `p8093-1796292414` 삭제됨).
