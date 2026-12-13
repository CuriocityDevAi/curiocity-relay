R0-1214-G · relay #298 · CHANGES · blocker 1 · nit 4

**쉬운 말 결론**
1. 시험이 실패하면 새 체크는 제대로 빨강이 된다. "알려진 빨강"과 다른 실패가 섞여도 빨강이다.
2. 그런데 시험이 사라지거나 중간에 끝나면 초록이다. 시험이 0개여도 초록이라, 이것을 막은 뒤 머지해야 한다.
3. "알려진 빨강" 1개는 흔들림이 맞고, 열린 #297 · #291 은 이 체크를 얹어도 초록이다.

- 판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/298#issuecomment-7678788944
- 다음 할 일: M0 가 blocker 1 을 고친 뒤 재리뷰. 코드는 고치지 않았고 커밋 · push 도 없다.
- 이연 순증감: +1 (새로 미룸 1 = 흔들리는 시험을 고치고 목록 비우기 · 끝낸 것 0)

## 미검증
- 만든 상황은 모두 로컬 맥(node 26.15.0)에서 돌렸다. 우분투 CI 에서는 다시 돌리지 않았다.
- 끝나지 않는 시험은 로컬에서 2분 넘게 멈춰 있어 직접 껐다. CI 의 10분 상한이 끊는지는 보지 못했다.
- CI 100번 중 빨강 32번이 모두 같은 줄(`:86`)이었는지는 기록에 시험 이름만 있어 모른다.
- blocker 를 막는 제안은 신호만 확인했고, 고친 판을 돌려 보지는 않았다.
- main push 에서 도는지는 머지 뒤에야 볼 수 있다.

## 돌린 것
- 기준: `cd sim && npm run test:unit` → 종료 0 · 193/193 · 26초
- 판정 시험: `sim-unit.yml` 의 `run` 블록을 꺼내 `bash -e -o pipefail` 로 실행. 아래는 종료 코드와 합계(12번은 멈춰서 표에 없음).

```
13-before-hook-fail => exit 1 | ℹ tests 5 ℹ fail 0 ℹ cancelled 2  
14-top-exit0 => exit 0 | ℹ tests 5 ℹ fail 0 ℹ cancelled 0  
15-known-file-crash => exit 1 | ℹ tests 4 ℹ fail 1 ℹ cancelled 0  
16-same-name-other-file => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
17-all-skip => exit 0 | ℹ tests 4 ℹ fail 0 ℹ cancelled 0  
18-list-missing => exit 1 | ℹ tests 5 ℹ fail 1 ℹ cancelled 0  
19-known-timeout => exit 1 | ℹ tests 4 ℹ fail 0 ℹ cancelled 1  
20-nested => exit 1 | ℹ tests 6 ℹ fail 3 ℹ cancelled 0  
21-multiline-name => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
22-log-empty => exit 1 |  
23-log-cut-tail => exit 1 | ℹ tests 5  
24-log-cut-after-summary => exit 1 | ℹ tests 5 ℹ fail 1 ℹ cancelled 0  
25-log-fail2 => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
26-log-no-cancelled => exit 1 | ℹ tests 5 ℹ fail 1  
01-all-green => exit 0 | ℹ tests 5 ℹ fail 0 ℹ cancelled 0  
02-known-only => exit 0 | ℹ tests 5 ℹ fail 1 ℹ cancelled 0  
03-known+other => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
04-other-only => exit 1 | ℹ tests 5 ℹ fail 1 ℹ cancelled 0  
05-file-deleted => exit 0 | ℹ tests 2 ℹ fail 0 ℹ cancelled 0  
06-known+file-deleted => exit 0 | ℹ tests 2 ℹ fail 1 ℹ cancelled 0  
07-no-files => exit 0 | ℹ tests 0 ℹ fail 0 ℹ cancelled 0  
08-syntax-err+known => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
09-exit0-midway => exit 0 | ℹ tests 5 ℹ fail 0 ℹ cancelled 0  
10-exit0+known => exit 0 | ℹ tests 5 ℹ fail 1 ℹ cancelled 0  
11-sigkill+known => exit 1 | ℹ tests 5 ℹ fail 2 ℹ cancelled 0  
실제 sim/ · 파일 하나 첫 줄에 process.exit(0) => exit 0 | tests 193 fail 0
실제 sim/ · /captures 오류가 500 대신 200      => exit 0 | tests 193 fail 1 (목록이 가림)
실제 sim/ · 오류 처리 통째로 제거              => exit 1 | tests 193 fail 3
#297 head + 체크 => exit 0 | 205/205      #297 + main + 체크 => exit 0 | 205/205
#291 head + 체크 => exit 0 | 189/189      #291 + main + 체크 => exit 0 | 201/201
```

## 판정 코멘트 전문
**R0-1214-G · 판정: CHANGES · blocker 1 · nit 4** (head `85a6f5505`)

목록 밖의 시험이 **실패하면** 빨강이 된다. 하지만 시험이 **돌지 않으면** 초록이다. 이 부분만 막으면 된다.

## 🔴 blocker 1 — 시험이 줄거나 중간에 끝나도 초록
`sim-unit.yml` 의 판정은 `CODE === '0'` 이면 바로 통과시킨다. 알려진 빨강만 있을 때도 몇 개가 돌았는지 보지 않는다.

워크플로의 `run` 블록을 그대로 꺼내 로컬 맥(node 26.15.0)에서 돌렸다.

| 만든 상황 | 체크 | 기대 |
|---|---|---|
| 시험 파일 2개가 사라짐 (5개 → 2개) | **초록** | 빨강 |
| 위 + 알려진 빨강 | **초록** ("알려진 빨강 1개뿐 → 통과") | 빨강 |
| 시험 파일이 하나도 없음 (`tests 0`) | **초록** | 빨강 |
| 시험 도중 `process.exit(0)` (뒤에 깨진 시험이 있음) | **초록** | 빨강 |
| 위 + 알려진 빨강 | **초록** | 빨강 |
| 실제 `sim/` 에서 `bubble-attachments.test.mjs` 첫 줄에 `process.exit(0)` | **초록 · 193/193** | 빨강 |

마지막 줄이 중요하다. 중간에 끝난 파일은 node 가 "파일 이름으로 된 초록 1개"로 센다. 그래서 **합계만 비교하면 이 경우를 놓친다.**

제안 (두 검사를 초록일 때도 돌린다 · 고친 판을 돌려 보지는 않았다):
1. 합계가 적어 둔 최소 수보다 적으면 빨강. CI 는 main 과 합친 판을 돌리므로 #291 도 최소 193 에 걸리지 않는다(합친 판 201개). 바탕이 오래된 쌓은 PR 은 걸릴 수 있다.
2. 파일 이름으로 된 초록 줄(`^✔ \S+\.test\.mjs \(`)이 있으면 빨강. 정상 판 3개에서는 0줄, `process.exit(0)` 판 3개에서는 모두 1줄이었다.

## 제대로 빨강이 된 것
알려진 빨강 + 다른 실패 · 다른 실패만 · 문법 오류 · SIGKILL · 알려진 시험 파일이 통째로 죽음 · `before` 실패 · 시간 초과 · 같은 이름의 다른 파일 · 겹친 시험 · 줄바꿈 든 이름 · 목록 파일 없음 · 로그가 비었거나 잘림 · 합계 줄이 다르거나 없음. 끝나지 않는 시험은 로컬에서 2분 넘게 멈춰 있어 직접 껐다. CI 에서는 `timeout-minutes: 10` 이 끊을 것으로 본다(미검증).

## 알려진 빨강 1개 — 흔들림이 맞다
- `serve.mjs:423` 이 로그를 쓰고 `:425` 가 500 을 보낸다. 시험은 `:84-85` 에서 500 을 받고 `:86` 에서 기다리지 않고 로그를 읽는다. 응답과 로그는 다른 통로로 온다.
- CI 실패 로그(run 49151211583)도 `:86` · `actual: ''` 이다. 500 확인은 통과한 뒤였다.
- 로컬에서 로그를 20ms 늦추면 같은 자리 · 같은 빈 글로 실패한다. 그 자리에 기다림을 넣으면 이 시험은 통과한다.
- 100번 돌린 기록의 빨강 32번에는 시험 이름만 남아 있어, 모두 `:86` 이었는지는 확인하지 못했다.

## nit
1. 목록에 있는 동안 진짜 고장도 가린다. `/captures` 오류가 500 대신 200 을 주게 바꿔도 체크는 **초록**이었다. 오류 처리를 통째로 빼면 다른 시험 2개가 잡아 빨강이 된다. `:86` 앞에 로그를 기다리는 줄을 넣고 목록을 비우는 후속을 권한다.
2. 같은 파일의 `:93` · `:104` 도 로그를 기다리지 않는다. 요청이 하나 더 있어 드물 뿐이고(CI 100번 중 0번), 로그를 20ms 늦추면 같이 실패한다. 함께 고치는 것이 좋다.
3. `describe.skip` 으로 시험을 꺼도 초록이다. `skipped` 수를 경고로라도 남기면 좋다.
4. main 에 보호 규칙이 없어 이 체크가 빨강이어도 머지는 막히지 않는다. 머지하는 쪽이 `sim-unit` 을 봐야 한다.

## 나머지 확인
- **빠진 시험:** `sim/` 의 `*.test.mjs` 25개가 모두 대상이다. 뺀 것도 PR 본문과 맞는다(`.spec` 24 · vitest 10 · `node:test` 를 쓰는 `.test.js` 2 · 브라우저 1).
- **열린 PR (로컬):**

| PR | head + 이 체크 | 현재 main 과 합침 + 이 체크 |
|---|---|---|
| #297 `b84dbd3bfa` | 초록 · 205/205 | 초록 · 205/205 |
| #291 `e0e0e0a1f1` | 초록 · 189/189 | 초록 · 201/201 |

- **자리 · 시간:** GitHub 의 `ubuntu-latest`. 시험만 7~9초, 전체는 PR 본문 기준 14~20초.
- **권한:** 실제 토큰은 `Contents: read` · `Metadata: read` 뿐이다. `pull_request` 로 돌고(`pull_request_target` 아님), 시크릿을 쓰는 줄이 없고, `persist-credentials: false` 다. 이 워크플로가 시크릿을 PR 코드에 넘기는 길은 없다.
