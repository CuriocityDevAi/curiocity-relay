R0-1219-JS · storeport #933 · 새 head 9d069a4cdfd5212060be928d350b31ca1466b65b · blocker 1/1 · G6 과 합쳐도 통과(단, 시험 파일 하나가 글자로 부딪혀 #933 쪽을 골라야 함)

## 쉬운 말 결론
1. 설정 명령(G6)이 들어와도 상담봇 상자 묶기가 멈추지 않습니다. 멈추는 것을 먼저 재현했고, 한 줄을 고친 뒤 통과했습니다.
2. 같은 일이 또 생기면 바로 알 수 있게, 상자의 묶기 명령을 그대로 돌려 보는 시험을 넣었습니다.
3. 진짜 상자 굽기(`docker build`)는 아직 아무도 못 해 봤습니다. 어디에도 올리지 않았고 손님에게 달라지는 것도 없습니다.

## 🔴 오케가 쌓을 때 볼 것
- 리뷰 뒤에 G6(#934)이 `81b6f6dd` 로 같은 시험을 고쳐, `apps/careagent-brain/tests/serve.test.ts` 가 #933 과 부딪힙니다. 고치기 전 head(`acdd1d3e`)도 부딪힙니다.
- **#933 쪽 파일을 고르면 됩니다.** 그렇게 합친 상태로 돌려 32개가 통과했습니다.

## 한 것
- `Dockerfile` 묶기 명령에 `--target node20` (blocker 1)
- nit 1: 묶기 시험 하나 추가. nit 2: 상자 안에서 명령을 부르는 법을 `Dockerfile` 에 한 줄(#934 의 안내 글은 그대로)
- nit 3: 고치지 않음. 해가 없고 `migrate.ts` 를 고쳐야 합니다
- "아직 없는 명령" 시험을 지웠습니다. 리뷰는 쌓을 때 지우라고 했지만 미리 했습니다. #934 가 들어올 때까지 빈자리 `config-cli` 를 보는 시험은 없습니다
- `origin/OKE-1226-G-next` 를 합친 뒤 PR 의 가지 `M2-1219-HD` 에 push. 원격 head 가 내 HEAD 와 같음을 `git ls-remote` 로 확인
- PR 댓글: https://github.com/CuriocityDevAi/storeport/pull/933#issuecomment-8135450176

## 고른 것
- 선택지: 묶기 시험을 (A) 상자 파일의 명령을 읽어 그대로 돌린다 (B) 시험에 같은 명령을 따로 적는다
- 채택: A
- 이유: B 는 상자 파일만 바뀌어도 초록으로 남습니다

## 돌린 것
| 무엇 | 결과 |
| --- | --- |
| G6 파일을 넣고 고치기 전 명령으로 묶기(vite 5.4.21) | `config-cli` 종료 1 · `Top-level await is not available` |
| 같은 것에 `--target node20` | 셋 다 종료 0 |
| G6 을 합치고 `--target` 을 뺀 채 새 시험 | 종료 1(시험이 잡아냄) |
| G6 을 합치고(#933 쪽 시험을 고름) `vitest run` 세 파일 | 종료 0 · 32 통과 · `tsc` 종료 0 |
| 새 head: `vitest run tests/serve-migrate.test.ts tests/serve.test.ts` | 종료 0 · 23 통과 |
| `tsc --noEmit` · prettier · `naming-check` · `one-road` | 모두 종료 0 |
| pre-push 훅(`--no-verify` 없음) | 종료 0 |

- G6 을 합친 것은 되돌렸고 push 하지 않았습니다.
- 이 패키지에는 lint 명령이 없어 형식 검사(prettier)만 했습니다. `check:pr` 는 지시대로 돌리지 않았습니다.

## 내기 전에
- Railway 에 무엇을 만들거나 바꿈: 없음. Railway 를 부른 명령 0
- G6 의 파일을 고침: 없음. #933 에 올라간 이번 변경은 `Dockerfile` · `serve-migrate.test.ts` · `serve.test.ts` 셋뿐(합친 `OKE-1226-G-next` 제외)

## 미검증
- `docker build` · 리눅스 상자 안에서 뜨는 것
- 이번 묶기를 Node 20 으로 돌리는 것(이 맥은 Node 26 · Node 20 결과는 M3-1219-CQ 리뷰의 것)
- 전체 시험: #933 의 base 가 `main` 이 아니라 CI 가 돌지 않음

## 다음 일감으로
- 고친 줄만 좁게 재리뷰(M3-1219-CQ 가 그 줄만 다시 본다고 적음)
- nit 3: `migrate` 가 마지막 순간에 연결이 끊기면 "바꾸지 않았다" 고 잘못 말할 수 있음

## 안전
진짜 AI 0 · 진짜 WhatsApp 0 · 진짜 결제 0 · 상설 설계심과 남의 프로세스 건드림 0. 내가 만든 worktree 는 지웠습니다.

## 이연 순증감
새로 미룬 것 1(nit 3) − 끝낸 미룬 것 1(blocker 1) = **0**
