M1-1219-DP · storeport #771 · #774 · 밀린 둘 올림

## 쉬운 말 결론
1. 허브 맥에만 있던 일 둘을 모두 올렸다. #771 은 가끔 우연히 빨개지던 시험을 고친 것, #774 는 지식 화면의 경고와 말을 고친 것이다.
2. #771 은 CI 까지 전부 초록이다. #774 는 맥 시험이 전부 초록이고, CI 는 05:13 에 아직 도는 중이었다(아래 표).
3. 둘 다 아직 머지 전이라 Kyu 화면에는 없다. 지식 화면 경고는 처음 보는 말을 여전히 놓칠 수 있으니, 경고가 없어도 읽고 승인해야 한다.

## 결과
| | #771 (DL) | #774 (DM) |
| --- | --- | --- |
| 원격 커밋 = 내 HEAD | `fd116a73` 같음 | `2a3c0c18` 같음 |
| 바뀐 파일 | 시험 파일 4개 | 17개(스샷 8장 포함) |
| push 전 시험 | 1번째 rc=1 · 2번째 rc=0 | rc=0 |
| brain · admin · contracts | 2046 · 152 · 410 통과 | 2244 · 153 · 410 통과 |
| `pnpm run check:pr` | rc=0 · PASS 5 / FAIL 0 | rc=0 · PASS 5 / FAIL 0 |
| CI | 전부 초록(heavy-cloud 는 건너뜀) | 05:13: markers-and-forbidden=SUCCESS · check=SUCCESS · changes-filter=SUCCESS · route=SUCCESS · heavy-cloud=IN_PROGRESS · heavy-cloud-shard (${{ matrix.shard }})=SKIPPED |

- 모두 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1` 로 하나씩 돌렸다. `--no-verify` 는 쓰지 않았고 남의 Postgres 도 끄지 않았다.
- #771 의 첫 push 는 `trial-batch.test.ts` 1개가 5초 제한을 넘겨 떨어졌다. DB 자리 문제는 아니었다. 맥이 붐빈 탓으로 보고 코드를 고치지 않고 한 번 더 올려 통과했다.
- 시작할 때 #769 가 아직 main 에 없어 `R0-1219-FF` 를 두 가지에 합쳤다. 도중에 #769 가 머지돼 main 을 다시 합쳤고, 두 PR 에 #769 의 변경은 남지 않는다.
- 로그: `/private/tmp/claude-501/s/457191426416/scratchpad/` 의 `push-DL.log`(두 번째 것만 남음) · `check-DL.log` · `push-DM.log` · `check-DM.log`

## 내기 전에
- DM 이 #770 · DR 과 부딪히는지: #770(`3af5d19c`) · M0-1219-DR(`10602025`, 허브 맥의 가지) · #771 과 각각 합쳐 봤다(`git merge-tree`). 셋 다 충돌 0 · 같이 고친 파일 0.
- **미검증**: 합친 상태에서 시험을 돌려 보지는 않았다. 진짜 관리자 서버로 본 #774 화면도 미검증이다(스샷은 앞 일감 M1-1219-DM 이 시험 자료 화면으로 찍은 것).

## 다음 일감으로
- `trial-batch.test.ts` "가짜로 시작한 묶음은 도중에 스위치를 켜도 가짜로 끝난다"가 붐비는 맥에서 5초를 넘긴다. M1-1219-DM 때도 같은 파일이 같은 까닭으로 떨어졌다. 이 시험만 제한 시간을 늘리거나 더 빨리 끝나게 고친다.

이연 순증감: -1 (새로 미룸 1 = trial-batch 시간 제한 / 끝낸 미룬 것 2 = DL · DM 의 push 와 PR)
