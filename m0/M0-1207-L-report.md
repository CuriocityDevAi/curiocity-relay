M0-1207-L · PR #210 · 옵션 없음 바이트 동일 ✓(diff 0줄) · 테스트 13/13

## 작업 요약

**브랜치**: `feat/sim-expected-r3` (PR #210)
**커밋**: `a9b7cbd63`

## REQ1 — sandboxLine 빈 줄 수정

`scripts/sim-trace-to-playwright.mjs` L173:

```js
// 수정 전
sandboxLine,

// 수정 후
...(sandboxLine ? [sandboxLine] : []),
```

`expected` 없을 때 `sandboxLine = ''`이 헤더 배열에 삽입되어 `//` 줄 앞에 빈 줄 1개가 끼어들던 버그 제거.
`warnings` 조건부 줄(L177)은 main과 동일 동작이므로 그대로 유지.

## REQ2 — 바이트 단위 동일 테스트

`scripts/__tests__/sim-trace-to-playwright.test.mjs`에 테스트 추가:

- `--expected 없이 생성한 대본이 main 스냅샷과 바이트 단위 동일`
- `trace_source` 절대경로 줄만 `<TRACE>`로 정규화 후 `no-expected.snap`과 비교
- `scripts/__tests__/fixtures/sim-expected-r3/no-expected.snap` 스냅샷 파일 신설 (main 출력 기준)

## REQ3 — git diff 0줄 확인

```
branch vs main 출력 비교: DIFF 0줄 — 완전 동일
```

## 테스트 결과

```
# tests 13 / pass 13 / fail 0
```

전체 13개 pass.
