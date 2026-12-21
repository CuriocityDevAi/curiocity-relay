M3-1219-CH · storeport #731 APPROVE · blocker 0 nit 1 · 본 head 709db5eeba22f9f6377efdd6a578b7597c00c7c3

**쉬운 말 결론**
1. 무거운 일을 보내는 곳이 전과 같다. 옛 스크립트와 새 스크립트에 같은 가짜 응답을 74번 먹여 73번이 같았고, 다른 1번은 iMac 대기 쪽(돈이 안 드는 쪽)이다.
2. 한도 8 을 넘겨 클라우드로 보내지 않는다. 사용량을 하나라도 못 읽으면 전처럼 iMac 에서 기다린다.
3. 머지해도 된다. 단, 이 PR 의 CI `route` · `changes-filter` · `markers-and-forbidden` 은 아직 대기 중이라 초록을 확인한 뒤.

**한도 · 읽기 실패 비교** (앞에 2건 있는 PR · 가짜 gh)

| 경우 | 옛 판 | 새 판 |
|---|---|---|
| 7건 사용 | 클라우드 | 클라우드 |
| 8건 · 9건 사용 | iMac 대기 (한도) | 같음 |
| 두 리포 합 4+4 / 3+3 | iMac 대기 / 클라우드 | 같음 |
| 7건 중 1 · 4 · 7번째 잡 목록만 실패 | iMac 대기 | 같음 |
| 실행 목록 실패 · 다른 리포의 목록/잡 실패 | iMac 대기 | 같음 |
| 무작위 60개 (실행 0~21개 · 실패 섞음) | 클라우드 15 · 나머지 iMac | 60개 모두 같음 |
| 응답은 성공인데 내용이 빈 경우 | 0건으로 세고 클라우드 | **iMac 대기** (더 안전) |
| 임시 폴더를 못 만듦 (새 판에만 있는 길) | 해당 없음 | iMac 대기 |

**시험**
- `route-heavy.test.sh` 120/120 (종료 0) · 옛 스크립트에 새 시험 119/120 ("동시에 읽음"만 실패 · 기대대로) · `light-fallback.test.sh` 36/36 (종료 0)
- 시험은 모두 가짜 gh 로 돌았다. 진짜 AI · 결제 · 메시지 호출 0.

**nit**
- `sort -u`(같은 실행이 목록에 두 번 나올 때 한 파일에 겹쳐 쓰는 것을 막음)를 지키는 시험이 없다.

**미검증**: 실제 GitHub 에서 걸린 초(140 → 20)는 다시 재지 않았다 · CI 안의 `route` 시간 · ubuntu(GNU xargs)에서의 동작. 시험은 Mac(bash 3.2)에서만 돌렸다.

**PR 리뷰 주소**
- https://github.com/CuriocityDevAi/storeport/pull/731#pullrequestreview-6442184038
- 리포 `CuriocityDevAi/storeport` · 번호 731 을 올리기 전과 뒤에 확인함. 같은 계정이라 COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 올림.

**실제로 친 명령**
- `git archive` 로 head `709db5ee` 와 갈라진 지점 `51dc4a7a` 의 스크립트를 임시 폴더에 풂. PR 가지 push 0 · 코드 수정 0.
- `bash .github/scripts/route-heavy.test.sh` → 120/120 · 종료 0
- `bash .github/scripts/route-heavy.test.sh <옛 route-heavy.sh>` → 119/120 · 종료 1 (기대한 실패 1개)
- `bash .github/scripts/light-fallback.test.sh` → 36/36 · 종료 0
- 옛 판/새 판 비교 스크립트(임시 · 가짜 gh) → 74번 중 다름 1번(빈 응답 · 새 판이 iMac 대기)
- 가짜 `mktemp` 실패 → 새 판 iMac 대기
- 갈라진 뒤 main 에서 `.github/scripts` · `ci.yml` 이 바뀐 커밋 0개
- CI(리뷰 때): `actionlint` · `check` 통과 · `route` · `changes-filter` · `markers-and-forbidden` 대기

**Kyu 확인 항목**: CI — #731 의 CI 가 초록이 된 뒤 머지.

이연 순증감: **+1** (새로 미룬 것 1 = `sort -u` 를 지키는 시험 · 끝낸 미룬 것 0)
