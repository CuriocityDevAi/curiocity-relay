M3-1219-CQ · storeport #933 CHANGES · blocker 1 nit 3 · 본 head acdd1d3e9d0a85f280bee6c8b1b4b8ebf4a51b6b

## 쉬운 말 결론
1. **정말 되나**: 이 PR 만으로는 됩니다. 그러나 같은 묶음의 설정 명령(#934 · G6)이 들어오면 상자 만들기가 멈춥니다. 한 줄이면 고쳐집니다.
2. **안전한가**: DB 준비 명령은 빈 DB · 이미 된 DB · 반쯤 된 DB 에서 모두 자료를 지우지 않았습니다. 열쇠 값도 파일에 없고, 어디에도 올리지 않았습니다.
3. **머지해도 되나**: 아직 아닙니다. 그 한 줄을 고친 뒤 그 줄만 다시 보면 됩니다.

- Kyu 확인 항목: 상담봇 · 지금 하실 것 없음(손님에게 달라지는 것도 없음)

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/933#pullrequestreview-6524816666
리포와 번호가 `storeport/pull/933` 인 것과 리뷰가 위 head 에 붙은 것을 확인했습니다. 같은 계정이라 COMMENT 리뷰이고 본문 첫 줄이 `판정: CHANGES` 입니다.

## blocker 1
- `Dockerfile` 의 묶기 명령에 `--target node20` 이 없습니다. #934(`78e5440f`)의 `config-cli.ts` 를 넣고 같은 명령을 돌리니 종료 1 로 멈췄습니다.
- `--target node20` 을 더하니 세 명령이 모두 묶였고, DB 준비 → 설정 넣기 → 봇 켜기까지 됐습니다. 고칠 줄은 리뷰에 그대로 적었습니다.

## 오케가 쌓을 때 볼 것
- #933 과 #934 는 글자로는 부딪히지 않습니다(`git merge-tree` 종료 0).
- 합치면 `tests/serve.test.ts` 447~451줄 "아직 없는 명령은 아무것도 하지 않고 종료 1" 이 빨강입니다. 돌려서 확인했습니다. 그 시험을 통째로 지우면 됩니다.
- #934 본문은 이 시험을 고쳤다고 하지만 지금 #934 head 에는 그 변경이 없습니다.

## nit 3
1. 세 명령을 실제로 묶어 보는 시험이 없음
2. 상자 안에는 pnpm 이 없어 #934 가 안내하는 `pnpm run config` 가 돌지 않음(`node dist/serve/config-cli.js` 로 불러야 함)
3. 마지막 순간에 DB 연결이 끊기면 바뀌었는데 "바꾸지 않았다" 고 말할 수 있음(코드로만 봄 · 다시 돌리면 됨)

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 vitest run tests/serve-migrate.test.ts tests/serve.test.ts` | 종료 0 · 23 통과 · 실패 0 |
| `tsc --noEmit` | 종료 0 |
| `node --test scripts/one-road.test.mjs` | 종료 0 · 36 통과 |
| `bash scripts/naming-check.sh` | 종료 0 |
| `vitest run tests/serve.test.ts -t "아직 없는"` (#934 의 `config-cli.ts` 를 넣고) | 종료 1 · 1 실패(위의 "쌓을 때 볼 것") |
| Dockerfile 의 설치 · 묶기를 임시 폴더에서(Node 20.20.2) | 이 head 그대로 종료 0 · #934 를 넣으면 종료 1 · `--target node20` 을 더하면 종료 0 |
| 묶은 `migrate` 를 임시 Postgres 16 에 | 빈 DB · 두 번째 · 11개까지만 된 DB · 도중 실패 · 도중 강제 종료 뒤 모두 26개로 맞음 · 자료 지움 0 |
| 묶은 봇(`--target node20` 을 더한 것) | `/health` 200 · 끄라는 신호 뒤 4초에 종료 0 · 쉴 때 160 MB(모두 꺼짐) · 142 MB(손님 길만 켬) |

- vitest · tsc · one-road · naming · DB 확인은 같은 때에 돌렸습니다. vitest 는 한 번에 하나만 돌렸습니다.

## 미검증
- `docker build`(이 맥에 Docker 없음) · 상자 크기 · 리눅스 상자 안의 메모리
- 전체 시험(base 가 `main` 이 아니라 CI 가 돌지 않음)
- `railway.json` 을 Railway 스키마로 다시 검사하는 것(만든 쪽은 검사했다고 적음)

## 안전
진짜 AI 0 · 진짜 결제 0 · 진짜 메시지 0 · Railway 에 만들거나 바꾼 것 0 · PR 가지에 push 0 · 코드 수정 0. 바깥에는 GitHub 와 Railway 공개 스키마 파일 읽기만 불렀습니다. 켠 임시 DB 와 봇은 껐고 리뷰용 worktree 는 지웠습니다.

## 이연 순증감
새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
