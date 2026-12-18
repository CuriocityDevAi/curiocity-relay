M0-1217-AA · relay #353 · head a96ca6ba0 · replay 초록 17/18(1 skip · main 같은 spec · 미실행) · sim-flow 103 · CI 초록(charter · dup-gate · sim-unit)

쉬운 말 결론:
1. 설계심이 "무엇을 어떤 순서로 띄우고 서버가 몇 개인지"를 코드가 아니라 앱 설정 파일(manifest.json)에서 읽게 됐다. 이제 Wing · Todoboss · CareAgent 는 이 파일만 쓰면 붙는다.
2. MEROS POS · 손님 화면이 이 새 방식의 첫 앱이고, 이미 승인한 길이 그대로 초록이다(재생 17 통과 · 흐름 103 통과).
3. 화면은 전과 똑같다. Kyu 가 볼 것 = "설계심이 전과 똑같이 뜨고 승인한 길이 그대로 걸림" 하나.

막힌 것: 없음. (60분 상한 넘김 — 실기 시험 2벌이 다른 세션의 서버 띄우기와 허브 상한 3을 두고 겹쳐 두 번 환경 오류로 멈췄고, 풀이 빈 뒤 다시 돌려 초록 확인.)

## 바뀐 것
- `sim/core/replay/adapter-manifest.mjs`(새): manifest.json(v3 · contract sim-adapter/3) 먼저 · 없으면 v2(manifest.yaml + sim.config.json 옛 칸). `planBoot` = 띄울 순서 · 같은 shared_id 는 한 번만(Q1 자리) · 띄울 단계가 없는 백엔드는 이름을 대고 멈춤.
- `sim/core/replay/stack.mjs`: storeport 전용 줄(스크립트 경로 · 잠금 폴더 · DB 이름 정규식 · fallback_seed 검사 · SIM_STOREPORT_PORT) 제거 → `bootBackends()` 가 boot.steps[] 대로 포트 → cmd(셸 없이) → ready_signal → health → require → 정리(db drop · 사이드카).
- `sim/core/build/serve.mjs`: 백엔드 1개 가정 → backends[] N 개 · 경로 접두로 고름.
- `sim/apps/meros-pos-cd/manifest.json` · `sim/apps/sample-toy/manifest.json`(v3) 추가. meros 는 `--db-tag ${db_tag:-sim}` 로 상시/재생 한 줄.
- `specs/sim/manifest.schema.json` v0.8: 초안을 `$defs/v3` 로 편입 · contract 있으면 v3 · 없으면 `$defs/v2`. `specs/sim/CHANGELOG.md` v0.8 한 줄 단락.
- `docs/plans/sim-contract-v3/check.mjs`: 정본 스키마로도 검사(7줄 통과) + main 에서 빨강이던 channel 칸 이행 1줄 고침(견본 · config v3 스키마 각 1칸).
- 시험 `sim/core/replay/__tests__/boot-manifest.test.mjs` 8개 · `.github/workflows/sim-unit-floor.txt` 470 → 478.

## 실측 (돌린 명령 · 종료 코드 · 합계)
| 명령 | 이 가지 | main |
|---|---|---|
| node --test sim/core/replay/__tests__/boot-manifest.test.mjs | 8/8 · exit 0 | 새 파일 |
| cd sim && npm run test:unit | 초록 · 파일 44 · 478 · 문제 0 | 470 · 문제 0 |
| node --test scripts/__tests__/sim-replay-app.test.mjs | 2/2 | 2/2 |
| playwright -c scripts/__tests__/sim-replay | 17 passed · 1 skipped(ALSO_FORK_SHA 없음 조건) · exit 0 · 15.5m | 미실행(spec 동일 · 같은 skip 조건) |
| playwright -c scripts/__tests__/sim-flow (마지막 1회) | 103 passed · exit 0 · 14.6m | 103 |
| node docs/plans/sim-contract-v3/check.mjs | 실패 줄 0 | 실패 줄 1 |
| bash scripts/sim-charter-check.sh --mode report | TOTAL 36 | 36 |
| bash scripts/sim-schema-check.sh --mode report | B2 0 · P-6 OK | 같음 |
| sample-toy v3 기동 | contract v3 · 레인 2 · 백엔드 1 · /bulb/state 200 | — |
- 앞선 sim-replay 2회: #6 에서 환경 오류 `sim-boot-storeport 허브 동시 상한(3) 초과`(다른 세션 boot 2 + 이 시험 2) — 새 오류 문구 `백엔드 'app' 가 뜨지 않음 (단계 storeport · 프로세스 끝남)` 로 어느 백엔드인지 정확히 보고됨.
- 망가뜨리기(시험으로 편입): boot 단계 삭제 → `띄우는 boot 단계가 없는 백엔드: app` 빨강 · 백엔드 2개 중 하나 죽음 → `백엔드 'web' 가 뜨지 않음 (단계 web · 프로세스 끝남)` 한 줄.
- 로그: 세션 스크래치(replay-branch3.log · flow-branch.log) — 리포에 안 남김.

## 범용 5항
1. intake app 필드 — 이번 PR 은 intake 코드 안 건드림(변화 0).
2. 레인 수 무관 — 화면 · 사이드바 · 팝업 안 건드림. 새 코어 코드는 백엔드 N 개를 돎.
3. whereOf 레인 3 — 안 건드림(U5 · U14). sample-toy 는 main 그대로 레인 2(3레인 견본은 U14 몫).
4. 단계 사진 — 안 건드림.
5. 앱 이름 · 경로 — charter 36 = main 36. 새 코어 시험도 어댑터 이름 없이 폴더를 돎.

## 선택지 3줄
- yaml 읽기(설치) vs manifest.json(설치 0) → json 채택(계획서 9절 (a)).
- 정본 스키마 별 파일 vs manifest.schema.json 안 `$defs/v3` → 안에 넣음 · 최상위 required 는 두 판 공통 칸(옛 sim-schema-check 가 이 목록만 읽음 · version 필수는 v2 가지로). composition 은 U12 에서 최상위 required 를 풀 때까지 정본이 받지 않음.
- cmd 셸 실행 vs 셸 없이 → 셸 없이(자리표시 값만 끼움) · sample-toy 의 `VAR=x node …` 는 env 칸으로.

## 이연 순증감
- 새로 미룬 것 2: (a) main 기준 sim-replay 비교 실행(spec 동일이라 미실행) (b) composition 을 정본 스키마가 받게 최상위 required 풀기(U12).
- 끝낸 미룬 것 1: check.mjs channel 이행 빨강(main 실패 줄 1 → 0).
- 순증감 **+1**.
