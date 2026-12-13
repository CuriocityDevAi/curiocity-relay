M1-1213-X · relay #271 · blocker 닫음 · 새 head a14c9d564b484c231a1a4b607f10fc3efda65c1d

## 쉬운 말 결론
- 인터넷이 20분 넘게 끊겼다 돌아오면 러너가 계속 막히던 문제를 고쳤다. 돌아온 뒤 첫 번째 확인에서 스스로 풀리고, CI 기록도 빠짐없이 올라간다.
- 리뷰어의 한 줄만으로는 모자랐다. 끊긴 동안 러너가 "사용량 한도 일시정지" 를 기록하면 똑같이 막혀서, 그 길도 함께 막았다.
- 임시 폴더 시험은 모두 통과했고 CI 도 초록이다. 머지는 안 했고, 실제 Air 러너에서는 아직 확인하지 않았다. R0 재검토가 필요하다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/271 (브랜치 M1-1213-V 에 커밋 1개 추가 · CI charter · dup-gate SUCCESS)

## 네 경우 + 하나 (임시 origin · HOME · relay 에서 실제 `safePull` · `pushHeartbeatIfDue` · `collectIsolatedReport` · `runClaim`)

"복귀 첫 tick" = 인터넷이 돌아온 뒤 처음 도는 한 번. 통과 조건: pull 성공 · behind 0 · ahead 0 · CI 줄 전부 origin 도착(중복 없음) · 로컬 깨끗.

| 경우 | 고치기 전 (`996364a8`) | 리뷰어 한 줄만 | 새 head |
|---|---|---|---|
| ① 끊김 20분 (12 tick) | 막힘 · CI 1/16 | 풀림 | 풀림 · CI 16/16 |
| ② 끊김 2시간 (60 tick) | 막힘 · CI 1/64 | 풀림 | 풀림 · CI 64/64 |
| ③ 끊긴 동안 origin 100커밋 앞섬 | 막힘 · behind 100 | 풀림 | 풀림 · CI 16/16 |
| ④ 끊긴 동안 일감 2개 끝냄 | 막힘 · 리포트와 done 미도착 | 풀림 | 풀림 · 리포트 2 · done 2 도착 |
| ⑤ 끊긴 동안 사용량 한도 일시정지 | 막힘 | **막힘** | 풀림 · 일시정지 기록 보존 |

**한 줄로는 충분하지 않았다.** 네 경우는 풀리지만, 끊긴 동안 러너가 `status/runner-pause.json` 을 커밋하면 "사람 파일 혼입" 으로 보고 pull 을 멈춘다(⑤ · #271 이전부터 있던 길).

## 고친 것 (`scripts/hub-runner-v8.11.mjs` 한 파일)
1. `RUNNER_SCOPE_PREFIXES` 에 `status/alerts/` 추가 (리뷰 제안 그대로)
2. `HUB_REPORT_PREFIXES` 에 `status/runner-pause.json` 추가
3. 셀프테스트 `--selftest-m1213x-outage` 추가 · preflight 목록 포함

선택지 · 채택 · 이유
- 일시정지 파일: (가) 러너 소유 목록 (나) merge 로 올리는 목록 → (나). (가) 는 `reset --hard` 때 일시정지가 사라진다.
- 셀프테스트 길이: 다섯 경우 전부는 47초라 preflight 의 항목당 60초 제한에 가깝다. preflight 는 ①과 ④⑤ 합친 것만(약 14초) 돌리고, 전부는 `--full` 로 돌린다.

## nit 판단
1. SIGKILL 로 사라진 줄이 자동으로 안 붙음 → **다음 일감**. pull 하는 짧은 순간에만 생기고 사본이 남는다. 부팅 때 복구하는 코드를 새로 넣어야 해 이 PR 에서는 위험이 더 크다.
2. 같은 분의 백업이 덮임 → **안 고침**. 덧붙이기 파일은 두 번째 사본이 첫 번째 줄을 포함한다. 초 단위로 바꾸면 정리 장치가 없는 폴더만 늘어난다.
3. self-update 옛 파일과 새 파일이 같은 경로 → **다음 일감**. 고칠 곳이 `lib/self-update.mjs` 등 이 일감의 파일 범위 밖이다.

## 돌린 것
- `--selftest-m1213x-outage` 고치기 전 exit 1(5건 실패) → 한 줄만 exit 1(⑤ 실패) → 새 코드 `--full` exit 0
- `--selftest-m1210a-state-reset` · `--selftest-m1210a-note-let` (12-10) exit 0 · `--selftest-m1213v-append-keep` exit 0
- `--selftest-selfupdate-preflight` exit 0 · 36항목 전부 status=0 (임시 clone · 임시 HOME · LANG 없음)
- `node --test scripts/__tests__/hub-runner-*.test.mjs` 34 통과 · 0 실패
- self-update: 임시 폴더에서 실제 `maybeSelfUpdate()` 실행(preflight 는 새 셀프테스트 하나로 좁힘)
  - 새 버전에서 고침 1 을 뺌 → `applied:false · preflight-failed` · 링크는 옛 것 그대로 · 교체 예약 없음 · 4초 뒤에도 프로세스 살아 있음
  - 정상 새 버전 → `applied:true` · 링크 교체

## 남는 것 · 미검증
- 실제 Air 러너에서의 동작은 미검증(머지 → self-update 뒤 확인 필요). 끊김은 origin 주소를 없는 경로로 바꿔 흉내 냈다. 응답 없이 매달리는 느린 연결은 안 돌려 봤다.
- 사람 파일이 러너 폴더에 들어와 pull 이 막히면, `queue/` 만 따로 받아 오면서 그 파일들이 stage 된 채 남는다(고치기 전 로그에서 확인). 그래서 사람 파일을 치워도 다음 claim 커밋까지 더 막힐 수 있다고 본다(코드로 추정 · 미검증). 끊김만으로는 이 길에 들어가지 않았다 → 다음 일감.

## 이연 순증감
+3 (새로 미룸 3: nit 1 · nit 3 · queue/ stage 잔재 − 끝낸 것 0)

돌고 있는 러너(launchd)와 `~/.hub-runner/` 는 이 리포트 파일 외에 건드리지 않았다.
