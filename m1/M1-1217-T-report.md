M1-1217-T · 착지 · relay PR #316 · after 우선 판정 + 이행 다시 · dry-run 바로 넘어감 1 · H-16/17 manual 예

**쉬운 말 결론**
1. 검사가 이제 "지금 기다리는 것"(after)에 번호가 있으면 after 만 본다 — 기다림 글에 남은 끝난 번호로 통과시켜 오케 기록을 한 단계 뒤로 덮어쓰던 구멍이 막혔다.
2. 리뷰가 짚은 두 항목(main 새 번호 H-1217-14 · 15)은 이제 기계가 안 건드리고 manual 로 남는다. dry-run 에서 바로 넘어가는 것은 H-1217-03 하나뿐이고, after 에 그 번호가 그대로 있어 맞다.
3. 가지를 main 에 맞추고 이행을 다시 했다 · 시험 55/55 · CI 4/4 초록 · 머지는 안 함(리뷰 대기 · 네 번째 판정).

## 한 것
- 가지 `M1-1217-C`(PR #316)에 이어 커밋 · 새 PR 없음 · 워크트리 ~/projects/curiocity-relay-wts/M1-1217-T(로컬 가지 M1-1217-T → `git push origin HEAD:M1-1217-C`)
- 커밋: 2bc2c4e(고침 + 시험 2 + 문서 1줄) · 02b470a(merge origin/main e308d14 · plan.json 은 main 쪽에서 다시 이행)
- **새 head sha: 02b470aac1228e65c8c0b5541bde8b9bedd9f8e2** (옛 fa2ccaa)
- 바꾼 파일: scripts/ledger-check.mjs(hasRef 1줄 + staleConds text 1줄) · scripts/__tests__/ledger-check.test.mjs · scripts/__tests__/ledger-sync.test.mjs · docs/ledger-plan.md(4-2 1줄) · ledger/plan.json(이행 결과)

## 실제로 친 명령 · 종료 코드 · 합계 (로그: /private/tmp/claude-501/s/197494415248/scratchpad/T/)
| 명령 | exit | 결과 | 로그 |
|---|---|---|---|
| 빨강: `node --test scripts/__tests__/ledger-check.test.mjs scripts/__tests__/ledger-sync.test.mjs` (고치기 전) | 1 | 38 중 36 pass · 2 fail(새 시험 2개) | red.log |
| 초록: `node --test scripts/__tests__/ledger-{check,sync,migrate}.test.mjs scripts/__tests__/tower-export-waits.test.mjs` | 0 | 55/55 | green.log · final.log(merge 뒤 다시) |
| 망가뜨리기: after 우선 줄 되돌림(scratch · 복구 · 커밋 안 함) 뒤 같은 명령 | 1 | 53/55 (새 시험 2 빨강) | break.log |
| `git show origin/main:ledger/plan.json > p.json && node scripts/ledger-migrate.mjs p.json --out ledger/plan.json` | 0 | kyu_todo 20 · held 19 · 빠진 제목 0 · 규칙 낡음 7 · 검사 오류 0 | migrate.log |
| `node scripts/ledger-check.mjs --mode pr` | 0 | 오류 0 · 경고 0 | check.log |
| `node scripts/ledger-sync.mjs --dry-run --remote <임시 bare(main=02b470a)> --state-dir <임시>` | 0 | 닫힘 0 · 넘어감 1(H-1217-03) · 지움 0 · 경고(manual) 7 | dryrun.log · state/last.json |
| `git merge-tree --write-tree origin/main HEAD` | 0 | 충돌 없음 | — |
| `gh pr checks 316 --watch` | 0 | charter · dup-gate · ledger-check · sim-unit 4/4 pass | checks.log |

- ledger-sync 설치 · launchctl 안 함 · 진짜 relay main 에 쓰지 않음 · --no-verify 안 씀.
- dry-run 넘어감 H-1217-03: 조건 claim:M2-1217-A:done 번호가 after("M2-1217-A 러너 고치기 뒤")에 그대로 · claim state=done · 다음 단계가 오케 머지 확인(manual). H-16/17 모양(H-1217-14 relay #316 · H-1217-15 #595 후속)은 manual.
- PR #316 본문에 "R0-1217-W 고침" 절(쉬운 말 3줄 · 빨강→초록 표 · dry-run 표 · 선택지 A/B/C 채택 A) 붙임.

## 선택지 · 채택 · 이유
- A) after 에 번호 있으면 after 만(리뷰 권고) · B) waiting_for 화살표 앞 첫 번호만 · C) after · waiting_for 양쪽 다
- 채택 A — 리뷰 권고 그대로 · 한 줄 · 글 꼴에 안 기댐. C 는 번호 없는 after(H-14 모양)를 막음.

## 이연 순증감
- 새로 미룬 것 3(R0-1217-W nit ①changes 120자 잘림 ②kyu_todo staleConds ③ledger-check.yml migrate 시험 안 돎 — PR 본문에 적음) − 끝낸 미룬 것 0 = **+3**
- 미검증: 없음(진짜 Air 설치 실행은 범위 밖 · M2 일)
