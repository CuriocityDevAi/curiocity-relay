PR #121 · --once 캡처 ✓ · 테스트 16/16 · 데이터 없는 칸 0 · 놀고 있는 허브 경보 ✓

# M0-1202-C · ci-watch 「요구」 구역 R3 — 화면에 실제로 띄우기

- 브랜치: `feat/ci-watch-reqs-r3` (6baab0cc5)
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/121 (머지 금지 — 사용자 실기 확인 후 T0 에 "착지" 지시)
- plan: `plans/ci-watch-reqs-20261202.md` §7 + 승인 시안 (Kyu 16:49 · 16:54)
- 원장 대사: plans/ci-watch-reqs-20261202.md R3 · #119 머지 9287f9b (reqs.jsonl 41건) · decision-req-tracking-20261202 16:49 승인 · 16:54 미발부 이유·경보 · decision-ciwatch-sim-trace-20261202 (🧪 · 채널 줄) · Kyu 16:17 데이터 실존 원칙

## 핵심 결과 (REQ 요약)

| REQ | 결과 |
|---|---|
| 계획서 R3 reqs-view.mjs · ci-watch.mjs 1회 호출 | ✓ `scripts/watch/reqs-view.mjs` 신규 · `scripts/ci-watch.mjs tick()` splice 1 곳 |
| 머리: 미완·미발부·보류·🔴 집계 + 원장 커밋 시각·sha·n초 전 (60/300초 색) | ✓ `renderReqsSection` + `headColorForAge` |
| 오케 줄: 마지막 발부 · wait_reason code 별 집계 · ⚠이유없음 | ✓ `groupWaitReasons` · `gitLastCommit(queue)` |
| "다음 깨어남" 미렌더 (출처 없음) | ✓ T-NODATA |
| 기본 8줄 · 정렬 = 우선순위 → 🔴 → 미발부 경과 | ✓ `sortReqs` · `REQS_DEFAULT_ROWS=8` |
| 줄 = 🧪 · ID · 분류 · 제목 · 요청일 · 우선 · 상태 · 경과 · 이유 · 🔴 · ✎ | ✓ `renderRow` |
| 미발부 ≥1일 빨강 | ✓ T-OVER1D |
| 하단: 이관 범위 · 이전 미이관 N 실제 집계 | ✓ `estimatePreTransferMissing` (ledger decision-*-2026[01] 파일 vs reqs source) |
| ⚠ 놀고 있는 허브 자동 경보 | ✓ `anyHubRunning` + `sendableUnissued` |
| 거짓 금지: ledger 없음/깨짐 → "요구 (원장 미생성/오류)" 한 줄만 | ✓ T-EMPTY |
| 데이터 없는 칸 렌더 0 (스냅샷 테스트) | ✓ T-NODATA |
| `node scripts/ci-watch.mjs --once` 출력 PR 본문 | ✓ 한글 폭 정렬(CW-RENDER) 깨짐 0 |
| 단축키 (d·l·/·f) | ⏸ R6 로 유예 (이번 범위 밖) |
| 실행 중인 ci-watch 종료 금지 | ✓ (사용자 ci-watch 미정지) |

## 캡처 (--once · 실 원장 41건)

```
─ 요구 (41건 · 미완 39 · 미발부 31 · 보류 2 · 🔴 8) · 원장 9287f9b · 3시간 전 ─
  마지막 발부 3시간 전  대기: Kyu 1 · 보류 7 · 결과 23
     R001 P0 🔴🔴     설계심   자유 테스트 / 시나리오 테스트 두 …  12-01  미발부 1.3일   결과
     R002 P0 🔴🔴     설계심   맵 색 4단계(무채·노랑·초록·빨강) +… 12-01  미발부 1.3일   결과
     R003 P0 🔴🔴     설계심   안 가본 길 / 테스트한 길 구분 (⑧)    12-01  미발부 1.3일   결과
     R013 P0 🔴🔴     설계심   ⑦ 하단 단계 기록 → 맵 통합 · 말풍…  12-01  미발부 1.3일   결과
     R034 P0          설계심   🔴 S8 — 단계 기록 → 프로세스 맵 통… 12-02  미발부 0.2일   결과
     R018 P1          설계심   바뀐 지점 눈에 띄게 + 흐름 글 요약   11-30  미발부 2.3일   보류
     R017 P1          설계심   승인 흐름 = 자동 테스트 대본 · 승…  11-30  보류
     R019 P1          설계심   확인 완료 경로의 테스트 데이터 보…  11-30  미발부 2.2일   보류
  이관 범위: 2026-11-30 이후 · 이전 미이관 122
```

- 머리 노랑 = 마지막 원장 커밋 3시간 전 (300초 초과) → 노랑 (headColorForAge)
- 미완=39 (완료 2 + 대체됨 0 제외) · 미발부=31 (state_manual=null + queue 없음) · 보류=2 · 🔴=8 (R001·R002·R003·R013 각 2개) — ledger 실측과 일치
- 오케 줄 수치 = ledger 미발부 집계 (Kyu 1 · 보류 7 · 결과 23 = 31) — `wait_reason code ≠ 없음` 전수 확인
- 놀고 있는 허브 경보 미표시 이유 = 현재 m0·m1·m2 모두 current 보유 (busy) → 설계 의도대로 미발동
- 이관 범위 하단 = 11-30 이전 ledger/decision-* 122개 (reqs source 에 미등재)

## 파일 변경 (5)

```
 docs/feature-map.yaml               | 추가: ci-watch.reqs.reqs-view (L1)
 scripts/ci-watch.mjs                | v1.31→1.32 · tick() splice · --once 요구 구역 출력
 scripts/test/reqs-view.test.mjs     | 신규 · 16 케이스
 scripts/watch/reqs-view.mjs         | 신규 · 순수 렌더 + collectReqsData()
 specs/screens/ci-watch.md           | CW-REQS 1행 · 구역 순서 갱신 · 이력 1 줄
```

총 +747 / -6 (파일 5건).

## 테스트

### 신규 `scripts/test/reqs-view.test.mjs` — 16/16 ✓

| 케이스 | 커버 |
|---|---|
| T-EMPTY × 2 | 원장 미생성 · JSON 깨짐 → "요구 (원장 미생성/오류)" 한 줄만 (body 0줄) |
| T-NODATA | "다음 깨어남" 등 출처 없는 칸 아예 렌더 0 |
| T-HEAD × 2 | 미완·미발부·보류·🔴 집계 정합 · 머리줄 포맷 |
| T-SORT | 우선순위 → 🔴 → 미발부 경과 정렬 (P0 두 레코드 중 🔴 많은 쪽 먼저, 🔴 같으면 오래된 asked_at 먼저) |
| T-OVER1D | 미발부 ≥1일 경과 → 빨강 ANSI 코드 적용 (<1일은 회색) |
| T-IDLE-HUB × 3 | 허브 전원 쉼 + 보낼 수 있는 미발부 ≥1 → 1줄 경보 · wait_reason code=Kyu/보류 는 "보낼 수 있음" 에서 제외 |
| T-BUSY-HUB | 허브 하나라도 current 있으면 경보 없음 |
| T-WAIT-GRP | wait_reason code 별 집계 + 미발부 중 wait_reason 없음 → ⚠이유없음 카운트 |
| T-WIDTH × 2 | CW-RENDER 한글 2칸 폭 · 모든 줄 termW 이내 · 기본 8줄 |
| T-CLASSIFY | state_manual + queue 파일 유무로 상태 결정 |
| T-ANYHUB | 허브 current 판정 pure |

### 전체 스위트

- `node --test scripts/test/*.mjs` → **699/704 통과** (5 pre-existing fail · 본 변경 무관)
- 사전 fail 목록: T-Q1 · T-W6 (ci-watch-v2.test.mjs · pre-existing 레이아웃 v2) · M0/M2/M3 fixture (ci-watch-w123.test.mjs · pre-existing GH 상태 매칭)
- 같은 base(87b568eb3) 에서 stash 후 실측해도 **동일 5건** fail — 본 PR 과 무관성 확인

## 커밋

```
6baab0cc5 feat(ci-watch): M0-1202-C — 「요구」 구역 R3 (CW-REQS · v1.32)
```

커밋 메시지 느낌표(!) 미포함 · docs/feature-map.yaml 갱신 포함 · `processes: [ci-watch.reqs, ci-watch.reqs.reqs-view]` 명시.

## 남은 라운드 (범위 밖)

- R4: 모순 ⚠ 7종 + 신선도 띠 강화 (computeReqAnomalies)
- R5: scanR0Reviews "리뷰 101분" 거짓 버그 수정 + `r` 키 fetch 가드 해제
- R6: 단축키 d·l·/·f + 상세 모달
- R7: 반영 지연 ≤30초 실측 + 운용 가이드

/exit
