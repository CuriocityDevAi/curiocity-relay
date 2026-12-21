M2-1219-CF · storeport #719 · head 15821cce · 바뀐 패키지만 · 세 경우 로그(문서 초록 · wing 초록 · brain 빨강=시험 DB 자리 부족) · CI 진행 중

**쉬운 말 결론**
1. push 때 바꾼 패키지와 그것에 기대는 패키지만 시험한다. 문서만 바꾸면 12초, wing 만 바꾸면 15초다(전에는 9~14분).
2. 상담 봇(careagent-brain · contracts)을 바꾸면 **여전히 약 10분**이다. 둘이 서로 기대어 함께 돌아야 한다. 시험 DB 자리 부족도 그대로라 brain 경우는 두 번 다 빨강이었다.
3. **CI 는 전체를 보지 않는다.** wing · receipt-lines · receipt-view-model · event-contracts 유닛 시험은 CI 에 없다. 그래서 기대는 쪽까지 고르게 했지만, CI 에 넣는 일감이 따로 필요하다.

작업을 막은 것은 없음. brain 초록을 보려면 남아 있는 시험 DB 를 치워야 한다(내가 만든 것이 아니어서 손대지 않음).

## 바꾼 것
- `scripts/changed-packages.mjs`(새로): `git diff origin/main...HEAD` 로 고른다. `package.json` 의존성에 더해, 옆 패키지 파일을 상대 경로로 직접 읽는 코드도 기대는 것으로 본다(contracts 시험 → brain, wing 시험 → commerce-core 등은 `package.json` 에 없다). 뿌리 설치 파일이 바뀌거나 패키지가 사라지면 전체.
- `.husky/pre-push`: 0개면 통과, 고르기나 고르기 자체 시험이 실패하면 전체. 머리말 시간은 실측값으로.
- `scripts/changed-packages.test.mjs`(새로): 임시 리포 + 워크트리 시험 8개. 훅이 매번 먼저 돌린다.
- `docs/feature-map.yaml`: 새 파일 2개 등록(지시서 파일 목록 밖이지만 등록하지 않으면 CI 검사가 막는다).

## 세 경우 (이 워크트리에서 `sh -e .husky/pre-push` · 부하 24~35)
| 바꾼 것 | 고른 패키지 | 종료 | 시간 | 결과 |
|---|---|---|---|---|
| 문서만 | 없음 | 0 | 12초 | 시험 0 |
| wing 만 | wing | 0 | 15초 | 121 통과 |
| brain 만 | admin · brain · wing · contracts | 1 | 617초 | contracts 410 · admin 119 · wing 121 통과 / brain 1490 통과 · 8 실패 · 시험 파일 7개 빨강 |

- brain 실패는 모두 시험용 Postgres 가 뜨지 않은 것이다(`all available shared memory IDs have been taken` · 32칸 중 27칸 사용). brain 만 다시 돌려도 같은 까닭으로 8 실패(157초).
- 고르기 시험: `node --test scripts/changed-packages.test.mjs` 8 통과 · 0 실패. `check:pr` PASS 5 · FAIL 0(첫 커밋 6b974579 에서. 그 뒤 바뀐 것은 훅 머리말뿐).

## 내기 전에
- **contracts 를 바꿀 때 기대는 쪽도 도는지**: 고르기를 돌려 admin · brain · wing · contracts 4개가 나옴. brain 경우와 같은 묶음이라 시험 실행은 그것으로 갈음했고, 따로 돌리지는 않았다.
- **main 이 앞서 있을 때**: main 이 5커밋 앞선 가지에서 두 점 diff 71개, 우리가 쓰는 세 점 diff 1개 → wing 만 고름. main 을 합친 뒤에도 내 것만 고르는 것은 임시 리포 시험으로 확인.

## push 와 CI
- push 2번 다 성공. 첫 번째 14초. 원격 커밋 = 내 HEAD 확인. `--no-verify` 쓰지 않음.
- 지시서 예상과 달리 이 PR 의 push 는 옛 훅이 아니라 **새 훅**을 탔다(훅은 워크트리의 파일을 읽는다). 바뀐 패키지가 없어 유닛 시험 0개로 통과했다.
- CI: 첫 커밋에서 `heavy-mac-cd`(careagent 시험 포함) · `check` · `markers-and-forbidden` · `changes-filter` · `route` 초록, `heavy-mac-pos` 는 끝나기 전에 머리말 커밋으로 다시 시작됨. **마지막 head 의 CI 는 리포트 쓸 때 진행 중.**

## 선택지
- A `package.json` 의존성만 / B 상대 경로로 읽는 것까지 / C 기대는 목록을 손으로 적기.
- 채택 B.
- 이유: A 는 brain 을 바꿔도 contracts 시험을 빠뜨린다. C 는 새로 기대는 곳이 생기면 낡는다.

## 미검증
- brain 경우의 초록 · 마지막 head 의 CI 전체 결과.
- 전체로 돌아가는 길은 가짜 pnpm 으로만 확인했다(진짜 전체 시험은 안 돌림).
- `../` 가 아닌 방식으로 옆 패키지를 읽는 코드는 못 잡는다. 하나 찾은 `docs/testing` → receipt-lines 는 따로 적어 넣었다.

## 다음 일감으로
1. CI 에 wing · receipt-lines · receipt-view-model · event-contracts 유닛 시험 넣기.
2. 흘린 시험 DB 치우기(R0-1219-DO 2번과 같음).
3. contracts 시험(vitest 293초 + 판정 줄 지우기 시험)을 push 에서 줄이기. brain 쪽 10분의 대부분이다.
4. `TESTING-SYSTEM.md` §3.2 의 "10-30초 · Jest 전체" 고치기(이번 파일 범위 밖).

이연 순증감: +3 (새로 미룬 것 3 = 1 · 3 · 4번 − 끝낸 것 0)
