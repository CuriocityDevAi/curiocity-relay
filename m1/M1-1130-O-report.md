계량기 누락 원인: claim state가 "started" 고착 (러너 done-claim 단계 미실행) → extract.mjs가 done/blocked/cancelled 외 클레임 스킵 · 소급 4건 · PR #96

## 원인 (한 줄)
`extract.mjs`의 state 필터(`['done','blocked','cancelled'].includes(claim.state)`)가 완료했으나 `state=started`에 고착된 세션 4건을 스킵함. 러너가 report.md 미작성 세션에 대해 claim-done 업데이트를 수행하지 않아 클레임이 `started`로 남음.

## 2차 버그 확인
`extractLogPath` 정규식이 `로그:` (콜론, done 클레임 형식)만 매칭하고 `로그 ` (공백만, started 클레임 형식)를 무시함 — 위 fix에서 함께 수정.

## 소급 4건

| ID | model | started | done | input | output | cache_read | cache_write | cost_usd |
|---|---|---|---|---|---|---|---|---|
| M0-1130-L | claude-sonnet-4-6 | 02:00:38Z | 02:07:02Z | 63 | 29,157 | 2,827,811 | 161,185 | 1.346332 |
| M0-1130-M | claude-sonnet-4-6 | 02:23:32Z | 02:31:45Z | 95 | 74,105 | 6,385,160 | 261,765 | 3.125570 |
| M2-1130-M | claude-sonnet-4-6 | 02:38:54Z | 02:41:44Z | 51 | 23,561 | 1,619,474 | 173,469 | 0.904461 |
| M3-1130-N | claude-sonnet-4-6 | 02:00:40Z | 02:08:14Z | 99 | 42,532 | 3,949,225 | 164,909 | 1.884885 |

모든 값은 `~/.claude/projects/<encodedCwd>/*.jsonl` 세션 파일을 직접 집계(ccusage 없이 fallback 경로).

## 추가 누락 여부
오늘(2026-11-30) 1130 클레임 중 `state=started + [pane-exit-final]` 패턴 → 4건 (위 4건이 전부). 추가 누락 없음.

## 코드 수정
- `scripts/token-meter/extract.mjs`
  - `extractLogPath`: `로그:?` (콜론 optional)으로 정규식 완화
  - `processDate`: terminal 아닌 클레임도 `[pane-exit-final]` 감지 시 처리, log mtime을 effectiveDoneAt으로 사용
- `scripts/token-meter/extract.test.mjs`: 신규 테스트 6건 (`node extract.test.mjs` → 6/6 통과)
- `status/tokens/2026-11-30.jsonl`: 4건 소급 삽입 (중복 없음, 74건)

## PR
https://github.com/CuriocityDevAi/curiocity-relay/pull/96 — fix/M1-1130-O-token-meter → main
