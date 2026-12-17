M2-1217-AM · relay #342 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 2b0116c90527bc4edef557c4b681723fc7737901

쉬운 말 결론
1. 규칙이 같다. 서버와 감시 장치가 접수 기록을 고르는 줄이 글자까지 같다(다른 앱 이름표가 붙은 옛 기록 버림 → 한 쪽만 "답함"이면 그것 → 아니면 새 자리 먼저). 16칸 표가 두 함수를 같은 폴더·같은 id로 돌린다. 한 쪽만 바꿨더니 시험이 빨강이 됐다(2번 모두).
2. 예전 동작은 그대로다. 앱을 안 정한 서버는 main처럼 옛 자리만 읽고, 이름표 없는 옛 기록도 그대로 읽는다. 바뀐 두 가지는 둘 다 일감에서 의도한 것이다.
3. 머지해도 된다. CI 3개 초록, 시험 460 = 바닥 값 460, main과 충돌 없음. nit 4개는 막지 않는다(2개는 이미 있던 것이고 U3 몫).

## PR 리뷰
- 리포·번호를 두 번 확인했다: `gh repo view` → CuriocityDevAi/curiocity-relay · `gh pr view 342` → 가지 M0-1217-S · head 2b0116c90527bc4edef557c4b681723fc7737901(발부 때와 같음, 올리기 직전 다시 봐도 같음)
- `gh pr review --approve` → 막힘("Can not approve your own pull request") → COMMENT 리뷰를 올림. 본문 첫 줄은 `판정: APPROVE`
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/342#pullrequestreview-6388850889 (state COMMENTED · commit_id 2b0116c90) — curiocity-relay/pull/342 인 것을 확인했다

## 실제로 친 명령 · 종료 코드 · 합계
워크트리: `~/projects/curiocity-relay-wts/M2-1217-AM`(detach · PR head). 코드는 바꾸지 않았고 커밋도 하지 않았다.
| 명령 | 종료 | 합계 |
|---|---|---|
| node --test sim/core/store/__tests__/channel-intake-app.test.mjs | 0 | 26/26 |
| cd sim && npm run test:unit | 0 | 파일 42 · 돈 시험 460 · 바닥 값 460 · 문제 0 |
| CI sim-unit 로그(run 50021120625) | — | "돈 시험 460개 · 바닥 값 460 · 문제 0건" → floor = CI 실측 |
| node --test scripts/__tests__/sim-channel-watch*.test.mjs | 0 | 63/63 |
| SIM_PORT=8197 npx playwright test -c scripts/__tests__/sim-flow2-intake (own-stack · node_modules 는 임시 심볼릭 링크였고 끝난 뒤 지움) | 0 | 2 passed |
| bash scripts/sim-charter-check.sh --mode report (PR head) | 0 | TOTAL 36 |
| 같은 명령 (origin/main 14c232ac4) | 0 | TOTAL 36 → 늘지 않음 |
| gh pr checks 342 | — | charter · dup-gate · sim-unit pass |
| git merge-tree --write-tree origin/main HEAD | 0 | 충돌 없음 |
| 망가뜨리기 ① 감시 장치만 `return cur ?? old;` | 1 | 24 pass / 2 fail |
| 망가뜨리기 ② 서버 pickIntake 앱 거름 줄만 지움 | 1 | 23 pass / 3 fail |
망가뜨리기는 둘 다 `git checkout --`으로 되돌렸다. 끝난 뒤 `git status` 깨끗함.

## REQ별 판정
1. 규칙 같음: 통과. `pickIntake`와 감시 장치 `readIntake`는 rec·tag·pick 3줄이 같다. 표 16칸이 `ch.readIntake([id])`와 `watch.readIntake(dir, APP, id)`를 같은 폴더에서 돌린다.
2. 회귀 없음: 통과. 앱을 안 정하면 cur=null·거름 없음 → main(channelFile→oldRel)과 같다(시험 `setChannelApp(null)`). 이름표 없는 옛 기록도 읽는다(시험 '이름표 없음').
3. 망가뜨리기: 빨강 2/2.
4. 범용 5항: 1항 통과(읽는 쪽만 바꿈 · 쓰는 쪽은 intake/<app>/ · app 은 r.app ?? cfg.defaultApp · 앱 이름을 박지 않음) · 2·3·4항 해당 없음(화면·레인을 건드리지 않음) · 5항 통과(36=36).
5. 시험: 위 표.

## nit (막지 않음)
1. (이미 있던 것 · U1 nit 3 · U3 몫) 시험 모드에서 새 자리 경로 순서가 다르다(서버 intake/<app>/_test/ · 감시 장치 intake/_test/<app>/). 표는 시험 모드가 아닐 때만 맞대 본다.
2. (이미 있던 것) 감시 장치 readIntake 에 app 이 null로 오면 path.join 이 TypeError 를 던진다. 그래서 `app &&` 가드는 실제로 걸리지 않는다.
3. 서버 안에서 옛 자리 소유 판정이 둘이다(ownedBy=legacy_flat 기준 · pickIntake=이름표 없으면 누구나 읽음). 일감 지시를 따른 것이다. 두 앱이 한 채널을 쓰기 전, 실채널을 이관할 때(nit 6) 정리하면 된다.
4. 규칙이 두 파일에 복사돼 있다(선택지 A). 갈라지면 표 시험이 빨강이 되는 것을 확인했으니 이대로 괜찮다.

## 선택지 · 채택 · 이유
- 선택지: APPROVE 리뷰 vs COMMENT 리뷰
- 채택: COMMENT 리뷰 + 첫 줄 "판정: APPROVE"
- 이유: 같은 계정이라 APPROVE 가 막혔다(일감에 적힌 대체 방법)

## 지키지 않은 것 · 쓰지 않은 곳
실채널·상시 서버 8094/8095·Air 설치본에는 쓰지 않았다. 러너 relay 폴더에서는 `git fetch`(PR head 를 원격 추적 참조 origin/pr342 로 받음)와 `worktree add`만 했다(지시된 워크트리 생성 절차).

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 미룬 것 0 — 리뷰만 했다. nit 1·3 은 기존 U3 이연 nit 3·6 과 같은 항목이고, nit 2 는 새로 적은 관찰일 뿐 이연으로 올리지 않았다)
