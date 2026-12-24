M1-1219-DL · storeport #(PR 없음 — push 막힘) · 우연 빨강 시험 고침

🔴 **막힘: 고침은 끝났지만 push 와 PR 을 못 했다.** 커밋 `cda65a94` 는 허브 맥의 `~/projects/storeport-wts/M1-1219-DL` 에만 있다(원격에 가지 없음).
- 무엇에: push 전 자동 시험(hook)이 `serve-admin.test.ts` 1개에서 빨강. 임시 Postgres 가 공유 메모리 자리를 못 얻는다. 상한 32 중 21을 다른 것들이 쓰고 있고, 이 시험은 도는 동안 11개까지 더 쓴다. 세 번 다 같은 시험에서 떨어졌다.
- 누가 푸나: 허브 맥 관리자(오케 / Kyu). 부모 없이 남은 임시 Postgres(`/tmp/careagent-admin-*` · `/tmp/careagent-pg-*`, 대부분 12-24 20:45~21:20 시작)가 안 쓰는 것인지 확인하고 정리한다. 그 뒤:
  `cd ~/projects/storeport-wts/M1-1219-DL && VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 git push -u origin M1-1219-DL` → `pnpm run check:pr` → PR
- 안 한 것: `--no-verify`(storeport CLAUDE.md 312줄 금지) · 남의 Postgres 끄기(일감이 금지).

## 쉬운 말 결론
1. 무작위 번호와 우연히 겹쳐 빨개지던 시험을 고쳤다. 같은 꼴 2곳을 더 찾아 모두 3곳이다.
2. 일부러 겹치는 번호를 넣으면 옛 시험은 빨강, 고친 시험은 초록이다. 진짜로 새게 만들면 고친 시험도 빨강이다.
3. 아직 main 에는 아무것도 안 들어갔다. 허브 맥의 남은 임시 DB 를 정리해야 올릴 수 있다.

## 한 것 (시험 파일 4개 · 제품 코드 0)
- 앞 시도 R0-1219-FC 의 push 안 된 커밋 `6e6c4136` 을 옮겨 왔고, 그 내용을 새로 검증했다.
- `tests/helpers.ts`: `withoutIdsAndTimes` — 온전한 꼴의 id(UUID)와 시각만 빼고 나머지는 그대로 둔다.
- 쓰는 곳: `postgres-store.test.ts`(`0812`) · `gates.test.ts`(`3456`) · `real-ai/real-ai.test.ts`(`0812`)
- DB 없이 도는 시험 추가: `07220812-…` 가 든 글에서는 조각이 사라지고, 진짜로 샌 글 5가지는 id · 시각에 붙어 있어도 남는다.

## 내기 전에
| 확인 | 결과 |
| --- | --- |
| 모든 `randomUUID` 를 `07220812-3456-4095-8160-9887766…` 로 바꿔 옛 시험 3곳 | 3곳 모두 빨강(우연 되풀이됨) |
| 같은 id 로 고친 시험 3곳 | 모두 초록 (postgres-store 는 진짜 임시 DB) |
| 같은 id 로 비슷해 보이는 다른 시험 파일 10개 | 전부 초록 → 더 고칠 곳 없음. 다른 DB 시험은 찾는 값을 눈으로만 봤다 |
| 진짜 샘 ① `known-only.ts` 가 AI 가 지어낸 종류 · 언어를 그대로 둠 | postgres-store 빨강 (첫 조각 `budi` 에서 멈춤) |
| 진짜 샘 ② `in-gate.ts` 가 가린 뒤 `3456` 을 남김 | gates 빨강 |
| 진짜 샘 ③ `ask-ai.ts` 가 장부의 대화 번호에 `0812` 를 붙임 | real-ai 빨강 (`0812`) |
| 새게 만든 제품 코드 되돌림 | `git status` 깨끗함 |

## 돌린 것
- `tsc --noEmit` rc=0 · `prettier --check`(4개 파일) rc=0
- push hook(1-fork) rc=1 · brain 2,040 통과 / 1 실패(위의 `serve-admin`) · careagent-admin 152 · careagent-contracts 410 · commerce-core 1,231 통과(1 건너뜀)
- `serve-admin.test.ts` 만 따로 2번: 둘 다 rc=1 · 35 통과 / 1 실패 · 도는 동안 자리 최고 32
- 첫 push 는 1-fork 설정을 빠뜨려서 brain 시험이 시작되기 전에 내가 껐다.
- storeport main `a36c5a69` 의 `ci` 는 초록이었다(02:17 확인).
- 로그: `/private/tmp/claude-501/s/384081903001/scratchpad/` 의 `push2.log` · `sa.log` · `sa2.log` · `m2.log` · `m3.log` · `inj/`

## 미검증
- 이 가지의 GitHub CI · `pnpm run check:pr` (같은 시험에서 막히므로 안 돌림)
- wing 시험: hook 이 brain 에서 멈춰 결과를 못 봤다.

## 고른 것
- 선택지: A 긴 값 전체로 찾기 / B id · 시각을 빼고 찾기.
- 채택: B.
- 이유: A 는 값의 일부만 새는 경우(`sia08129` 처럼 잘린 언어 칸)를 놓친다.

## 다음 일감으로
- `serve-admin.test.ts` 가 띄운 서버를 파일 끝에서야 한꺼번에 끈다. 시험마다 끄면 자리를 11개까지 쓰지 않는다.
- 부모 없이 남는 임시 Postgres 가 왜 쌓이는지 찾고 정리하는 방법.

이연 순증감: +3 (새로 미룸 3 = push · PR 1, 다음 일감 2 / 끝낸 미룬 것 0)
