fork#330 APPROVE · fork#329 보류 · CI 빨강(e2e case1 선행 실패·PR 무관)

## fork#330 — corepack 우회 · pnpm@9.15.0 직접 설치

- 의도 외 변경: 없음 (e2e-cd-pos.yml 1파일)
- pnpm@9.15.0 = storeport packageManager 일치 (fork package.json 에 packageManager 없음)
- MBP 안전: 기존 fallback 도 동일 경로였으므로 동작 변화 없음
- 매 run 재설치 비용: ~15-30s, 허용 범위
- CI run 46445960729: actionlint·assertions·flow-tests·lint·playwright·unit-tests·route 초록 / e2e case1 빨강(선행 Playwright 8건 실패)
- 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/330#issuecomment-7283410730

## fork#329 — 미러 SHA 가드

- base = master ✓
- 본문 storeport#517 표기 ✓
- CI run 46439412222·46439412102: CI 전체 초록 / e2e case1 빨강(동일 선행 실패)
- 머지 보류 권고: M2-1130-AB 가 동일 파일(e2e-cd-pos.yml) 수정 예정 · 태스크 명세에 fork#329 흡수 또는 대체 지시 명시
- 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/329#issuecomment-7283413758
