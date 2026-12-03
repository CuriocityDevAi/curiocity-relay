PR #170 · 포트별 분리 ✓ · 동시 기동 무간섭 ✓ · 헌장 ✓

## 변경 파일

| 파일 | 변경 내용 |
|------|-----------|
| `sim/core/build/assemble.mjs` | `SIM_PORT` env 로 기본 out 경로 `<app>-p<port>` 로 변경 |
| `sim/core/build/serve.mjs` | `OUT_DIR` 기본값에 `-p${PORT}` 추가 |
| `sim/core/build/assemble-artifact.mjs` | `SIM_PORT` 기반 경로 suffix 추가 |
| `scripts/sim-try.sh` | assemble 호출 시 `SIM_PORT` env 전달 |
| `scripts/sim-boot.sh` | `OUT_DIR` 및 assemble 호출에 `SHELL_PORT` 반영 |
| `sim/verify/assemble-per-port.spec.mjs` | 9195/9295 동시 조립 무간섭 테스트 신설 |
| `sim/verify/playwright.config.mjs` | 신규 spec testMatch 에 추가 |

## 검증 결과

- **포트별 분리**: `sample-toy-p9195` / `sample-toy-p9295` 별도 디렉토리 생성 확인
- **동시 기동 무간섭**: 마커 파일 테스트 — 한쪽 경로에 쓴 파일이 다른 쪽에 없음 확인 (1 passed)
- **헌장 A4 위반**: 0건 (`bash scripts/sim-naming-check.sh`)
- **사이드카·dist 캐시**: sha 기반 공유 유지 (변경 없음) — 조립 결과(`OUT_DIR`)만 분리

## 설계 결정

`SIM_PORT` env 는 assemble.mjs 와 serve.mjs 모두 같은 의미 — "이 조립/서빙의 포트". 기본값 8095. `--out` 또는 `SIM_OUT` 명시 시 suffix 없이 그대로 사용 (기존 CI 호환).
