PR #124 · relay 업로드 12-01·12-02 ✓ · 0세션 원인: `catch {}` silent+transient npx 출력 혼입 → 에러 로그 추가 · outcome None 49.7%→0% · 허브 시작 문맥 m0 34k/m1 18k/m2 25k/m3 26k/r0 19k

# M2-1202-H 완료 리포트

## REQ 1: run.sh untracked 감지 수리 ✓

- **파일:줄** `scripts/token-meter/run.sh:30`
- **수정**: `git diff --quiet HEAD -- status/tokens/` → `[ -z "$(git status --porcelain -- status/tokens/)" ]`
- **실증**: `2026-12-01.jsonl` · `2026-12-02.jsonl` PR #124 커밋에 포함 (status: `A`) → relay 업로드 ✓

## REQ 2: ccusage sessions loaded: 0 원인 판정 + 고침 ✓

- **파일:줄** `scripts/token-meter/extract.mjs:105`
- **원인**: `catch {}` 무소음 처리 → npx 업데이트/설치 메시지가 stdout 혼입 시 `JSON.parse` 실패 → `{}` 반환 · 외부 환경 의존(transient)
- **수정 1**: `catch(e)` + `console.error` 에러 로그 추가 (다음 발생 시 원인 확인 가능)
- **수정 2**: `ccusageAvailable=0` AND 기존 파일 존재 시 덮어쓰기 방지 가드 추가 (extract.mjs 주 루프)
- **확인**: `node extract.mjs --date 2026-12-02` → `ccusage sessions loaded: 45` 정상 (22 records 생성)

## REQ 3: outcome None 31%→0% 소급 ✓

- **원인**: 2026-11-25~11-27 파일이 outcome 필드 추가 전 구 버전으로 생성됨
- **수정**: `extract.mjs --since 2026-11-25 --until 2026-11-27` 재실행 → outcome 100% 채움
- **전후**: 741건 중 368건 None (49.7%) → 747건 중 0건 None (0.0%)
- **PR 포함**: 11-25·11-26·11-27 jsonl 갱신, 12-01·12-02 신규 추가

## REQ 4: 허브 시작 문맥 측정 ✓

측정 기준: 2026-12-02 각 허브 첫 세션 첫 assistant 턴 usage

| 허브 | 세션 | 첫 턴 total | cache_write | cache_read | input |
|------|------|------------|------------|-----------|-------|
| m0   | M0-1202-A | 34,332 | 20,064 | 14,262 | 6 |
| m1   | M1-1202-A | 18,426 | 18,423 | 0 | 3 |
| m2   | M2-1202-A | 25,410 | 15,141 | 10,266 | 3 |
| m3   | M3-1202-A | 25,569 | 25,563 | 0 | 6 |
| r0   | R0-1202-A | 19,170 | 8,901 | 10,266 | 3 |

구성 추정 (m1 기준): CLAUDE.md ~7,500 + AGENTS.md ~6,800 + 시스템프롬프트 ~3,000 + MCP스키마 ~1,000 + 사용자메시지 ~100 ≈ 18,400
상세: `ledger/token-baseline-20261202.md`

## REQ 5: 테스트 추가 ✓

`extract.test.mjs` 에 [3][4] 추가:
- [3] `git status --porcelain` untracked 감지 · 구 `git diff --quiet` 미감지 증명
- [4] ccusage=0 기존파일 보존 · 신규파일 허용

결과: `12 passed, 0 failed`

## 브랜치/커밋

- 브랜치: `fix/token-meter-untracked`
- 커밋: `d6049c13e`
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/124
- 머지: 금지 (러너 소관)
