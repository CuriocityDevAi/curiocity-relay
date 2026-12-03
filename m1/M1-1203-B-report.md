PR #335 · sample-toy READY ✓ · 정리 ✓ · meros 하드코드 0 ✓ · 테스트 5/5

## 작업 요약

- 브랜치: `feat/sim-p3-boot` → PR #335
- PR URL: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/335

## 생성 파일

| 파일 | 내용 |
|---|---|
| `scripts/sim-boot.sh` | 공통 기동기 · 150줄 · meros 하드코드 0 |
| `scripts/sim-try.sh` | sim-boot.sh 래퍼 1줄 (MEROS 미변경) |
| `sim/apps/sample-toy/manifest.yaml` | 견본 앱 매니페스트 |
| `sim/apps/sample-toy/server.js` | 견본 HTTP 서버 |
| `sim/apps/sample-toy/test-boot.sh` | 통합 테스트 5/5 |
| `sim/apps/grownest-mock/manifest.yaml` | dry-run 검증용 모의 매니페스트 |

## 실측 결과

```
bash scripts/sim-boot.sh sim/apps/sample-toy/manifest.yaml --port 8099
[sim-boot] boot: node .../sample-toy/server.js --port 8099
[sim-boot] waiting for http://127.0.0.1:8099/ (up to 20s)
READY 8099
→ curl http://127.0.0.1:8099/ → {"status":"ok","rule":"static","fixtures":{...}}
→ Ctrl-C 후: [sim-boot] teardown: stop pid ... · port 8099 clean

bash scripts/sim-boot.sh sim/apps/grownest-mock/manifest.yaml --port 8099 --dry-run
→ READY 8099 (dry-run)

grep -ci meros scripts/sim-boot.sh → 0

bash sim/apps/sample-toy/test-boot.sh
=== sim-boot test: sample-toy port 18099 ===
  PASS: dry-run READY
  PASS: dry-run rule
  PASS: READY 18099
  PASS: HTTP 200
  PASS: port clean
=== result: 5 passed · 0 failed ===
```

## check:pr 요약

```
PASS=4  FAIL=1
PASS: 머지 여부 · origin/master 충돌 없음 최신 상태 · lint(스킵) · typecheck(스킵)
FAIL: 단위 테스트 (m1-1127-m-receipt-lines-sync snapshot-types.ts 해시 불일치)
      → P-3 변경 전부터 origin/master 에 존재하는 기존 실패 · P-3 변경과 무관
```
