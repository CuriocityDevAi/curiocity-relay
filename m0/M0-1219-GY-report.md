M0-1219-GY · storeport #없음(push 가 막혀 PR 을 못 열었다) · head 03096cac(이 맥에만 있음) · G3 · 둘이 뜨면 하나만 · 남은 것 3

🔴 **막은 시험**: push 때 저절로 도는 시험이 두 번 다 막았다. `--no-verify` 는 쓰지 않았다. 원격에 가지가 없다.
- 1차(05:32~05:44): `packages/careagent-contracts/tests/flow-brain.test.ts` 4개가 시간 초과(60초 · 300초). 2차에서는 이 묶음이 모두 통과했다(419).
- 2차(05:46~06:11 · 묶음을 하나씩): `apps/careagent-admin/tests/server.test.ts` 의 "관리자 서버에 잇기" 2개가 시간 초과(5초).
- 뒤의 2개는 **내 변경이 없는 바탕(c7bbfd19)에서도 똑같이 떨어진다**. 까닭은 확정하지 못했다. 새 워크트리에서 Vite 가 부품을 처음 묶다가 끝내지 못한 것으로 보인다(`node_modules/.vite` 에 만들다 만 폴더만 있다). 그때 맥 부하는 15~40.
- **푸는 법**: 맥이 한가할 때 허브가 `~/projects/storeport-wts/M0-1219-GY` 에서 `npm_config_workspace_concurrency=1 git push -u origin M0-1219-GY` 를 다시 한다(약 25분). PR 은 base `OKE-1226-G-next` 로 열고, 본문은 `/Users/kyu.lee/projects/storeport/.git/worktrees/M0-1219-GY/PR_BODY.md` 에 있다. 60분 상한이라 세 번째 push 는 하지 않았다.

## 쉬운 말 결론
1. 봇이 둘 떠도 하나만 일하고, 일하던 봇이 죽으면 다른 봇이 이어받는다. 만들었고 시험도 통과했다.
2. 끌 때는 하던 답을 마치고 끈다(최대 45초). 못 마친 손님 글은 다음 봇이 직원에게 넘긴다.
3. 아직 올라가지 않았다. 코드는 이 맥의 커밋에만 있고, 다시 올려야 한다. 손님에게 달라지는 것은 없다.

## 한 것
- `serve/one.ts`: DB 잠금을 쥔 봇만 두뇌를 켠다. 기다리는 봇은 연결을 쥐지 않고 1초마다 다시 본다(#921 리뷰 nit 2 가운데 이 파일의 몫).
- `serve/stop.ts`: 받아 적던 글(3.5초)과 하던 답을 45초까지 기다린다.
- 두 파일의 `BUILT` 가 `true` 가 되어 손님 길 스위치를 **켤 수 있게** 됐다. 안 적으면 그대로 꺼짐이다. AI 와 직원 WhatsApp 은 여전히 켤 수 없다.
- 시험: 새 파일 `tests/serve-one.test.ts` · `tests/serve-one-fetch.cjs`. `tests/serve.test.ts` 는 "손님 길은 아직 못 켠다" 를 보던 줄만 고쳤다.
- `serve.ts` · `serve/brain.ts` 는 건드리지 않았다.

## 스스로 깨뜨려 본 것
- **봇 둘이 같은 글에 두 번 답함**: 안 일어났다. 진짜 `serve` 명령 셋을 겹쳐 띄우고 가짜 Chatwoot 으로 봤다. 답하는 중에 끄면 답은 한 번, 같은 글을 새 봇에 또 넣어도 답 0.
- **끄는 동안 손님 글을 잃음**: 안 일어났다. 끄는 동안 온 글은 두 봇 모두 500 을 주고, 다시 넣으면 새 봇이 한 번 답했다. 답하는 중에 강제로 죽이면 다음 봇이 그 글을 직원에게 열었다.
- 잠금을 일부러 빼면 시험 4개, 기다림을 일부러 빼면 시험 3개가 빨강이다.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `vitest run tests/serve-one.test.ts` | 6 통과 |
| `vitest run tests/serve.test.ts tests/serve-brain.test.ts` | 종료 0 · 21 통과 |
| `node --test scripts/one-road.test.mjs` | 36 통과 |
| `tsc --noEmit` · 바뀐 파일 prettier | 종료 0 · 통과. 이 패키지에는 lint 명령이 없다 |
| `git push` 두 번 | 둘 다 종료 1 (위) |
| `vitest run tests/server.test.ts` (careagent-admin · 하나만) | 내 가지 2 실패 · 바탕 2 실패 |

진짜 AI · WhatsApp · 결제 호출 0.

**미검증**: 상자가 통째로 사라졌을 때 30초 안에 이어받는지 · Railway 에서의 실제 끄기 · 우리 Chatwoot 판이 다시 보내는 간격 · 전체 CI(아직 안 올라감).

## 고른 것
- 선택지: DB 안에서 줄 서기(A) · 1초마다 다시 보기(B).
- 채택: B.
- 이유: A 는 기다리는 봇을 끌 때 멈춘다. B 는 이어받기가 최대 1초 늦을 뿐이다.

## 다음 일감으로 (남은 것 3)
1. push 다시 하기와 PR 열기. 그사이 바탕 가지가 30cdaa19 로 나아갔다(배달 #923 · #924).
2. `serve.ts` 의 `pool.end()` 에 상한 두기(#921 nit 2 의 나머지 반). DB 가 멈춘 채 끄면 끝나지 않을 수 있다. 내 범위 밖의 파일이다.
3. G7 · G12 안내에 "봇 DB 주소는 Postgres 에 바로 닿아야 한다" 를 적기. transaction 방식의 연결 묶음을 거치면 잠금이 지켜지지 않는다.

이연 순증감: 새로 미룬 것 2(1번 · 3번) − 끝낸 미룬 것 0 = **+2**. 2번은 전부터 있던 것이다.
