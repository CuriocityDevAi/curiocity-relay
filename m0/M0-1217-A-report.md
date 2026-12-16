M0-1217-A · 막힘 · storeport #594 · 넘김 구현·시험 완료, PR CI 는 이 PR 과 무관한 main 고장(upstream STALE 43일)으로 빨강

쉬운 말 결론:
1. iMac 이 통째로 꺼지면 클라우드 감시 잡(매시 7분)이 15분 넘게 멈춘 PR 검사를 취소하고, 가벼운 검사를 GitHub 클라우드에서 다시 돌리게 했다. 하루 8건 상한은 heavy-cloud 와 같은 카운터를 쓴다.
2. 시험에서 세 경우를 확인했다. (가) iMac 이 켜져 있으면 아무것도 안 함 (나) 꺼지면 클라우드로 넘기고 카운터가 1 늘어남 (다) 상한에 닿으면 넘기지 않고 요약에 남김. 넘김 시험 26/26, 기존 배차 시험 53/53 통과. 실제 PR CI 에서도 가벼운 잡이 평소대로 iMac 에서 돌았다.
3. 오케가 볼 것: PR CI 의 `markers-and-forbidden` 이 실패한다. external-refs 4개가 마지막 갱신 뒤 43일이 지나서(임계 42일)이고, main 도 같은 이유로 빨강이다. external-refs 를 갱신하는 별건이 필요하다. 머지한 뒤에는 `gh workflow run light-cloud-fallback.yml -f dry_run=true` 로 판단만 실측할 것.

막힘: PR CI 초록 — `scripts/upstream-tracking-check.sh` 가 날짜 때문에 실패 (이번 범위 밖 · external-refs/*/README.md last_rebase 갱신). 풀 수 있는 쪽: 오케가 external-refs 갱신 티켓을 발부하거나 Kyu.

## 1. 현황 (변경 전 · origin/main 76ed551)
- 가벼운 잡(필수 체크): `.github/workflows/ci.yml:43` markers-and-forbidden · `:76` changes-filter · `:158` route — 셋 다 `runs-on: [self-hosted, curiocity-mac-light]`
- heavy 클라우드 관문(가벼운 러너): `ci.yml:205` · `:250` (heavy-mac-pos/cd, cloud_attempt 일 때 curiocity-mac-light)
- heavy-cloud 잡: `ci.yml:284-315` (ubuntu-latest · timeout 55)
- 넘김 판단: `.github/scripts/route-heavy.sh` (#590 · M0-1214-P). 멈춤 판단 `_heavy_queue` :160-189 (STALL_SEC=900), 하루 한도 `CLOUD_DAILY_LIMIT=8` :51, 카운터 `_cloud_today` :194-253
- 카운터가 있는 곳: 따로 저장하지 않는다. GitHub API 로 그날(WIB) ci.yml 실행 잡을 매번 센다. 세는 것은 heavy-cloud 잡(러너를 받은 것) + route 의 "Reserve cloud slot" step(시작 전 예약)이고, + relay `ci/cloud-quota/<날짜>.json` extra 를 더하며, + PARTNER_REPO 합산이다.
- 핵심 원인: route 자체가 curiocity-mac-light 에서 돌아서, iMac 이 꺼지면 heavy-cloud 넘김도 작동하지 못했다.
- 기타 가벼운 워크플로(필수 아님): cancel-on-close · ci-summary · docker-build-pr · feature-map-check · linux-check · runner-watch · stale-deferred · workflow-lint (전부 curiocity-mac-light). ruleset main-ci-green 필수 = route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd (전부 ci.yml)

## 2. iMac 러너 이름 · 라벨 (실측 `gh api repos/CuriocityDevAi/storeport/actions/runners` · 03:2x WIB)
| 이름 | 상태 | 라벨 |
|---|---|---|
| ci-box-storeport-heavy-imac | online | self-hosted,curiocity-mac,curiocity-mac-imac |
| ci-box-storeport-light-imac | online | self-hosted,curiocity-mac-light |
| Youngkyus-MacBook-Pro-M1 (MBP) | offline | self-hosted,macOS,ARM64,curiocity-mac,curiocity-mac-mbp |
| curiocity-mac-light (MBP 옛 러너) | offline | self-hosted,macOS,ARM64,curiocity-mac-light |
relay 기록 정합: `ledger/decision-imac-ci-expand-20261126.md:15` (curiocity-mac-light ↔ ci-box-storeport-light-imac).

## 3. 고친 것 (가지 M0-1217-A · 커밋 d995df5)
- `.github/workflows/light-cloud-fallback.yml` (새 파일): ubuntu-latest, cron `7 * * * *`, 권한 actions:write · pull-requests:read. 끄기 = 저장소 변수 `LIGHT_CLOUD_FALLBACK=off`
- `.github/scripts/light-fallback.sh` (새 파일): ci 의 가벼운 잡이 900초 넘게 기다리고, 저장소 어디에도 가벼운 잡이 돌고 있지 않으면 → `route-heavy.sh --quota` 로 같은 카운터를 읽고 → 멈춘 실행 취소 → `gh workflow run ci.yml --ref <branch> -f light_runner=cloud -f pr_number=N`. draft · fork · push · 같은 커밋으로 이미 넘긴 것 · 사용 건수를 못 읽음 · 지출 막힘이면 넘기지 않는다.
- `.github/workflows/ci.yml`: workflow_dispatch 입력 light_runner · pr_number. 가벼운 잡 3개와 관문 2개의 runs-on = `fromJSON(inputs.light_runner == 'cloud' && '"ubuntu-latest"' || '["self-hosted","curiocity-mac-light"]')`. route 에 IMAC_OFFLINE을 넘기고, IS_PR · PR_NUMBER · docs_only 를 pr_number 로 판단한다.
- `.github/scripts/route-heavy.sh`: 카운터가 ubuntu 에서 돈 markers-and-forbidden(=넘김 실행 1건)도 센다(event 필터 제거). `--quota` 모드와 `IMAC_OFFLINE` (MBP 우선은 유지 → 클라우드 · 한도 · 시험 수 상한 · 지출 막힘 그대로).
- `.github/scripts/route-heavy.test.sh` (경우 10개 추가) · `.github/scripts/light-fallback.test.sh` (새 파일 · 26개)

선택지/채택/이유 (PR 본문에도 있음):
- 판단 주체: A ci.yml 클라우드 router / B 클라우드 감시 cron / C 허브 러너 → B. A 는 모든 실행이 클라우드를 쓰고 지출 한도에 막히면 CI 전체가 멈춘다. C 는 범위 밖이다.
- 주기: 20/30/60분 → 60분. 감시 자체도 요금이 나온다(하루 약 24분 · 한 달 약 720분 예상). 감시 실행은 8건에 세지 않는다.
- 공통화: 복사 / 공통 파일 분리 / `--quota` 모드 → `--quota`. 카운터가 한 곳에만 있고 바뀌는 범위가 가장 작다.

## 4. 시험 (실제 친 명령 · 종료 코드)
- `bash .github/scripts/light-fallback.test.sh` → exit 0 · **26 통과 / 26 전체**
  - (가) 가벼운 잡이 도는 중 → 호출 없음 · "iMac 온라인" / 줄 없음 / 15분 안 된 대기 → 호출 없음: PASS
  - (나) 오프라인 · 사용 0 → `cancel 1; dispatch ci.yml -R test/repo --ref br1 -f light_runner=cloud -f pr_number=1` · 요약 "(1/8)": PASS. heavy1+light1 → "(3/8)": PASS. PR 2개 → (1/8)·(2/8): PASS
  - (다) heavy 8건 → 호출 없음 · "상한 도달 (8/8)": PASS. heavy7+light1 → 상한 도달: PASS. 한도-1 에 PR 2개 → 1개만 넘김 + "상한 도달 (8/8)": PASS
  - 그 밖에 draft · fork · push · 이미 넘김 · 사용 건수 못 읽음 · 목록 못 읽음 · DRY_RUN · 재실행 실패 → PASS. ci.yml 러너 식 · IMAC_OFFLINE · 감시 워크플로 어설션 9개 PASS
- `bash .github/scripts/route-heavy.test.sh` → exit 0 · **53 통과 / 53 전체** (기존 43 + 신규 10: 가벼운 클라우드 1건 = 한도 · iMac 가벼운 잡은 안 셈 · 러너를 받기 전 취소는 안 셈 · 막힘 판정 유지 · IMAC_OFFLINE→cloud · IMAC_OFFLINE 에 한도 다 씀 → iMac · MBP 2건 · --quota 출력 "2 8 false" · --quota API 실패 = exit 1)
- 회귀 확인: 옛 route-heavy.sh 에 새 시험을 돌리면 47/53 (새 경우 6개 FAIL) → 새 시험이 변경을 실제로 잡는다
- `bash .github/scripts/route-heavy.sh --test` → 10/10 (변경 전과 같음)
- `actionlint 1.7.7 -shellcheck= ci.yml light-cloud-fallback.yml` → exit 0
- `bash scripts/naming-check.sh` → exit 0

## 5. PR 자체 CI
- PR: https://github.com/CuriocityDevAi/storeport/pull/594
- ci 실행: https://github.com/CuriocityDevAi/storeport/actions/runs/49897046578
  - route ✅ · changes-filter ✅ (러너 ci-box-storeport-light-imac · 라벨 self-hosted,curiocity-mac-light → 평소 동작 불변 실측)
  - markers-and-forbidden ❌ — Upstream tracking STALE: 4건 last_rebase=2026-11-04 · 43일 > 42일. main 실행 49890774610 도 같은 실패 (이 PR 과 무관)
  - heavy-mac-pos/cd · heavy-cloud = skipped (markers 실패 때문)
- workflow-lint/actionlint ✅ · feature-map-check(check) ✅
- 같은 내용을 PR 코멘트로 남김

## 6. 미검증
- 실제로 iMac 이 꺼졌을 때의 끝-끝 동작: 지시대로 러너를 끄지 않았고, schedule 워크플로는 main 머지 뒤에만 돈다. 머지 뒤 `gh workflow run light-cloud-fallback.yml -R CuriocityDevAi/storeport -f dry_run=true` 로 실측할 것
- 넘김 실행(workflow_dispatch)에서 dorny/paths-filter 가 기본 브랜치 대비로 변경을 잡는지 (실행 안 해 봄)
- `pnpm run check:pr`: 워크트리에 node_modules 가 없어 돌리지 않음 (CI 파일만 바뀐 변경)
- 감시 cron 의 실제 요금 (예상치만 있음)

## 7. 이연 순증감
+1 (새로 미룬 것 1 = 머지 뒤 dry_run 실측 · 끝낸 미룬 것 0). 별도로, 이 PR 이 만든 것이 아닌 막힘 1건(external-refs STALE)을 오케에 회부.

워크트리: ~/curiocity-live/storeport-wts/M0-1217-A (가지 M0-1217-A · HEAD d995df5)
