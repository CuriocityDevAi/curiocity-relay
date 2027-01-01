M1-1219-KC · storeport #1101 APPROVE · blocker 0 nit 2 · 본 head 7b52df066a74d9b17529873e1d9014ea73f3a02b

**쉬운 말 결론**
1. 정말 되나: 코드와 시험으로는 됩니다. 손으로만 뜨고, iMac 에서만 돌고, 하루 네 번을 기계가 지킵니다. GitHub 에서 진짜로 띄워 보는 것은 main 에 들어간 뒤에만 할 수 있어 아직 못 봤습니다.
2. 전과 똑같은가 · 안전한가: 지금 있는 검사와 클라우드 규칙은 한 줄도 바뀌지 않았습니다. 이 검사 자신은 돈을 쓰지 않습니다. 다만 이 검사가 묶음을 늦추는 동안 다른 PR 이 몰리면, 그 PR 이 원래 규칙대로 클라우드에 갈 수는 있습니다.
3. 머지해도 되나: 됩니다. 오케가 아래 규칙 한 줄을 지키면 그 틈도 막힙니다.

**오케가 지킬 규칙**: main 으로 가는 PR 의 ci 가 하나도 없을 때 한 번에 하나만 띄우고, 끝날 때까지 main 으로 PR 을 내거나 push 하지 않는다. 급하면 money-run 을 먼저 취소한다.

**Kyu 확인 항목**: 도구(제품 변화 없음) — 확인할 것 없음.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1101#pullrequestreview-6584157868
- 올리기 전과 뒤에 리포 이름과 번호(`storeport` #1101)를 확인했습니다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 입니다.

## 막는 것 일곱
| | 결과 |
|---|---|
| ① 클라우드로 갈 길 | 이 실행 자신은 없음 (러너 고정 · 넘겨주는 길 · 다시 돌리기) |
| ② 하루 4번 | 기계가 지킴. WIB 자정 경계가 맞고, 시작한 뒤 실패하거나 취소된 것도 셈 |
| ③ 지금 있는 워크플로 · 러너 · 머지 규칙 | diff 0 |
| ④ push 마다 | 안 돎 (`workflow_dispatch` 뿐) |
| ⑤ 이상한 PR 번호 · 다른 리포 | 모두 거절. 넣은 값이 셸에 들어가지 않음 |
| ⑥ 남는 틈 | 돈이 들 수는 있으나 원래 있던 규칙과 하루 한도(8번 + 추가 할당) 안. 위 규칙 한 줄로 막음 |
| ⑦ 고르는 표 | `scripts/hub-check-table.mjs` 를 그대로 씀 |

nit 2: 여러 개를 한꺼번에 띄우면 비키기가 늦어짐 · 합치기 실패를 모두 "충돌"로 적음. 자세한 것은 PR 에 있습니다.

## 돌린 것
| 명령 | 결과 |
|---|---|
| `node --test .github/scripts/money-run.test.mjs` | 17/17 · 종료 0 |
| `bash scripts/hub-check.sh --base origin/OKE-1226-G-next` | 통과 13 · 실패 1(`i18n 열쇠`) · 종료 1 |
| `node --test apps/wing/src/wing/i18n/messages.test.mjs` (`typescript` 를 이은 뒤) | 6/6 |
| 경계 · 이상한 값 넣기 (가짜 GitHub · 가짜 시계) | 20가지 모두 기대대로 |
| `route-heavy.sh --cloud-path` (읽기만) | open · 146/169 |
| `git merge-tree` · 지금 G-next `cb3b09d5` 와 | 충돌 없음 · 종료 0 |

- hub-check 의 실패 하나는 리뷰용 worktree 에 `typescript` 가 설치되지 않아서입니다. 이 PR 은 `apps/wing` 을 바꾸지 않았습니다.
- 진짜 AI · 결제 · 메시지 0. 코드 수정 0 · PR 가지에 push 0.

## 미검증
- GitHub 에서 첫 실행: 러너 배정 · PR 에 글 남기기 · iMac 에서 걸린 시간. 오케가 첫 실행을 봐야 합니다.
- 통합 시험과 걷기를 진짜로 돌리는 부분은 다시 돌리지 않았습니다(작성자의 기록만 봄).

이연 순증감: 새로 미룬 것 0 − 끝낸 것 0 = **0**
