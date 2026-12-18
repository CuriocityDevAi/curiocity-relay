M0-1218-C · relay #358 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 3c48e0447e8e731a31b1e932b474de1814bf444b

**쉬운 말 결론**
- 정말 되나: 된다. 손님 메일을 친 길이 다시 걸린다. 지난번에 자리가 없어 못 돌린 재생 시험도 이번에 끝까지 돌아 실패 0이다.
- 전과 똑같은가/안전한가: 실채널에 있는 길의 재생 계획은 main 과 똑같다(30줄 · 다른 줄 0). 전화번호를 두 화면에서 친 길은 전처럼 막힌다.
- 머지해도 되나: 된다. CI 3/3 초록 · 충돌 없음. 남은 nit 4개는 머지를 막지 않는다.

## PR 리뷰 주소 (리포 · 번호 2회 확인)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/358#pullrequestreview-6413015812
- 같은 계정이라 COMMENT 리뷰로 올림 · 첫 줄 `판정: APPROVE` · commit_id = 본 head.

## 지난 지적 대조
| 지적 | 결과 |
|---|---|
| blocker 메일 길 재생 불가 | 풀림. `fill` 에 email 줄 · 메일 길 4종이 main 과 같은 계획 |
| nit 1 `pickers[0]` 만 씀 | 고침 · 시험 있음 |
| nit 2 틀린 칸 이름이 조용히 넘어감 | 고침 · 실행 중 경고와 시험 |
| nit 3 코어에 남은 업무 낱말 | 이연(main 에도 있음) |
| nit 4 `also_see` 의 `app` 이름 | 이연 |
| nit 5 `_v2_mirror` | 이연(U5) |
| nit 6 자리 수 기본 글 | 고침 |

새 nit 1: 모르는 칸 이름 경고(`unknownKeys`)가 `fill` · `pickers` 만 본다. `clean` · `states` · `stays` · `holds` 의 오타는 실행 중에 알리지 않는다.

## 실제로 친 명령 · 종료 코드 · 합계
| 확인 | 종료 | 결과 |
|---|---|---|
| 재생 계획 비교 · 첫 리뷰 합성 12길 | 0 | 120줄 · 다른 줄 14 = 의도한 까닭 글 |
| 재생 계획 비교 · 메일 3길 더함 | 0 | 150줄 · 다른 줄 17 = 의도한 까닭 글 |
| 재생 계획 비교 · 실채널 사본(읽기만) | 0 | 30줄 · 다른 줄 0 |
| `cd sim && npm run test:unit` head | 0 | 파일 47 · 시험 525 · 바닥 525 · 문제 0 |
| 같은 명령 main | 0 | 파일 46 · 시험 515 · 문제 0 |
| `npx playwright test -c scripts/__tests__/sim-replay` | 0 | 17 통과 · 1 건너뜀 · 0 실패 · 16.7분 |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 |
| `git merge-tree --write-tree pull/357/head HEAD` | 0 | 충돌 없음 |
| `bash scripts/sim-charter-check.sh --mode report` | — | head 36 = main 36 |
| CI | — | charter · dup-gate · sim-unit 초록 |

- 비교한 main 은 `0d8ba7254`. 의도한 까닭 글 = 설정에서 시험 손님을 일부러 뺀 변형에서 `replay.test_customer` 가 `replay.fixtures.test_customer` 로 바뀐 것.
- 비교 도구와 합성 길은 첫 리뷰와 M2-1218-D 의 스크립트를 읽어 보고 다시 썼다. 새로 만든 도구가 아니다.

## 두 화면 규칙
- 전화번호 두 화면: main · head 모두 "번호를 두 화면에서 넣은 길은 아직 다시 걸을 수 없음".
- 메일 두 화면: main · head 모두 다시 걸을 수 있음.
- `prefix_by_lane` 이나 `single_lane_only` 중 하나라도 적은 칸은 막힌다. 둘 다 없는 칸만 풀린다.

## 깨 보기 (리포 밖 사본 · 커밋 없음)
| 망가뜨림 | 종료 | 빨강 |
|---|---|---|
| 안 건드림 | 0 | 0 (26 통과) |
| email 줄 빼기 | 1 | 2 |
| 두 화면 금지 풀기 | 1 | 2 |
| 두 화면 금지를 모든 칸으로 넓히기 | 1 | 1 |
| `prefix_by_lan` 오타 | 1 | 3 |

## 미검증
- "다른 POS 에서 손님 찾기 재생" 1개. `ALSO_FORK_SHA` 를 줄 때만 도는 시험이라 건너뛰었다. 이 PR 은 그 시험 파일을 안 건드렸다.

## 범용 5항
1 해당 없음 · 2 통과(레인 3개 시험) · 3 해당 없음 · 4 해당 없음 · 5 통과(헌장 36 → 36).

## 시험 뒤 정리
- 내 시험이 남긴 프로세스 0 · 포트 0 · DB 0. worktree 2개(M0-1218-C · M0-1218-C-main) 제거 · 커밋 0.
- 잠금 파일 `p8091.pid` 1개는 죽은 번호(64115)를 담고 있다. 누가 남겼는지는 확인 못 했다. 다음 부팅 때 스크립트가 스스로 지우므로 손대지 않았다.
- 끝날 때 떠 있던 8090 · 8396 은 M2-1218-G, 8392 는 M0-1217-AB, 8394 는 M0-1217-PA 의 서버다. 건드리지 않았다.

## 이연 순증감
- 0 (새로 미룬 것 0 · 끝낸 것 0). M2-1218-D 가 적은 +2 는 맞다고 확인했다.

## Kyu 확인 항목
- 승인한 길 [다시 걷기]가 전과 똑같이 됨.

## 로그
`~/.hub-runner/reports/m0/M0-1218-C/logs/` — e2e.log · unit-*.log · syn12.tsv · syn15.tsv · real.tsv · m-*.out
