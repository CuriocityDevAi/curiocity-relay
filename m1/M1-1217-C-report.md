M1-1217-C · 착지 · relay PR #316 · 원장 자동 동기화(Kyu 할 일 한 곳 · 끝나는 조건 · 10분마다 기계가 닫음 · 검사기 CI) — CI 초록 · 시험 23/23

**쉬운 말 결론**
1. 무엇이 바뀌었나: Kyu 할 일은 이제 kyu_todo 한 곳에만 있고(held 에 따로 두면 CI 빨강), 항목마다 "무엇이 되면 끝인지"(PR 머지 · claim done · 채널 승인 · 파일 · manual)가 적혀 Air 의 ledger-sync 가 10분마다 확인해 저절로 닫는다. 낡거나 어긋나면 plan.json health 칸과 ledger/ledger-alerts.md 에 경고가 남는다.
2. 시험에서 확인된 것: 가짜 relay 사본에서 ① PR 머지 → 닫힘 ② claim done → 닫힘 ③ 두 번 돌려도 커밋 0 ④ OFF 면 아무것도 안 함 ⑤ push 경합 → 다시 받아 재시도 — 전부 통과(23/23). 진짜 gh 로 dry-run 하면 첫 회차에 4개가 다음 단계로 넘어간다.
3. 머지 뒤 오케가 할 일: Air 에서 `bash scripts/ledger-sync-install.sh --load` 한 번 → `ds sync status` 로 "켜짐" 확인. (이 일감은 launchd 를 설치하지 않았음)

## 링크
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/316 (가지 M1-1217-C · 머지 안 함)
- CI: ledger-check pass https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49903213877 · sim-unit pass https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49903213780 · charter/dup-gate pass https://github.com/CuriocityDevAi/curiocity-relay/actions/runs/49903213893

## 건드린 파일 (relay)
scripts/ledger-sync.mjs (새) · scripts/ledger-check.mjs (새) · scripts/launchd/com.curiocity.ledger-sync.plist (새) · scripts/ledger-sync-install.sh (새 · 설치/--load/--remove/on/off/status) · scripts/ds.sh (sync 하위 명령 2줄 + 도움말 1줄) · .github/workflows/ledger-check.yml (새) · scripts/__tests__/ledger-check.test.mjs · scripts/__tests__/ledger-sync.test.mjs (새) · ledger/plan.json (이행 1회) · docs/ledger-plan.md (새)
안 건드림: scripts/hub-runner.mjs · sim/** · scripts/sim-channel-watch*

## plan.json 을 읽는 기존 곳 (grep "plan\.json") · 하위 호환
scripts/tower.mjs · scripts/plan-drift.mjs · scripts/watch/plan.mjs · plan-drift-core.mjs · held-conditions.mjs · kyu-todo.mjs · plan-freshness.mjs · tower-export.mjs · tower-v4.mjs · origin.mjs · (archive.mjs 는 plan 객체를 받아 씀) · 시험 tower-origin/tower-computed/tower-v4.test.mjs
- 새 칸(id · resolves_when · then · ref · health)은 모두 "덧붙임" — validatePlan 문제 0 · readPlan 이 항목을 버리지 않음 (ledger-check.test.mjs 에 어설션)
- held[].id 는 tower 가 보유 줄 번호로 그대로 보여 줌(H-1217-NN). 일감 ID 꼴(M1-1217-C)과 안 겹쳐 오인 없음.
- 기존 시험 결과(이행한 plan.json 위): tower-computed 43/43 · tower-origin 20/20 · plan-drift 15/15 · tower-export-v2 18/18 · tower-export-waits 11/11 · tower-gh-truth 50/50 · ds 26/26 · tower-v4 55/56
- tower-v4 1 실패 = **이 일감 전부터**: 오케 손 기록 changes[].kind="land" 가 tower 스키마 밖(main 의 plan.json 그대로 validatePlan → 문제 3개 확인). ledger-sync 의 kind:"close" 도 같은 이유로 tower 변경 목록에는 안 보임 → 후속 제안(CHANGE_KINDS 에 close · land 추가 · scripts/watch/plan.mjs 는 범위 밖)

## 1회 이행
- main 을 시작 때(c7f3291) · PR 직전(ea5166f — plan.json 변화 없음 확인) 두 번 받아 그 위에서
- 26항목(kyu_todo 5 · held 21) 전부 id · resolves_when — **자동 판정 9 · manual 17**
- held 의 wait_kind=kyu 1건("맥북프로 · Air 설치 줄") → 같은 kyu_todo(K-1217-05)에 합침
- 자동 9: H-04 · H-05 (claim:M0-1216-B:done → 빈 허브 대기) · H-06 (pr:relay#313 → 빈 허브 대기) · H-11 (pr:relay#313 → 오케 Fable 재시험) · H-13 (pr:storeport#594) · H-16 (pr:relay#271) · H-19 (claim:M1-1217-B:done → 오케) · H-20 (claim:M2-1216-B:done → 오케) · H-21 (pr:relay#309 → 오케 Air 설치)
- manual 17 (판정 근거 없음): K-1217-01~05 (실기 5개 — 끝 = Kyu 가 봤다) · H-01 STALE 결정 · H-02 R0 리뷰 발부 · H-03 마감/Void · H-07 타임라인 선 · H-08 L5/L6 · H-09 배달 길 · H-10 적립 회수 · H-12 token-meter 라벨 · H-14 포인트 정리 · H-15 Xendit 환불 · H-17 PIN 까닭 · H-18 정답지 구분
- 진짜 사실 dry-run(읽기만 · 진짜 gh · 채널 없이): 다음 단계로 H-1217-04 · 05 · 19 · 20 (기다리던 claim 이 이미 done) · PR 조건 5개는 아직 머지 전 → 그대로 · 종료코드 0

## 끝에서 끝까지 네 가지 로그 (가짜 relay 사본 · gh 흉내 · LEDGER_E2E_LOG)
```
[0-처음] push 6488c4b · ledger-sync: 닫은 것 없음 · health ok
[1-PR머지] 닫음: K-1217-01 머지되면 끝나는 실기 ← pr:storeport#594:merged
[1-PR머지] 닫음: H-1217-03 Kyu 실기 뒤 정리 ← ref:K-1217-01
[1-PR머지] push 90bcd53 · ledger-sync: 2개 닫음 (K-1217-01 H-1217-03) · health ok
[2-claim] 닫음: H-1217-01 앞 일감 기다림 ← claim:M9-1217-Z:done
[2-claim] push 3546a0a · ledger-sync: 1개 닫음 (H-1217-01) · health 경고 1
[3-멱등-1] 변화 없음 · health 경고 1
[3-멱등-2] 변화 없음 · health 경고 1
[4-OFF] OFF — 아무것도 안 함 (켜려면 ds sync on)
[5-경합] 닫음: K-1217-09 곧 닫힐 것 ← file-exists:ledger/plan.json
[5-경합] push 실패(1/3) — 다시 받아 처음부터: To <임시>/origin.git ! [rejected] HEAD -> main (fetch firs…
[5-경합] 닫음: K-1217-09 곧 닫힐 것 ← file-exists:ledger/plan.json
[5-경합] push 8e8ddd8 · ledger-sync: 1개 닫음 (K-1217-09) · health 경고 1
```
(⓪ 첫 회차 = health 칸 · 경고 파일을 한 번 씀 · ② 뒤 "경고 1" = 가짜 claim done 이 손 기록보다 450분 늦어 낡음 경고가 제대로 뜬 것)

## 실제로 친 명령 · 종료코드 · 합계
- `node --test scripts/__tests__/ledger-check.test.mjs scripts/__tests__/ledger-sync.test.mjs` → tests 23 · pass 23 · fail 0 · exit 0
- `node scripts/ledger-check.mjs --mode pr` → "오류 0 · 경고 0 · 손 기록 낡음 13분 · kyu_todo 5 · held 21" · exit 0
- `plutil -lint scripts/launchd/com.curiocity.ledger-sync.plist` → OK · `bash -n` ds.sh · ledger-sync-install.sh → OK
- 기존 시험 8개 (위 하위 호환 절) · `gh pr checks 316` → 4개 pass
- npm run check:pr: 미실행 — CLAUDE.md 규칙은 pos 리포 것이고 이 일은 relay(check:pr 없음)

## 선택지 · 채택 · 이유 (PR 본문에 표)
- kyu_todo 닫기 = 목록에서 뺌(status:"done" 아님) — 기존 status 칸이 사람 글이라
- basis.at 은 기계가 안 올림 · updated_at 만 — basis.at 이 "오케 손 기록" 낡음 경고 기준이라, 기계가 올리면 이번 사고(오케가 잊음)가 다시 묻힘 (요구 글과 다름 · 의도적)
- resolves_when = 전부(AND) · 확인 불가는 "아직" — 일찍 닫힘이 더 해로움
- main 경고 파일은 Air 의 ledger-sync 가 씀 · CI(main) 는 ::warning 만 — CI 가 공개 리포 main 에 쓰지 않게
- 낡음은 PR 에서도 경고만 — 시각 따라 변해 무관한 PR 까지 빨강이 되므로
- 단계 있는 held = then 으로 다음 단계

## 미검증
- 실제 Air launchd 동작 · 실제 relay main push (설치 금지 — 머지 뒤 오케)
- channel:path-approved-after · channel:proposal-picked 를 진짜 채널 clone 으로 판정한 것 (순수 판정만 시험). 채널에 "시안 고름" 표시 규약이 아직 없음(proposal: 커밋만) — picked 파일 · meta.picked · pick: 커밋 셋 다 받아들이게 해 둠
- TOWER 가 health 칸을 표시하는 것 (TOWER 쪽은 범위 밖)

## 막힘 · 범위 밖 · 주의
- 막힘 없음. 리포트는 지시대로 이 경로에만 썼고 relay 에 리포트 뼈대를 push 하지 않음(세션 지시가 큐 [REPORT] 보다 우선).
- 오케가 plan.json 을 계속 고치므로 PR 머지 때 plan.json 충돌 가능 — 충돌 나면 main 쪽 받고 새 항목에 id · resolves_when 만 붙이면 됨(검사기가 빠진 것을 알려 줌).

## 이연 순증감: +3
- 새로 미룸 3: ① watch/plan.mjs CHANGE_KINDS 에 close · land 추가(tower 변경 목록 · tower-v4 초록) ② TOWER 가 health.ok=false 경고 줄 표시 ③ 채널 "시안 고름" 규약 확정 → proposal-picked 판정 확정
- 끝낸 미룸 0
