R0-1228-A · relay #442 APPROVE · blocker 0 nit 2 · 본 head 787ad2ad734761909759451f23946fdc5abeec53
색이 맞게 나옵니다. 예상 45분 · 상한 60분 일감은 45분까지 초록, 46분부터 노랑 "예상 45분 넘김", 61분부터 빨강 "상한 초과"입니다.
다른 칸은 그대로입니다. 새 기준은 허브작업 칸에만 들어갑니다.
머지해도 됩니다. 새로 깨진 시험은 없고, 머지 뒤 tower 가 v1.67 로 다시 떠야 화면에 보입니다.

PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/442#pullrequestreview-6528669661
(`curiocity-relay/pull/442` 맞음 · 같은 계정이라 COMMENT 리뷰, 본문 첫 줄 `판정: APPROVE`)

## 요구별 확인
1. 범위: 바뀐 파일은 적힌 4개뿐. `scripts/tower.mjs` 는 버전 줄 1.66→1.67 한 줄. 러너 본체 · self-update · hubs-tmux · 제품 코드 0줄.
2. 시험: 아래 표. 새 실패 0.
3. 색 규칙: `buildPipelineView` 를 임시 폴더로 직접 불러 main 과 비교.
4. 다른 칸: `thresholdOverride` 를 채우는 곳은 `column === 'hub'` 한 곳, `classifyAge` 를 부르는 제품 코드도 한 곳. 다른 칸은 override 가 undefined 라 색이 같음.
5. 큐 파일: 도는 허브(최대 5개)만, all.json 에 예상이나 `budget_s` 가 빠졌을 때만 읽음. 읽기+해석 약 0.06ms. 파일 없음 · 빈 파일 · 깨진 바이트 · 권한 없음 · 폴더일 때 모두 예외 없이 28/40. 실제 `queue/m3/M3-1219-CV.md` 는 예상 45 · 상한 60 으로 읽힘.
6. 웹 tower: `ci-watch-web/server.mjs` 가 tower 의 `collectData` 를 그대로 씀. 그 재료인 `buildExtendedView().inProgress` 에서 46분 카드가 노랑 "예상 45분 넘김"으로 나옴.

| 경과 (예상 45 · 상한 60) | main | head |
|---|---|---|
| 29분 | 노랑 "상한 초과" | 초록 · 글 없음 |
| 45분 | 빨강 | 초록 |
| 46분 | 빨강 | 노랑 "예상 45분 넘김" |
| 60분 | 빨강 | 노랑 "예상 45분 넘김" |
| 61분 | 빨강 | 빨강 "상한 초과" |

둘 다 없음: 28분 노랑 · 40분 빨강(기존과 같음). 예상만 앎: 100분도 노랑. 상한만 앎: 60분 초록 · 61분 빨강.

## nit (머지를 막지 않음)
1. 풀리지 않은 stuck(API 오류 등)이 있어도 예상 시간 안이면 카드가 초록이라 주의 목록에 안 들어감. main 은 28분부터 들어갔으니 예상 45분 일감은 그만큼 늦어짐. 이유 글은 카드에 남음. stuck 미해결이면 경과와 상관없이 주의로 올리는 후속을 권함.
2. `parseQueueText` 는 글 전체에서 처음 나오는 "상한 N분"을 집음. `queue/m1/M1-1228-A.md` 는 자기 상한이 45분인데 인용문의 60분이 먼저 나옴. `budget_s` 가 없을 때만 쓰이고, 이 PR 전부터 있던 함수.

## 친 명령과 결과
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/test/tower-hub-limit-m1-1228-a.test.mjs` (head) | 0 | 8/8 |
| 관련 시험 head (파일마다 임시 HOME · `node --test --test-timeout=90000 <파일>`) | 파일 4개 빨강 | 63개 · 통과 951 · 실패 17 |
| 같은 방법 main (7dbfd55208) | 같은 4개 빨강 | 62개 · 통과 943 · 실패 17 |
| `node --check scripts/tower.mjs` | 0 | — |
| `git merge-tree --write-tree origin/main HEAD` | 트리 나옴 | 충돌 표시 없음 |

- 관련 시험 = `scripts/test` · `scripts/__tests__` 중 tower · pipeline-view · thresholds · ci-watch 를 언급하는 파일.
- 두 쪽 모두 빨강: `tower-v4`(1) · `ci-watch-m2-1129-k`(1) · `ci-watch-v2`(14) · `tower-m2-1203-e`(1). 실패한 시험 이름 목록도 똑같음.
- PR 의 CI: charter · sim-unit · dup-gate 초록.

## 미검증
- 떠 있는 tower · 웹 tower 화면, 웹 화면 시험(Playwright): 돌리지 않음.
- 지금 `state.json` 스냅샷에는 허브작업 카드가 없어 실제 카드로는 못 봄(임시 폴더 값으로 확인).
- main 과 합친 사본에서 시험은 돌리지 않음(그 사이 main 의 `scripts/` 변경은 worktree-sweep 두 파일뿐).

## 기술 선택
- 선택지: 리포트를 relay `r0/R0-1228-A-report.md` 에 / 러너 리포트 폴더에
- 채택: `~/.hub-runner/reports/r0/R0-1228-A/report.md` 한 곳
- 이유: 실행 지시가 이 경로를 우선으로 정했고, 올리는 것은 러너가 함

이연 순증감: 0 (해소 0 · 새로 0 · nit 2개는 권고만)
코드 수정 · PR 가지 push · 머지 없음. 임시 워크트리 2개는 지움.
