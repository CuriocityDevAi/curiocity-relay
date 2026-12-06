fork #347 APPROVE · 범위 ✓ · 오류 드러남 ✓ · 포트 분리 ✓ · CI 둘 다 초록 ✓

## 범위

변경 파일 4개만: `url-proxy.ts` · `cd-seed.ts` · `playwright.config.ts` · `ci.yml` 1줄.
앱 코드·case1c spec 없음. MERGEABLE.

## A-2 오류 삼킴 범위

`url-proxy.ts` · `cd-seed.ts` 동일 패턴 적용:

```ts
const isTeardown = /Target closed|context (was )?destroyed|context disposed/i.test(msg)
  || page.isClosed();
await route.abort().catch(() => {});
if (!isTeardown) throw err;
```

- teardown 경쟁 오류만 삼킴 (Target closed / context destroyed / page.isClosed())
- 그 외 실패는 `throw err` 재스로우 → 테스트 단독 실패, process exit 없음
- route.abort() 자체도 .catch(()=>{})로 teardown 시 무해 처리
- unhandled rejection → process exit 재발 없음 ✓

## A-3 서버 재사용 · 포트 분리

| 항목 | 확인 |
|------|------|
| `reuseExistingServer: !process.env.CI` 복원 | CI에서 항상 새 서버 기동 ✓ |
| `PW_PORT` 기본값 `4321` | 로컬 기존과 동일 ✓ |
| `ci.yml` playwright 잡 `PW_PORT: 4322` | e2e-cd-pos(4321)와 충돌 없음 ✓ |

## CI (HEAD 3c22f14)

| 잡 | 결과 |
|----|------|
| playwright | ✅ pass (7m21s) |
| e2e · case 1 (실서버) | ✅ pass (2m42s) |
| assertions / flow-tests / unit-tests | ✅ pass |
| lint / actionlint / route | ✅ pass |

## 비고

동일 계정 Approve 불가 → PR #347에 COMMENT로 재리뷰 결과 기록 완료.
