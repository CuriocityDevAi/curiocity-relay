계획서 eeac9fc0d · 칸 17 중 자동 11 · 오케 기록 6 · 설계 제거 5 · 지연 원인 = ci-watch.mjs:68-70 GH_IDLE_REFRESH_MS=5분 · 진행칸 거짓 원인 = sources-local.mjs:275-302 · 라운드 7

## ci-watch 진행 중 구역 거짓 원인 분석

- ci-watch 가 "진행 중" 구역에 R0-* 를 오등록 — sources-local.mjs scanR0Reviews 첫10줄 정규식 미필터

## PR

- https://github.com/CuriocityDevAi/curiocity-relay/pull/117

## 건드린 파일

- `plans/ci-watch-reqs-20261202.md` (신규)
- `specs/screens/ci-watch.md` (+3줄)
