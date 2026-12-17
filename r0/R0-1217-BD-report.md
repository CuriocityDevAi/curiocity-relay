R0-1217-BD · relay #352 APPROVE · blocker 0 nit 3 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 6a6374ebfa39a3d139e5bf35668e077dadf2dd7e

쉬운 말 결론
1. 부품이 정말 된다 — 손님 · 봇 · 직원 3명 말이 시간 순으로 한 대화창에 나오고, 봇→직원 넘김이 구분선 한 줄로 보이며, "손님 눈 / 직원 눈"을 고르면 그 사람이 본 말만 남는다. 모르는 말 종류는 회색 한 줄로 남고, 사진 함수는 png + 글을 낸다(직접 3번씩 돌려 확인).
2. 다른 앱으로도 쓰인다 — 코드에 앱 이름이 없고 참가자 · 라벨 · 보기 · 사진 설정을 전부 설정 파일에서 읽는다. CareAgent 뿐 아니라 Wing · Todoboss 가 대화 레인(kind:"chat")을 쓰면 설정만으로 붙는다(레인 종류 → 부품 고르기 `laneMaker`).
3. 머지해도 된다 — 단, 머지 전에 main 과 충돌 나는 숫자 파일 하나(sim-unit-floor.txt)를 502 로 맞춰야 한다(작은 정리). 설계심 화면에 실제로 보이는 건 다음 일감 U5 연결 뒤.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/352#pullrequestreview-6400759066 (리포 · PR 번호 올리기 전 · 뒤 두 번 확인 · `curiocity-relay/pull/352` 맞음)
- 같은 계정이라 `gh pr review --approve` → exit 1("Can not approve your own pull request") → COMMENT 리뷰로 올림 · 본문 첫 줄 `판정: APPROVE` · commit_id = 본 head.
- head 시작 때 확인: `6a6374ebfa39a3d139e5bf35668e077dadf2dd7e`(발부 때와 같음 · 바뀌지 않음).

## 실제로 친 명령 · 종료 코드 · 합계
작업 자리: `~/projects/curiocity-relay-wts/R0-1217-BD`(head detach · 끝난 뒤 워크트리 지움). 러너 폴더 · 상시 서버(8094/8095) · 실채널 · 진짜 LLM/WhatsApp 0.
| 명령 | 종료 | 결과 |
|---|---|---|
| `cd sim && npm run test:unit` 1회차 | 0 | 파일 44개 · 돈 시험 491개 · 바닥 491 · 문제 0건 |
| 같은 명령 2회차 | 0 | 491 · 문제 0 |
| 같은 명령 3회차 | 0 | 491 · 문제 0 |
| `npx playwright test -c chat-lane.playwright.config.mjs` ×3 | 0/0/0 | 2 passed ×3 (흔들림 0) |
| 망가뜨리기: model.mjs views 거르기 줄 삭제 → `node --test chat-lane.test.mjs` | 1 | pass 18 · fail 3 → `git checkout` 되돌림 |
| `bash scripts/sim-charter-check.sh --mode report` head / main | 0 / 0 | 36 / 36 (늘지 않음) |
| `gh pr checks 352` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main HEAD` | 1 | `sim-unit-floor.txt` 만 충돌 (nit) |
| `merge-tree pull/348` / `pull/353` | 1 / 1 | `sim-unit-floor.txt` 만 충돌 (nit) |
| `merge-tree pull/351` | 1 | `docs/plans/sim-usability-backlog-20261217.md` 충돌 — main×351 자체 충돌(exit 1)이라 #352 탓 아님 |
- 작업자의 "겹쳐 돌린 test:unit 1회 문제 7건" → 단독 3회 재현 안 됨(0/3).
- 시험 뒤 이 워크트리 프로세스 · 포트 0(`pgrep -f R0-1217-BD` = 0 · e2e 서버는 포트 0 + afterAll close). 남아 있던 playwright 프로세스는 다른 워크트리(M1-1217-AG · M3-1212-J) 것.

## 요구 대조 (queue/m2/M2-1217-AR.md [REQ])
1. 됨 — `chat/model.mjs` KNOWN_KINDS text·button·list · 모르는 종류/`bubble.rich` 밖 → `type:'unknown'` "그릴 수 없는 말 (<kind>)" · `render.mjs` `.sim-chat-unknown` 회색(e2e rgb(119,119,119)).
2. 됨 — 시각 순 정렬(같으면 입력 순) · `handoff` → 구분선 1줄 · `chatRows(...,{view})` 가 `visibleTo` 로 거름 · 자기 말 오른쪽. 거르기 빼면 시험 빨강 확인.
3. 됨 — `chat/snapshot.mjs` `chatSnapshot` / `lane.snapshot(step)` → `{format,png,text|json}`, 계획서 2-1절 기본(chat = png+글)과 같음 · png+json 도 시험 · 주소 가림 · 함수·인자 이름 시험으로 고정.
4. 됨 — 바닐라 DOM · 설치 0 · 선택지 3줄 PR 본문.
5. 됨 — 단위 21개 + e2e 2개(floor 470→491 = +21 일치).
6. 됨 — 위 망가뜨리기 재현.

## Kyu 원문 대조
careagent · wing · todoboss: 부품은 앱 이름 없이 manifest 레인 설정(participants · views · bubble · snapshot)만으로 쓰인다. `careagent.example.json` 외 견본도 모두 설정 읽기를 돌리는 단위 시험이 있음. → 맞음.

## 범용 5항
1. intake app 필드 — 해당 없음(intake 안 씀)
2. 레인 수 무관 — 통과(시험 화면이 manifest.lanes 전부를 돎 · 가로 스크롤 0 확인)
3. whereOf 레인 3개 — 해당 없음(안 건드림)
4. 단계 사진 레인 무관 — 통과
5. 앱 이름 · 경로 — 통과(헌장 36=36 · 기대 문구 라벨 설정에서 읽음)

## nit
- N1 `sim-unit-floor.txt` main(481)과 충돌 → 리베이스 때 481+21 = 502(실측으로 확인).
- N2 대화 레인 e2e 가 CI 에 없음 · `__tests__` 에 lock 파일이 없어 `npm i` 뒤 untracked `package-lock.json` 이 남음 → U5 때 CI 편입 · lock 처리.
- N3 기본 사진 형식 png+text 에는 json 칸 없음(계약대로라 맞음 · 코어가 늘 줄 목록을 원하면 U5 에서 추가).

## Kyu 확인 항목
이번엔 설계심 화면에 아직 안 보임(U5 연결 뒤 확인) — PR 의 시험 화면 스샷(`sim/core/shell/lanes/chat/__tests__/chat-lane.e2e.png`)과 내가 다시 찍은 스샷으로 갈음.

## 증거 경로
- `/Users/kyu.lee/.hub-runner/reports/r0/R0-1217-BD/logs/` — unit1~3.log · e2e1~3.log · chat-lane-run1.png(재현 스샷) · review.md(올린 리뷰 본문)

## 이연 순증감
+0 (새로 미룬 것: N1~N3 은 nit 으로 PR 리뷰에 적었을 뿐 새 이연 일감 0 · 끝낸 이연 0)
