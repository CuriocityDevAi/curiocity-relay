M1-1217-I · 착지 · relay #316 head 61b7332 · blocker 1 고침 · 이행 다시(kyu_todo 13 · held 21)

쉬운 말 결론
1. 원장 자동 닫기 장치가 이제 규칙에 어긋난 항목(다음 단계에 끝 조건이 없음 · id 없음 · 모르는 조건 · 중복 id)은 건드리지 않고 경고 파일에만 적는다. 리뷰 지적 nit 4개(닫은 게 없으면 plan.json 커밋 없음 · close 종류 · ref 로 닫힐 때 다음 단계 지킴 · claim 은 state 만 봄)도 고쳤다.
2. 원장 항목이 사라질 위험: 리뷰에서 잡힌 경로(H-09)는 막혔다(시험: 고치기 전 빨강 → 고친 뒤 초록). 지금 원장에 dry-run 을 돌리면 닫히는 건 2개(storeport #594 가 실제로 머지됨)뿐이고 7개는 다음 단계로 넘어가며 지워지는 단계는 0개다. 남은 위험: 오케가 끝 조건을 잘못 적는 경우(예: 엉뚱한 PR 번호)는 기계가 막을 수 없다.
3. 머지 뒤 Air 설치(`bash scripts/ledger-sync-install.sh --load`)는 M2 몫. 설치 전에 `node scripts/ledger-sync.mjs --dry-run` 을 한 번 돌려 닫힐 목록을 확인하면 된다.

## 무엇을
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/316 (가지 M1-1217-C 에 이어 커밋 · 새 PR 없음 · 머지 안 함) · 본문에 "M0-1217-C 고침" 절 추가
- 커밋: dacb5be(고침) · d5d4f77(tower 시험 기대값) · 02465e0(main 합침 + 이행) · a649461(H-05 · H-17 다음 단계 = 오케 머지 확인) · 61b7332(main f11ada2 합침 · plan.json 변화 없음)
- 고친 곳
  - blocker: scripts/ledger-sync.mjs:74-83 (checkPlan().bad 항목 skip) · scripts/ledger-check.mjs:85-118 (항목별 bad 자리)
  - nit 1: ledger-sync.mjs:222-225 (닫은 것 없으면 plan.json 안 씀) · ledger-check.mjs:131 planHealthOf (stale_min 은 alerts 에만)
  - nit 2: scripts/watch/plan.mjs:19 CHANGE_KINDS 에 close
  - nit 3: ledger-sync.mjs:86-89 (ref 로 닫혀도 then 있으면 다음 단계 · ref 뗌) · ledger-check.mjs:95 (kyu+ref held 의 then 에 wait_kind 필수)
  - nit 4: ledger-sync.mjs:140 · ledger-check.mjs:52 (state 만)
  - nit 5 일부: last.json 에 script · script_sha. plist node 경로 고정은 후속(파일 밖)
  - docs/ledger-plan.md: "검사 오류 항목은 sync 가 건드리지 않는다" 외 규칙 갱신
- 파일 범위 밖 1줄: scripts/__tests__/tower-export-waits.test.mjs:79 기대값에 `close: 0` (CHANGE_KINDS 에 close 를 넣으면 by_kind 칸이 하나 늘어나는 직접 결과 · PR 본문에 명시)

## 실제로 친 명령 · 종료 코드
- `node --test scripts/__tests__/ledger-sync.test.mjs` (새 시험 + 옛 sync) → exit 1 · tests 17 · pass 10 · fail 7 (빨강: H-09 · 검사 오류 항목 · nit1 · nit2 · nit3 · nit4 · ⓪)
- `node --test scripts/__tests__/ledger-check.test.mjs scripts/__tests__/ledger-sync.test.mjs` (고친 뒤 · 합친 뒤) → exit 0 · **31/31**
- `node --test scripts/__tests__/tower-*.test.mjs scripts/__tests__/plan-drift.test.mjs` → PR exit 1 · 291/292 · main(f910ae8) exit 1 · 291/292 — 같은 1건 기존 실패 "리포의 초기값이 스키마를 지킨다"(main 원장 changes.kind=land 등) · 새 실패 0
  (중간: close 추가 직후 tower-export-waits "40줄이 넘어도…" 1건 새 실패 → 기대값 close:0 으로 고침)
- `node scripts/ledger-check.mjs --mode pr` (이행 뒤) → exit 0 · 오류 0 · 경고 0 · kyu_todo 13 · held 21
- dry-run(syncPlan + realFacts · 실제 gh 읽기만 · 쓰기 없음) → 닫힘 2 · 다음 단계 7
- `git merge origin/main` 두 번(f910ae8 · f11ada2) · plan.json 은 main 쪽 받고 이행 스크립트 다시 · ds.sh 충돌은 sync/watch 두 줄 다 둠
- `git push origin HEAD:M1-1217-C` → 61b7332
- PR CI: charter · dup-gate · ledger-check · sim-unit 모두 pass · mergeable MERGEABLE
- 로그: /private/tmp/claude-501/s/397656978429/scratchpad/{red.log,green.log,tower-pr2.log,tower-main.log} · 이행 표 mig/table.md

## 이행 전/후
- 전(main f910ae8): kyu_todo 13 · held 21 (id · resolves_when 없음 → 검사 오류 다수)
- 후: kyu_todo 13 · held 21 · 빠진 제목 0 · 합친 항목 0 (held "맥북프로 · Air 설치 줄"은 지우지 않고 ref K-1217-07) · 다른 칸 바이트 같음
- 끝 조건: kyu_todo 은 1개(K-1217-01 = 채널 제안 고름) 외 manual · held 은 pr 머지 5 · claim done 9(전부 then = 오케 확인) · manual 7

## 선택지
- 오류 항목을 고쳐서 닫기(A) vs 손대지 않고 경고(B) → B: 기계가 짐작으로 고치면 또 다른 유실 경로.
- claim done 뒤 다음 단계를 free vs 오케 확인 → 오케 확인: claim done 은 PR 을 열었다는 뜻이지 머지가 아님.

## 미검증
- launchd 실제 설치 · 재부팅 동작(설치 금지 · 머지 뒤 M2)
- 실제 relay main 에 runOnce push(가짜 bare 시험으로만)

## 이연 순증감
- 새로 미룸 2(plist node 경로 고정 · tower 쪽 health/close 표시) − 끝낸 미룸 0 = **+2**
