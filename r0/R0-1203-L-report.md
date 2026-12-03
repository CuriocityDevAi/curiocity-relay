#170 APPROVE · 분리 ✓ · 기본 명령 ✓ · 헌장 ✓

## REQ 1 — 포트별 조립 폴더 분리 ✓

4개 파일 일관 패치 확인:
- `assemble.mjs` L106: `simPort = SIM_PORT ?? 8095` → `sim-out/<app>-p<simPort>`
- `assemble-artifact.mjs` L64: 동일 패턴 → `sim-artifact/<app>-p<artSimPort>`
- `serve.mjs` L94+L111: `PORT = SIM_PORT ?? 8095` → `sim-out/<app>-p<PORT>`
- `sim-boot.sh` L275–278: `OUT_DIR="${APP_ID}-p${SHELL_PORT}"` + `SIM_PORT="$SHELL_PORT"` → assemble/serve 모두 반영

assemble ↔ serve 동일 공식 사용, 경로 불일치 없음.

e2e 직접 실행 결과:
```
Running 1 test using 1 worker
[9195] sample-toy-p9195
[9295] sample-toy-p9295
[per-port] 경로 분리 무간섭 확인: OK
1 passed (728ms)
```
9395/9495 포트도 동일 코드 경로 — 폴더 분리 보장.

## REQ 2 — Kyu 기본 명령(`bash scripts/sim-try.sh` 인자 없음) -p8095 ✓

`sim-try.sh` L33 `SIM_PORT=8095` 기본값 → L113 assemble에 전달 → `meros-pos-cd-p8095` 생성.
serve.mjs도 SIM_PORT=8095 수신 시 동일 경로 → 조립/서빙 일치.

## REQ 3 — 헌장 증가 0 · e2e green ✓

| 조항 | main | PR | delta |
|------|------|----|-------|
| A4 naming | 0 | 0 | 0 |
| A5 adapter | 29 | 29 | 0 |
| A1/B1/B2 | 0 | 0 | 0 |

A5 29건 기존 위반 그대로. PR 추가 위반 없음.

## 결과

- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/170#issuecomment-7382006731
- 직접 approve 불가(본인 PR) → 코멘트로 APPROVE 의견 제출
- worktree: ~/projects/curiocity-relay-wts/R0-1203-L (정리 완료)
