M1-1218-A · relay #353 APPROVE · blocker 0 nit 5 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head a96ca6ba0e4228595e9b09f66001dc9d2eaa3d29

**쉬운 말 결론**
1. 정말 되나 — 됩니다. 실제 MEROS 재생 시험 17개 통과(1개는 원래 조건부 건너뜀)했고, 견본 앱(sample-toy)도 새 설정 파일만으로 떠서 응답 200 을 냈습니다.
2. 전과 똑같은가 · 안전한가 — 같습니다. MEROS 설정 값(주소 · 경로 · 포트 · 시험 DB 이름 보호)이 옛 코드와 글자까지 같고, 시험 DB 는 이번 시험이 만든 것만 지웁니다. 셸 명령이 새로 실행될 길은 없습니다.
3. 머지해도 되나 — 됩니다. 단, 바닥 값 파일 충돌 1줄은 **510**(main 502 + 새 시험 8)으로 풀어야 합니다.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/353#pullrequestreview-6401422208 (리포 · 번호 두 번 확인 · `curiocity-relay/pull/353` 맞음)
- 같은 계정이라 `--approve` 는 거절됨(`Can not approve your own pull request`) → COMMENT 리뷰 · 첫 줄 `판정: APPROVE` · commit_id = a96ca6ba0 (시작 때와 같은 head)

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | exit | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` | 0 | 파일 44 · 돈 시험 478 · 문제 0 |
| `node --test sim/core/replay/__tests__/boot-manifest.test.mjs` ×3 | 0 · 0 · 0 | 8/8 ×3 (흔들림 0) |
| sample-toy v3 기동(scratch 스크립트로 `bootBackends` 직접) | 0 | contract v3 · 레인 2 · 백엔드 1 · 포트 8199 · `/bulb/state` 200 · 내린 뒤 LISTEN 0 |
| v2 길 확인(scratch: manifest.json 없이 sim.config.json + manifest.yaml) | 0 | contract v2 · 백엔드 1 · boot 단계 1 · 주소/접두/토큰 경로가 v3 와 같음 |
| `node docs/plans/sim-contract-v3/check.mjs` | 0 | 견본 6/6 · 틀린 견본 6 잡음 · 실패 줄 0 |
| `bash scripts/sim-charter-check.sh --mode report` | — | PR 36 · main 36 |
| `npx playwright test -c scripts/__tests__/sim-replay` (1차) | 1 | 환경 오류 — 리뷰어 워크트리에 node_modules 없어 설정 로드 실패(ERR_MODULE_NOT_FOUND) · 시험 0 실행 |
| 같은 명령 (2차 · node_modules 연결 뒤) | 0 | **17 passed · 1 skipped** · 15.6m (PR 본문과 같은 수) |
| `gh pr checks 353` | — | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main a96ca6ba0` | 1 | 충돌 `.github/workflows/sim-unit-floor.txt` 1개(502 vs 478) — nit |
| `git merge-tree` pull/348/head vs #353 | — | 겹치는 파일 = sim-unit-floor.txt 하나 · 코드 겹침 0 |

- 끝난 뒤: 이번 시험 포트 8092 · DB `storeport_replay_8092_*` · 프로세스 0. 남아 있던 8090(+DB storeport_replay_8090_…) · 8393 · 8394 는 다른 세션(M0-1217-AB · M0-1217-PA · storeport-sim-wts) 것이라 손대지 않음. 리뷰어 워크트리 삭제 완료.
- sim-flow 103 은 이번 리뷰 [REQ] 밖이라 미실행(PR 본문 실측 103 passed 를 인용).

## 정리 안전 (DB 지우기)
- 옛 보호: 코어 정규식 `^▶ test DB: (storeport_replay_\w+)$`.
- 새 길: `sim/core/replay/stack.mjs:199` (log_pattern + drop_on_teardown 둘 다 있을 때만 등록) → `stack.mjs:236-241` `dropDb` 가 이번 부트 자기 로그(`stack.mjs:196` 에서 새로 비운 파일)에서만 이름을 찾고 `^\w+$` · postgres 아니면 안 지움.
- 보호 정규식은 `sim/apps/meros-pos-cd/manifest.json` `boot.steps[0].db.log_pattern` 으로 옮겨졌고 옛 것과 글자까지 같음. 재생은 `db_tag:'replay'`(`stack.mjs:126`)라 상시 `storeport_sim_*` 는 안 걸림 → 보호 빠지지 않음.

## 요구 대조 (queue/m0/M0-1217-AA.md [REQ])
1. Kyu 답 반영 · boot/backends 범위 — 됨 (`adapter-manifest.mjs` planBoot shared_id 한 번만 · 시험 `boot-manifest.test.mjs:81`)
2. stack 이 선언대로 · v3 먼저 · v2 계속 — 됨 (`stack.mjs:78,126` · `loadAdapterManifest`)
3. serve 백엔드 N개 — 됨 (`serve.mjs:126-127,194,1457`)
4. meros manifest.json v3 · 정본 스키마 · check.mjs — 됨 (check.mjs exit 0)
5. 승인한 길 초록 — 됨 (unit 478 · sim-replay 17/1 skip)
6. 망가뜨리기 2종 — 됨 (시험 `:90` · `:153`)
7. 범용 5항 — 1~4 해당 없음(해당 코드 변화 0) · 5 통과(charter 36 = 36)

## nit 5 (머지 막지 않음)
1. DB 지우기 보호가 어댑터 log_pattern 에만 기댐 — 코어에 "이름에 db_tag 포함" 안전띠 권함.
2. cmd 끼운 값에 공백이 있으면 인자가 갈라짐(셸 실행은 아님) — 공백 거부 권함.
3. floor 충돌은 510 으로.
4. `stack.mjs:130` 사이드카 이름 `bootstrap` 을 코어가 글자로 앎 — 없으면 reset 에 null.
5. v2 길로 재생하면 lock · DB 지우기 · fallback_seed 확인 없음 · db_tag 도 yaml 글자 그대로 — 지금 v2 재생 어댑터 0 이라 영향 없음 · v2+replay 는 멈추게 권함.

## Kyu 확인 항목
설계심이 전과 똑같이 뜨고 승인한 길이 그대로 걸림 (화면 변화 없음).

## 이연 순증감
+0 (새로 미룬 것 0 · 끝낸 미룬 것 0 · nit 5 는 리뷰 의견으로만 남김). 미검증: sim-flow 103(이번 [REQ] 밖).

## 기타
- 코드 수정 · 커밋 · push 0. 실채널 · 8094/8095 · Air 설치본 쓰기 0. 러너 폴더에는 PR ref fetch 만(만든 ref 2개는 지움) · `status/hubs.json` 변경은 러너 것이라 손대지 않음.
