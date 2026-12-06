M0-1207-H · PR #206 · raw hex 정의부 밖 0 ✓ · 테스트 6/6 ✓

## 작업 내용

- 파일: `sim/core/shell/index.html`
- `.bc-*` 규칙 raw hex 20종 36회 → CSS 변수 교체

## 추가한 `:root` 변수 (13개)

```
--bc-card-border: #EEDBA4
--bc-thumb-bg: #EFEFEB
--bc-thumb-empty-fg: #BDBDB8
--bc-sub-fg: #5E5E59
--bc-unsent-bg: #FFF8E6  --bc-unsent-fg: #8A5A00
--bc-sent-bg: #E6F4EA    --bc-sent-fg: #1A5C34    --bc-sent-border: #A6D9B4
--bc-fail-bg: #FCE8E8    --bc-fail-fg: #8A2E2E    --bc-fail-border: #E8A0A0
--bc-del-border: #C9A0A0
```

## 재사용한 기존 변수

`--chip-expected-fg`, `--chip-expected-border`, `--chip-unvisited-fg`, `--color-fg`, `--color-accent`, `--color-border`, `--surface`

## 검증 결과

- `.bc-*` 규칙 raw hex: 0 ✓
- M0-1207-G 테스트: 6/6 통과 ✓
- 커밋: a5cc814c0
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/206
