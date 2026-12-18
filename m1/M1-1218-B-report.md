M1-1218-B · relay #356 CHANGES · blocker 2 nit 3 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 1caa2523ddc1fdf3a28b170b097eb6760705eaa0

쉬운 말 결론
1. 정말 되나: 이벤트 줄 부품은 잘 돈다. 출처 6종이 다 보이고, 모르는 출처는 회색 줄로 남고, 시간 순서와 거르기도 맞다. 시험은 단위 533개, e2e 6개를 3번씩 돌려 모두 초록이다.
2. 안전한가: 아직 아니다. 문장 안에 든 전화번호("paid by +62…")나 숫자로 들어온 번호, 그리고 Basic 토큰이나 X-Auth 헤더는 가려지지 않고 펼친 원본과 사진 JSON 에 그대로 보인다. HTML 을 넣어 실행해 보는 공격은 막혔다.
3. 머지해도 되나: 아직 안 된다. 가림 두 곳을 고친 뒤 다시 본다. 바닥 값 파일 충돌은 nit 이고 다시 얹을 때 숫자만 고치면 된다.

Kyu 확인 항목: 이번 부품은 설계심 화면에 아직 안 보인다(U5 에서 끼운 뒤 확인).

## 막힘
없음. 같은 계정이라 REQUEST_CHANGES 가 막혀서("Can not request changes on your own pull request"), COMMENT 리뷰를 올리고 첫 줄에 `판정: CHANGES` 를 적었다.

## PR 리뷰 주소 (확인함)
https://github.com/CuriocityDevAi/curiocity-relay/pull/356#pullrequestreview-6401571812 · state COMMENTED · commit_id 1caa2523d… · 본문 첫 줄 "판정: CHANGES"
올리기 전에 리포 CuriocityDevAi/curiocity-relay 와 PR 356(head 1caa2523d, 가지 M2-1218-A)을 두 번 확인했다. 시작할 때 본 head 와 바뀌지 않았다.

## 실제로 친 명령 · 종료 코드 · 합계
작업 장소: worktree ~/projects/curiocity-relay-wts/M1-1218-B(detach → 가지 M1-1218-B · 커밋/push 없음)
- `cd sim && npm run test:unit` → exit 0 · "sim-unit 초록 · 파일 46개 · 돈 시험 533개 · 바닥 값 533 · 문제 0건"
- `node --test events-lane.test.mjs` ×3 → pass 31 fail 0 ×3
- `npx playwright test -c events-lane.playwright.config.mjs --reporter=line` ×3 → exit 0 · 6 passed ×3 (흔들림 0)
- `gh pr checks 356` → charter · dup-gate · sim-unit 3/3 pass
- `bash scripts/sim-charter-check.sh --mode report` → PR 36 · origin/main 36 (늘지 않음)
- `git merge-tree --write-tree origin/main 1caa2523d` → exit 1 · 충돌 1곳 .github/workflows/sim-unit-floor.txt (main 515 · PR 533)
- `git merge-tree --write-tree pull/355/head 1caa2523d` → exit 1 · 같은 파일만 충돌 (#355 518) → nit
- 가림 깨 보기: scratch 스크립트로 시험 이벤트 7개를 넣었다(커밋 없음). 결과는 아래.
- XSS: 임시 playwright 시험을 돌린 뒤 지웠다(커밋 없음). → 1 passed · img/script/svg 0개 · 실행 0회
- e2e 서버는 0번 포트로 떴다가 afterAll 에서 닫힌다. 남은 프로세스 · 포트 없음. 상시 서버 · 실채널 · 러너 폴더에는 쓰지 않았다. 러너 폴더에서는 fetch 만 했다(pr/355 · pr/356 원격 ref).

## blocker
1. 전화번호 가림이 깨진다. `PHONE_LIKE`(model.mjs:24)는 `^…$` 로 값 전체가 번호일 때만 잡는다. 그래서 다음은 줄 글 · 펼친 raw · 사진 JSON 에 그대로 보인다.
   - summary 문장 안의 번호
   - note 문장 안의 번호
   - body.msg 문장 안의 번호
   - 중립 칸 이름에 숫자형으로 들어온 번호(`to: 628…`)
2. 토큰 가림이 깨진다. 다음은 그대로 보인다.
   - 튜플 배열 헤더 `[["Authorization","Basic …"]]`
   - `X-Auth` 헤더
   - 글 안의 "Authorization: Bearer …"

가려진 것: 깊은 칸 · 배열 안 번호 · Authorization/Cookie/x-api-key 헤더 칸 · phone_number 숫자. HTML 값은 글자로만 들어간다(통과).

## nit
1. sim-unit-floor.txt 바닥 값이 main · #355 와 충돌한다. 다시 얹을 때 main 실측 + 31 로 적는다.
2. 주소는 칸 이름 `address` 일 때만 가린다(alamat · 글 속 주소는 안 가려짐). 설정 snapshot.mask 로 보완할 수 있다.
3. 출처 거르기를 켜면 회색 줄도 숨는다("모두"에서는 보임).

## 요구 대조 (M2-1218-A [REQ])
1. 됨: 출처 6종과 회색 줄 (model.mjs:7, :128-129)
2. 부분: 정렬(model.mjs:117) · 거르기 · 펼침(render.mjs:105) · "아직 없음"(render.mjs:86)은 됨. 가림은 blocker 1·2.
3. 됨: eventsSnapshot(lane, events, {step, sources, makeCanvas}) 가 U9 chatSnapshot 과 같은 모양이다 (snapshot.mjs:35).
4. 됨: 바닐라 DOM · 설치 0
5. 됨: 단위 31 · e2e 6 ×3 · CI 3/3
6. 작성자 몫: 리포트에 빨강 기록이 있다. 리뷰어가 따로 깨 본 결과, 가림 시험에 빈틈이 있었다.

## 범용 5항
1. intake app 필드: 해당 없음(intake 를 쓰지 않는다)
2. 레인 수 무관: 통과. e2e 가 견본 설정의 모든 레인을 돌며 보이는지와 가로 스크롤 0 을 확인한다 (e2e.spec.mjs:51-80).
3. whereOf 레인 3개: 해당 없음(건드리지 않았다)
4. 단계 사진 레인 무관: 통과. 함수와 인자 이름에 iframe · pos · cd 가 없다.
5. 앱 이름 · 경로 금지: 통과. charter 36→36 이고 e2e 라벨은 설정에서 읽는다.

## 범위 밖 한 줄
U9 시험에서 `events` 를 뺀 것은 시험을 약하게 만들지 않았다. events-lane.test.mjs:219-220 이 laneMaker('events') === createEventsLane 을 더 강하게 본다.

## 이연 순증감
0. 새로 미룬 것 0(blocker 는 이 PR 에서 고칠 몫이다) − 끝낸 미룬 것 0 = 0
