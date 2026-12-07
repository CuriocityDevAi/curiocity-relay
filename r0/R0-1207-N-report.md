R0-1207-N · PR #210 · REQUEST_CHANGES · 테스트 12/12 · 틀린 값 실패 구조 ✓ · 옵션 없음 동일 ✗ · CI 초록 ✓

## 판정: REQUEST_CHANGES

REQ 4 (`--expected` 없음 시 main 과 바이트 동일) 실패 1건. 나머지 6개 항목 모두 통과.

## 체크 결과

| # | 항목 | 결과 |
|---|------|------|
| 1 | 테스트 `node --test` | ✓ 12/12 pass |
| 1 | `npx playwright test --list` | ✓ Total: 1 test in 1 file |
| 2 | 틀린 값 → 실패 구조 | ✓ `toHaveText('Rp 99.999')` 생성 · absent → `toHaveCount(0)` |
| 3 | app → frameLocator 매핑 | ✓ pos/cd → `iframe#frame-{app}` · 잘못된 app → `iframe#frame-unknown` graceful |
| **4** | **`--expected` 없음 → main 바이트 동일** | **✗ 1줄 오프셋 (diff 39줄)** |
| 5 | sandbox 외 거부 · trace 없는 step 경고 | ✓ `payment_mode="live"` throw · step #99 경고 + 건너뜀 |
| 6 | regex `.` 이스케이프 | ✓ exact = string literal 안전 · regex = 패턴 직접 작성 (설계 의도) |
| 7 | CI (charter · dup-gate) | ✓ 모두 pass |

## REQ 4 상세 — 회귀

`scripts/sim-trace-to-playwright.mjs` L163–173:

```js
const sandboxLine = (expected && expected.paymentMode === 'sandbox')
  ? '// Xendit 테스트 모드 + 웹훅 통로 필요'
  : '';   // ← '' 로 header 배열에 삽입

const header = [
  ...
  sandboxLine,   // --expected 없으면 빈 줄 삽입 → 이후 전체 1줄 오프셋
  '//',
```

`--expected` 미지정 시 `sandboxLine = ''` → `\n`-join 으로 빈 줄 추가, 이후 모든 줄 1줄 오프셋.  
실측: diff 39줄 (내용 동일, 위치만 밀림).

PR 본문 "−−expected 없으면 기존 출력 그대로 (회귀 없음)" 주장과 불일치.  
단위 테스트 `옵션 없음 회귀`는 absence-pattern만 체크 → byte 비교 없어 미검출.

수정 방법: `sandboxLines = []` spread 로 대체하면 `--expected` 없을 때 줄 없음.

## 미검증 항목

없음 — 모든 REQ 항목 직접 실행 또는 코드 확인 완료.

## PR 코멘트

https://github.com/CuriocityDevAi/curiocity-relay/pull/210#issuecomment-7471875482
