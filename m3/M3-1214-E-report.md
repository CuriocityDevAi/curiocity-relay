M3-1214-E · relay #302 (초안) · 옛 탭 없앰 · 단위 213/213 · 화면 시험 37/39 (빨강 2개는 main 도 같음) · **sim-flow 와 sim-flow2 7개는 못 돌림**

끊긴 까닭: 앞 일감(M3-1214-D)은 코드를 02:59 에 다 만들었지만, 다른 허브의 재생과 겹쳐 시험이 무너지고(21개 헛빨강) 다시 돌리고 기다리다 60분이 끝났다. 남은 것 있었음: push 안 한 커밋 1개(`8d1ba1015`) → 이어서 씀.

## 쉬운 말 결론
1. 설계심에서 옛 "변경 건" 탭과 "오케 정리" 칸을 없앴다. 거기서만 되던 일은 없었다.
2. 돌려 본 시험에서는 이 변경 때문에 새로 깨진 것이 없다. 하지만 가장 큰 시험(`sim-flow`)은 아직 안 돌려서 **지금 머지하면 안 된다**.
3. 못 돌린 까닭은 재생 차례다. 03:40 에 줄을 섰는데 04:10 에야 차례가 왔고, 45분에 멈췄다. 다음 사람은 시험만 돌리면 된다(약 25~30분 + 기다림).

## 옛 탭에서만 되던 일 — 없음
| 옛 탭에 있던 것 | 지금 어디서 하나 | 옛 탭에서만 되나 |
|---|---|---|
| [변경 건 ▾] 목록 | 말풍선 카드 목록 | 아니오 |
| 변경 건 만들기 | 말풍선 종류 "화면 바꾸기" | 아니오 |
| 시안 1 · 시안 2 보기 | 말풍선 밑 제안의 [눌러보기] | 아니오 |
| [지금 코드]로 돌아가기 | 제안 띠의 [지금 코드로 돌아가기] | 아니오 |
| 구현 n | 응답의 전후 화면 (옛 단추는 늘 "빌드 없음"으로 꺼져 있었다) | 아니오 |
| 한 번에 1건 제한 | 없어짐 (시안대로) | — |
| 오케 정리 칸의 "다시 보낼 말풍선 N개" | [오케에게 보내기 (N)] | 아니오 |

근거: 시안 `Tabs.dc.html` 의 "어디로 가나" 표와 지운 코드를 견줬다. relay 체크아웃과 worktree 들에 옛 변경 건 자료(`changes/CH-*`)는 0건이다.

## 시험
| 시험 | 결과 | 언제 · 어느 코드 |
|---|---|---|
| 단위 `npm run test:unit` (sim/) | 213/213 · exit 0 | 이 PR 커밋 |
| 단위 `node --test scripts/__tests__/sim-*.test.mjs` | 105/105 · exit 0 | 이 PR 커밋 |
| 옛 시험 3개 | 10/12 · exit 1 | 이 PR 커밋 · 빨강 2개는 main(`f781bf1e9`)에서도 같은 2개가 빨강 |
| `sim-approval` | 6/6 · exit 0 | M3-1214-D 의 커밋 `8d1ba1015` |
| `sim-flow2-proposal` | 9/9 (1 건너뜀) · exit 0 | `8d1ba1015` · 이 PR 에서 뺀 `?screen=2` 수정이 들어 있던 판 |
| `sim-timeline` | 12/12 · exit 0 | `8d1ba1015` 커밋 9분 전의 작업본 |
| `sim-flow` (상태 표 포함) | **안 돌림** | — |
| `sim-flow2-` reply · parts · library · outbox · promote · fail-material · fail-case | **안 돌림** | — |

`8d1ba1015` 와 이 PR 사이에 `sim/core/shell` 과 `serve.mjs` 는 한 글자도 다르지 않다(`git diff`). 다른 것은 `proposal.mjs` · 그 시험 2개 · main 에서 온 `sim/package.json`.
main 에서도 빨강인 2개: `vlite-r1b-polish:111`(승인 규칙 가) · `vlite-r3-change-model` REQ-1(승인 → 정답지).

- 화면 시험 37/39 = 10/12 + 6/6 + 9/9 + 12/12. 이번에 직접 돌린 것은 옛 시험 3개이고, 나머지 27개는 앞 일감이 돌린 로그다.
- CI: `charter` · `sim-unit` · `dup-gate` 초록.
- 로그: `~/.hub-runner/sim-replay/M3-1214-E/{run.log,logs/}` · 앞 일감 것은 `~/.hub-runner/sim-replay/M3-1214-D/{run-1.log,run.log,logs/}`
- 폭 390 사진(앞 일감이 찍음 · 셸 코드 같음): `~/.hub-runner/sim-replay/M3-1214-E/shots/before-390-full.png` · `after-390-full.png`. 아래쪽 "오케 정리 · 바뀐 점" 칸이 없어졌고 타임라인이 조금 올라왔다. 종료 단추들이 카드 오른쪽으로 삐져나오는 것은 전에도 같았다.

## 미검증
- `sim-flow` 전체 · `sim-flow2-{reply,parts,library,outbox,promote,fail-material,fail-case}`
- `sim-approval` · `sim-flow2-proposal` · `sim-timeline` 은 지금 PR 커밋으로 다시 돌리지 않았다(위 표의 판에서 초록).

## 이어받는 법
- 브랜치 `M3-1214-D` · worktree `~/projects/curiocity-relay-wts/M3-1214-D`
- `bash ~/.hub-runner/sim-replay/M3-1214-E/run.sh sim-flow sim-flow2-reply sim-flow2-parts sim-flow2-library sim-flow2-outbox sim-flow2-promote sim-flow2-fail-material sim-flow2-fail-case sim-flow2-proposal sim-approval timeline` — 다른 재생이 끝날 때까지 스스로 기다린다. `sim-flow` 만 약 15분.
- 초록이면 PR 을 초안에서 꺼낸다.
- 재생 차례를 정해 주는 장치가 없어 허브끼리 먼저 잡는 쪽이 이긴다. 오케가 차례를 정해 주면 이 일이 다시 안 끊긴다.

## 따로 낼 일감
- `?screen=2` 말풍선: 앞 일감이 이미 고쳐 둔 코드가 있다 — 로컬 브랜치 `M3-1214-D-nit1`(push 안 함).
- `shell/proposal.js:43` 이 없어진 값(`state.changeView`)을 아직 읽는다. 동작은 같다 · 한 줄 정리.

## 선택
- 선택지: A 앞 커밋 그대로 · B `?screen=2` 수정만 빼고 이어 쓰기 · C 새로 만들기
- 채택: B
- 이유: 그 수정은 이번 범위 밖이고 나머지는 시안과 맞았다.

## 기타
- 이연 순증감: +1 (새로 미룸 2: 남은 화면 시험 · `proposal.js:43` / 끝냄 1: D9 코드)
- 내가 시작한 `sim-flow` 를 04:16 에 멈추면서 시험용 서버(8092)가 남아 직접 껐다. 같은 때 M1(M1-1214-I)의 재생이 8091 에서 시작돼 몇 초 겹쳤다. M1 것은 건드리지 않았다.
- 상시 서버 · 실제 채널 기록은 건드리지 않았고 `ds on/off` 도 부르지 않았다. 채널 기록의 전후 비교는 하지 않았다.
