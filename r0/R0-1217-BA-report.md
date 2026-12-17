R0-1217-BA · relay #350 APPROVE · blocker 0 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head e72edd13b8567ef16684b2fb596d2896813081de

쉬운 말 결론
1. 고친 것이 정말 되나: 됩니다. 설계심 위쪽 안내가 1024 · 1440 폭에서 잘리지 않고 [? 전체 안내]가 늘 보이며, 누르면 옛 문구 14항목이 하나도 빠지거나 바뀌지 않고 펼쳐집니다. 가로 스크롤 0.
2. 다른 앱으로도 도나: 돕니다. 견본 앱(sample-toy) 설정으로도 같은 시험이 3번 다 초록이고, 금지어 검사 합계는 main 과 같습니다(36=36).
3. 머지해도 되나: 됩니다(CI 초록 · main/#347/#349 와 충돌 0). 다만 1024 폭에서 펼친 목록이 단추 4개를 잠깐 가리는 점 등 작은 개선 3건은 후속 몫입니다.

막힘: 없음. (같은 계정이라 APPROVE 리뷰가 막혀 COMMENT 리뷰 첫 줄에 `판정: APPROVE`.)

Kyu 확인 항목: 설계심 위쪽 안내가 잘리지 않고 [? 전체 안내] 를 누르면 전체 목록이 펼쳐짐.

## PR 리뷰 주소 (리포 · 번호 두 번 확인)
https://github.com/CuriocityDevAi/curiocity-relay/pull/350#pullrequestreview-6394698632 (state COMMENTED · commit e72edd13b · 첫 줄 `판정: APPROVE`)

## 실제로 친 명령 · 종료 코드 · 합계 (워크트리 ~/projects/curiocity-relay-wts/R0-1217-BA · head detach)
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx playwright test -c scripts/__tests__/sim-hint` 1·2·3회 | 0·0·0 | 12/12 ×3 (1.1m · 1.0m · 1.0m) |
| `npx playwright test -c scripts/__tests__/sim-flow` (마지막 1회) | 0 | 103/103 (14.3m) |
| `cd sim && npm run test:unit` | 0 | 466/466 · 문제 0 |
| `bash scripts/sim-charter-check.sh --mode report` head / main(git archive 사본) | 0 / 0 | 36 / 36 |
| `gh pr checks 350` | 0 | charter · dup-gate · sim-unit pass |
| `git merge-tree --write-tree origin/main e72edd13b` | 0 | 충돌 0 (가지는 main 보다 51 커밋 뒤) |
| `git merge-tree --write-tree pull/347/head e72edd13b` | 0 | 충돌 0 |
| `git merge-tree --write-tree pull/349/head e72edd13b` | 0 | 충돌 0 |
| 내 탐침 e2e(1024 사이드바 열림/닫힘 · 1440 × 두 앱, 커밋 안 하고 지움) | 0 | 6/6 |
| 시험 뒤 이 워크트리에서 띄운 듣기 포트 | — | 0 (남은 node 듣기는 M0-1217-Z · M1-1217-AF · M0-1217-PA 워크트리 것) |

## 문구 보존
main 옛 안내 문자열 == `HINT_FULL` (바이트 비교 True) · 14항목 = 펼친 목록 14 li · 빠짐 0 · 바뀜 0.
| # | 항목 | 펼친 목록 |
|---|---|---|
| 1 | 클릭 = 실제 조작 | 있음 |
| 2 | Shift + 클릭 = 말풍선 대상 선택 | 있음 |
| 3 | Shift + 드래그 = 영역 선택 | 있음 |
| 4 | [화면 전체] = 화면 단위 | 있음 |
| 5 | 단계 사이 ＋ (Shift + 클릭) = 새 단계 | 있음 |
| 6 | Esc = 선택 해제 | 있음 |
| 7 | [버리기] = 이번 기록 지우고 처음부터 (승인·실패 저장 뒤엔 [새 길 시작] = 앱 화면만 처음으로 | 있음(괄호 열림 — nit 2) |
| 8 | 승인한 길과 보낸 말풍선은 남음) | 있음(괄호 닫힘 — nit 2) |
| 9 | 단축키: ⌘O 보내기(Enter) | 있음 |
| 10 | ⌘A 승인(Enter) | 있음 |
| 11 | C 말풍선 입력칸 포커스 | 있음 |
| 12 | ⌘Enter 말풍선 달기 | 있음 |
| 13 | 프레임 오른쪽 아래 손잡이 = 크기 조절 | 있음 |
| 14 | 기기 프리셋으로 해상도 변경 | 있음 |

## 좁은 폭 · Esc
- 1024(사이드바 열림/닫힘) · 1440, 두 앱: 짧은 줄 scrollWidth 264 = clientWidth 264 · [?] 보임 · 펼친 뒤 가로 스크롤 0.
- 펼친 목록이 가리는 단추(elementFromPoint): 1024 열림 4개(말풍선 켜짐 · 보낸 말풍선 · 경로 목록 · 통과로 종료) · 1024 닫힘 1개 · 1440 0개. 닫으면 다시 눌림 → nit 1.
- Esc: 펼침이면 Esc 한 번이 안내만 닫음 · 캡처 단계 처리(크게 보기 · 실패 창 · 보낸 말풍선)가 먼저면 안내는 다음 Esc 에 닫힘 · flow.js `_escSnap` 은 다음 render 에서 null → 말풍선 쓰던 글 안 꼬임. 충돌 없음(nit 3: 입력칸에서 Esc 한 번 더 필요).

## nit 3 (blocker 아님)
1. 펼친 목록이 1024 에서 단추 최대 4개를 가림 · 바깥 클릭으로 안 닫힘.
2. ' · ' 나누기로 괄호가 7·8번 두 항목에 걸침 · `단축키:` 머리가 첫 항목에만 붙음.
3. 안내 펼침 + 말풍선 입력칸에서 Esc → 안내 먼저 닫히고 두 번째 Esc 에 선택 해제.

## 범용 5항
1 해당 없음 · 2 통과(새 팝업 레인 수 무관 · e2e ③ 설정의 모든 레인 + 가로 스크롤 0 · sample-toy 로도) · 3 해당 없음 · 4 해당 없음 · 5 통과(charter 36=36 · 새 코어 코드에 앱 이름·경로 없음 · 시험은 /sim-config.json 에서 레인·프리셋 읽음).

## 스샷 · 로그
- 스샷: /private/tmp/claude-501/s/119577203714/scratchpad/shots/ (hint-narrow-meros-pos-cd-1024 · -800 · sample-toy-1024 · -480 · hint-open-* · r0-open-<앱>-<폭>-sb0|1)
- 로그: /private/tmp/claude-501/s/119577203714/scratchpad/{hint1,hint2,hint3,flow,unit,probe,charter-head,charter-main}.log

## 이연 순증감
+3 (새로 미룬 것 = nit 3건 후속 권고 · 끝낸 미룬 것 0)
