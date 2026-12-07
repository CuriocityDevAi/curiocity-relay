M3-1207-M · PR #223 · STEP 실기 대기 표기 ✓ · 손/자동 나눔 ✓ · 정렬 ✓ · 회귀 0 ✓ · 테스트 55/55

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/223
브랜치: `fix/tower-step-waiting` → base: `fix/tower-hubqueue-claims` (M3-1207-L)

## 변경 요약

| 항목 | 결과 |
|---|---|
| REQ 1: STEP 실기 대기 표기 | ✓ 연결 프롬프트 전부 done → 청록 `실기 대기` / 진행 중이면 단계+스피너 유지 |
| REQ 1: `/` 검색 줄 동일 적용 | ✓ `renderUnifiedReqRow` 공용 — 검색도 동일 |
| REQ 2: 머리줄 손/자동 나눔 | ✓ `실기 대기 37 (손 27 · 자동 10)` |
| REQ 3: f 화면 최근 끝난 것 먼저 | ✓ `latestDoneAtMs` 기준 내림차순 |
| REQ 4: 테스트 | ✓ 55/55 pass |
| REQ 5: `--once` 캡처 | ✓ 아래 로그 |

## 변경 파일

- `scripts/watch/reqs-view.mjs`:
  - `computeHeadCounts` → `실기대기_손` / `실기대기_자동` 추가
  - `renderHeader` → `실기 대기 N (손 M · 자동 K)` 형식
  - `latestDoneAtMs(req, promptsByReqId)` 함수 추가
  - `renderReqsSection` f 모드 → 최근 done 먼저 sort
- `scripts/tower.mjs`: v1.47 → v1.48 · `--once` f 뷰 추가
- `scripts/__tests__/tower-reqs-format.test.mjs`: M3-1207-M 테스트 블록 추가

## --once 실행 로그

```
─ 허브 큐 (claim 폴백 실측)
  m0  M0-1207-S  43분 +19 (claim)
  m1  M1-1207-K  43분 +17 (claim)
  m2  M2-1207-M  44분 +17 (claim)
  m3  M3-1207-L  27분 +9 (claim)
  r0  R0-1207-AD  리포트 착지 · claim 미정리

─ 요구 (92건 · 미완 77 · 미발부 2 · 보류 4 · 재언급 15! · 실기 대기 37 (손 27 · 자동 10))  [f] 전체 · 원장 017ff94 · 28분 전 ⚠ 원장 지연
  REQ(요청일)     PX  MT  PRMPT          CTGR       STEP                PR#      DESC
  마지막 발부 28분 전  대기: Kyu 1 · 순서 1
  ⚠ 놀고 있는 허브 · 보낼 수 있는 미발부 1건 (예: R045)
  R068(12-04)  P0      —              설계심     —                   —
  R084(12-07)  P0      R0-1207-U+2    설계심     ✓(Done 5h46m)      #212   ← 진행 중 연결 있어 '실기 대기' 아님
  R088(12-07)  P0      M2-1207-M+7    POS        시작중              #546
  R018(11-30)  P1      —              설계심     —                   —
  R022(11-30)  P1      M0-1206-B+1    설계심     ✓(Done 39h7m)      —      ← 진행 중 연결 있어 '실기 대기' 아님
  ...
  이관 범위: 2026-11-30 이후 · 이전 미이관 122

─ 요구 [f] 실기 대기만 뷰
─ 요구 (92건 · 미완 77 · 미발부 2 · 보류 4 · 재언급 15! · 실기 대기 37 (손 27 · 자동 10))  [f] 실기 대기만 (37)
  REQ(요청일)     PX  MT  PRMPT          CTGR       STEP                PR#      DESC
  R006(12-01)  P1      M0-1207-R+1    설계심     실기 대기           #217   ← 최근 done 먼저
  R080(12-07)  P1  1!  R0-1207-Y+9    기타       실기 대기           #215
  R090(12-07)  P1      R0-1207-Y+3    기타       실기 대기           #215
  R078(12-07)  P0      R0-1207-Z+9    설계심     실기 대기           #216
  R072(12-06)  P0      R0-1207-U+2    설계심     실기 대기           #212
  ... (37건 전부 실기 대기 청록 표시)
```

## 테스트 결과

```
# tests 55
# suites 23
# pass 55
# fail 0
# duration_ms ~150ms
```
