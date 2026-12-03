PR #155 · 원문 그대로 ✓ · primary 응답 전달 ✓ · sim 실패 격리 ✓ · 테스트 5/5

## 작업 요약

- 브랜치: `feat/sim-w4-webhook-fanout-worker`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/155
- worktree: `~/projects/curiocity-relay-wts/M1-1203-L`

## 생성 파일

| 파일 | 설명 |
|------|------|
| `tools/webhook-fanout-worker/src/index.ts` | Worker 본체 (~35줄) |
| `tools/webhook-fanout-worker/wrangler.toml` | Cloudflare 배포 설정 (nodejs_compat 포함) |
| `tools/webhook-fanout-worker/src/index.test.ts` | vitest 5개 테스트 |
| `tools/webhook-fanout-worker/package.json` | 의존성 (vitest-pool-workers, wrangler) |
| `tools/webhook-fanout-worker/tsconfig.json` | TypeScript 설정 |
| `tools/webhook-fanout-worker/README.md` | 배포·콜백 URL 변경·되돌리기 절차 |

## 테스트 결과

```
Test Files  1 passed (1)
     Tests  5 passed (5)
```

- body·헤더(x-callback-token 포함) 바이트 동일 전달 ✓
- primary 응답(status·headers·body) 그대로 Xendit 반환 ✓
- sim 서버 실패 시 primary 결과 영향 없음 ✓
- SIM_FANOUT_TARGET_URL 없을 때 fetch 1회만 ✓
- SIM_FANOUT_TARGET_URL 빈 문자열일 때 fetch 1회만 ✓
