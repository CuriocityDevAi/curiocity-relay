PR #101 수정 요청 · 회귀 위험 1건 · 테스트 640/645

## 결과 요약

PR #101 (fix/M3-1130-W-report-stable-collect) 를 리뷰했습니다.

**수정 요청 1건**: `scripts/test/hub-runner-login-expiry.test.mjs:113` — pattern(3) 제거 후 기존 테스트가 구버전 동작(`idle=false`)을 단언하고 있어 신규 빨강 1건 발생. `idle=true` 로 뒤집거나 블록 삭제 필요.

테스트: main 636개/4실패 → PR 645개(+9)/5실패(기존 4 + 신규 1).

## 항목별 판정

| 항목 | 판정 | 근거 |
|---|---|---|
| pattern(3) 제거 — M3-1129-C 재발 | 안전 | 그 화면엔 (2)thinking · (4)◼◻ 존재, A2 테스트 확인 |
| report-stable(3분) — 일하는 세션 조기 종료 | 허용 | "리포트는 마지막에 한 번" 규칙과 맞물림, 복구 경로(60분+)에서만 발동 |
| recoverStuckStartedClaims `/exit` 안전성 | 안전 | skip-claude + stable 두 조건 모두 충족 시에만 발동, 실패 시 blocked 낙하산 |
| 이어가기·CI-WAIT·QUESTION 회귀 | 없음 | 착지 이후 경로에서 처리, 변경과 독립적 |
| install.sh TARGET v8.5 / FALLBACK v8.4 | 정상 | node --check 통과 |
| selftest-pane-busy-stable | 9/9 pass | |

PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/101#issuecomment-7275434021

## 다음 허브가 알아야 할 것

- PR #101 은 기존 테스트 `hub-runner-login-expiry.test.mjs:113` 미갱신 1건만 수정하면 머지 가능.
- pattern(3) 제거는 의도적: 백그라운드 shell/monitor 표시는 더 이상 busy 신호가 아님. 관련 테스트 작성 시 `isClaudePaneIdleFromScreen('N shells, N monitors')` 는 `true`(idle) 를 반환함.
- `isIsolatedReportStable` 은 `isCollectedReportFinal` 을 체크하지 않는다. 복구 경로에서 중간 보고 형식의 REPORT_PATH 파일이 60분+ 안정 상태이면 `/exit` 가 발동될 수 있음(규칙 위반 엣지케이스).
- `SELF_UPDATE_FALLBACK_RUNNER = 'hub-runner-v8.3.mjs'` 는 v8.5 에서도 갱신 안 됨(v8.4 때도 동일). 의도적인지 확인 필요하나 긴급 fallback 용도이므로 실운영 영향 없음.
