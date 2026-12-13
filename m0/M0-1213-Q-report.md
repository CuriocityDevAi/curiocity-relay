**M0-1213-Q 완료 — #573 의 거짓 초록 길을 막았고 푸시했음 (R0 재리뷰 대기 · 머지 안 함)**
새 head: `412cc93fda97527e35e9f813a23a92c21f165846` · https://github.com/CuriocityDevAi/storeport/pull/573

## 쉬운 말 결론
1. 손으로 새로 돌리거나 옛 실행을 다시 돌려도 PR 의 실패가 "all green" 으로 바뀌지 않게 고쳤습니다.
2. 리뷰어 표 8줄은 로컬 시험에서 모두 기대대로 나오고, #570 은 그대로 "all green" 입니다. 올린 직후의 CI 는 끝까지 기다리지 않았습니다.
3. 머지 전까지 자동 코멘트는 main 의 옛 코드가 쓰므로, #573 머지 판단은 코멘트가 아니라 `gh pr checks 573` 으로 해 주세요.

## 8줄 표 (전 = b000948 · 후 = 412cc93 · 스크립트 블록 + 가짜 gh)
| 같은 커밋의 상황 | 전 | 후 |
|---|---|---|
| 옛 실패 · 새 성공 | ✅ | ✅ |
| 옛 성공 · 새 실패 | ❌ | ❌ |
| 옛 성공 · 새 취소 (job 있음 / 0개) | ❌ / ⏳ | ❌ / ⏳ |
| **PR 실행 실패 · 새 dispatch 성공** | ✅ (틀림) | ❌ |
| **PR 실행 실패 · 새 dispatch 전부 skipped** | ✅ (틀림) | ❌ |
| 옛 성공 · 새 진행 중 | ⏳ | ⏳ |
| **옛 run re-run → 실패** | ✅ (틀림) | ❌ |
| **옛 run re-run → 진행 중** | ✅ (틀림) | ⏳ |

- Nit 반영: "옛 실행 N개는 셈에서 뺐어요 (그중 실패 n개 · 취소 m개)".

## 선택지 · 채택 · 이유
- 선택지: (a) 리뷰어안 = 이름+이벤트별 "가장 최근 시작" 1개 (b) 거기에 "번호가 가장 큰 실행"도 함께 (c) cancelled 만 제외
- 채택: (b)
- 이유: (a) 는 새 실행 실패 뒤 옛 run 을 re-run 해 성공시키면 ✅ 가 됨(시험 9 에서 확인) · (c) 는 옛 진짜 실패가 계속 남음

## #570 실데이터 (head 9ac824a · 읽기는 실제 GitHub · 쓰기는 가로챔)
`CI: ✅ all green` · 옛 실행 3개 제외 (그중 취소 2개 · 나머지 1개는 성공한 cancel-on-close).

## 오케가 여전히 조심할 경우
re-run 이 도는 동안에는 ci-summary 가 다시 실행되지 않아(`completed` 때만) 코멘트가 옛 초록으로 남을 수 있으니, 머지 직전에는 `gh pr checks` 를 함께 보세요.

## 실측
- `bash .github/scripts/ci-summary.test.sh`: 후 PASS=14 FAIL=0 exit 0 (/bin/bash 3.2 도 14/0) · 전(b000948) PASS=8 FAIL=6 exit 1 · main PASS=9 FAIL=5 exit 1
- actionlint 1.7.12 `-shellcheck ""` ci-summary.yml: exit 0 (shellcheck 미설치)
- `pnpm run check:pr`: PASS=5 FAIL=0 (lint·typecheck·단위 테스트는 "변경 없음" 스킵) · naming-check PASS
- 자기 브랜치 ci-summary 수동 실행 1회(run 49072563678): success · #573 코멘트에 `⏳ 2 pending` 정상 작성 (다른 PR 코멘트는 안 건드림)
- origin/main 을 머지 커밋으로 반영(뒤처짐 1개). PR 변경 파일은 `ci-summary.yml` 과 새 시험 `.github/scripts/ci-summary.test.sh` 2개 · 제품 코드 0줄
- PR 본문 확인 항목 갱신함

## 미검증
- 실제 GitHub 에서 dispatch / 옛 run re-run 을 일으켜 재현 (가짜 입력으로만 확인)
- 새 head 의 PR CI 최종 결과 (`ci`·`workflow-lint` 진행 중일 때 종료)
- dispatch 성공이 ruleset 필수 검사를 채워 주는지 (코멘트와 별개 · 이번 범위 밖)
- 새 시험은 CI 에 연결하지 않음 (손으로 실행)

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
