R0-1214-M · relay #302 · CHANGES · blocker 1 · nit 1 · sim-flow 0/103 (못 돌림)

**막힌 것:** 멈춘 일감 M3-1214-D 가 남긴 재생 실행기(프로세스 그룹 68230)가 재생 차례를 쥐고 있다. 꺼도 되는지는 오케나 Kyu 가 정해야 한다. 텔레그램으로 Kyu 에게 물었고 05:12 까지 답이 없었다(미결).

**쉬운 말 결론**
1. 옛 "변경 건" 탭을 걷어낸 코드에서 고칠 고장은 못 찾았다. 단위 시험은 전부 초록이고 화면에 빈 자리나 죽은 버튼도 없다.
2. 하지만 머지 조건인 가장 큰 화면 시험(`sim-flow`)을 이번에도 못 돌렸다. **지금 머지하면 안 된다.** Kyu 가 쓰던 흐름이 안 깨졌는지는 아직 모른다.
3. 남은 실행기를 끄고 시험만 돌리면 된다(약 35~45분). 안 끄면 다음 사람도 똑같이 막힌다.

판정 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/302#issuecomment-7681414865
중간 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/302#issuecomment-7680760783

## 오케가 할 일
1. 프로세스 그룹 68230 을 끌지 정한다. 잃는 것은 못 쓰게 된 실패 결과와 그 뒤에 줄 선 시험들이다. M3-1214-F 는 자기가 띄운 것이 아니고 꺼져도 영향 없다고 답했다.
2. 끈 뒤 아래 "이어받는 법"으로 남은 시험을 돌릴 일감을 낸다.
3. 같은 일이 또 안 생기게 할지 정한다: 러너가 60분이 넘은 M3-1214-D 를 멈췄을 때 실행기(`run.sh`)는 살아남았고, 04:27:48 의 정리는 그 밑의 백엔드만 껐다.

## 시험
본 판: PR `f4f14dd4c` + main `abd129324`(#301 포함)을 합친 로컬 사본(`de7d4fd46` · push 안 함).

| 시험 | 결과 |
|---|---|
| 단위 `npm run test:unit` (sim/) | 215/215 · exit 0 |
| `sim-flow2-outbox` (`node --test`) | 137/137 · exit 0 |
| `sim-flow2-promote` (`node --test`) | 25/25 · exit 0 |
| `sim-flow`(상태 표 포함) · `sim-approval` · `sim-timeline` | **안 돌림** |
| `sim-flow2-` reply · parts · library · proposal · fail-case · fail-material | **안 돌림** |
| `sim-flow2-promote` 의 실제 앱 시험 2개(`promote-apart` · `promote-replay`) | **안 돌림** |

로그: `~/.hub-runner/sim-replay/R0-1214-M/logs/{unit-sim,sim-flow2-outbox,sim-flow2-promote}.log`

## 나머지 확인
| REQ | 결과 |
|---|---|
| 2 · 옛 탭 표 | 시안 Tabs 의 "어디로 가나" 6줄과 지운 코드를 견줬다(코드 읽기). 갈 곳이 없어진 기능을 못 찾았다. `~/projects` · `~/curiocity-live` 를 7단계 깊이까지 찾았고 옛 변경 건 자료(`CH-*`)는 안 나왔다 |
| 3 · 찌꺼기 | nit 1: `sim/core/shell/proposal.js:43` 이 없어진 `state.changeView` 를 읽는다. 값이 늘 비어 있어 동작은 같다. 사진은 내가 찍은 것이 아니라 M3 가 찍은 앞뒤 4장(`~/.hub-runner/sim-replay/M3-1214-D/shots/{before,after}-{390,1440}-full.png`)을 봤다. 390 에서 종료 단추가 카드 밖으로 나가는 것은 전에도 같다 |
| 4 · 걷기 3 · 5 · 8 · 10 | **안 걸음** |
| 5 · 체크 · 충돌 | `charter` · `dup-gate` · `sim-unit` 초록(head `f4f14dd4c`) · 로컬 합치기 충돌 없음 · GitHub 도 04:30 무렵 `clean`(05:12 에는 다시 계산 중이라 값이 없었다) |

## 재생 차례
- 기다린 시간: 04:28:55 ~ 05:12 · 약 43분 · 끝내 안 옴.
- 쥔 것: M3-1214-D 의 `run.sh`(pid 68254 · 02:59 시작 · 부모 없음). 04:25:52 부터 `sim-flow` 를 돌리는 중.
- 1~6번 시험은 초록이었다. 04:27:48 에 러너의 sim-procs 정리가 백엔드(medusa 92442)를 껐고, 7번부터 빨강이 이어져 05:12 에 52개였다.
- 그 빨강은 #302 의 고장 증거로 쓰면 안 된다. 열어 본 실패 1건은 상품 카드가 안 떠서 45초를 넘긴 것이다. 나머지는 하나씩 열어 보지 않았다.
- #301 로 새 시험 포트는 안 겹치지만, "재생기는 한 벌만" 규칙을 지켜 같이 돌리지 않았다. 남의 프로세스라 끄지도 않았다.

## 미검증
- 위 표의 "안 돌림" 전부 · 걷기 3 · 5 · 8 · 10 단계 · 합친 판의 화면 사진

## 이어받는 법
- worktree `~/projects/curiocity-relay-wts/R0-1214-M` (합친 사본 · `node_modules` 연결됨). PR 이나 main 의 sim 코드가 바뀌었으면 다시 합친다.
- `cd ~/.hub-runner/sim-replay/R0-1214-M && bash run.sh sim-flow sim-approval timeline sim-flow2-proposal sim-flow2-reply sim-flow2-parts sim-flow2-library sim-flow2-fail-case sim-flow2-fail-material promote-apart.e2e promote-replay.e2e old`
  - 재생이 끝나 10초 조용하면 스스로 시작한다. 이 스크립트로 화면 시험을 돌려 본 적은 아직 없다.
- 걷기 준비물(`stack.mjs` · `lib.mjs` · `b.mjs` · `c.mjs`)은 같은 폴더에 복사만 해 뒀다. 안 돌려 봤다.

## 기타
- 이연 순증감: +2 (새로 미룸 2: 걷기 4단계 · 실행기 종료 결정 / 끝낸 미룸 0). 화면 시험 묶음과 `proposal.js:43` 은 M3-1214-E 때부터 밀린 것이라 새로 세지 않았다.
- 제품 코드 수정 · push 없음. 상시 서버 · 실제 채널 · `ds on/off` 는 건드리지 않았다. 내 대기 실행기는 05:12 에 껐다.
