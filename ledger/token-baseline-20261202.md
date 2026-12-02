# 허브 시작 문맥 토큰 기준선 (2026-12-02)

측정 기준: 각 허브 2026-12-02 첫 세션 첫 assistant 턴 usage (Claude session JSONL)
단위: 토큰 수 (K = 1,000)

## 측정값 (첫 턴)

| 허브 | 세션 ID | 첫 턴 total | cache_write | cache_read | input | 상태 |
|------|---------|------------|------------|-----------|-------|------|
| m0   | M0-1202-A | 34,332 | 20,064 | 14,262 | 6 | storeport cwd |
| m1   | M1-1202-A | 18,426 | 18,423 | 0 | 3 | pos-m1 cwd |
| m2   | M2-1202-A | 25,410 | 15,141 | 10,266 | 3 | hub-m2 cwd |
| m3   | M3-1202-A | 25,569 | 25,563 | 0 | 6 | pos-m3 cwd |
| r0   | R0-1202-A | 19,170 | 8,901 | 10,266 | 3 | pos-r0 cwd · CLAUDE.md 없음 |

> `cache_read` > 0 = 직전 세션 캐시 재사용. `cache_write` = 이번 턴 새로 캐시된 토큰.

## 구성 추정 (m1 기준 · cache_read=0 이므로 전체 가시)

m1 첫 턴 cache_write 18,423 추정 분해:

| 항목 | 크기(bytes) | 추정 토큰 |
|------|------------|---------|
| CLAUDE.md (328줄) | 18,750 | ~7,500 |
| AGENTS.md (319줄) | 17,006 | ~6,800 |
| 시스템 프롬프트(Claude Code 내장) | — | ~3,000 |
| MCP 서버 스키마 (연결 3개: Docs·GitHub·Drive) | — | ~1,000 |
| 사용자 첫 메시지 | — | ~100 |
| **합계** | | **~18,400** |

## MCP 서버 현황 (claude mcp list)

| 서버 | 상태 | 도구 수(추정) |
|------|------|-------------|
| claude.ai Claude Docs | ✓ Connected | ~8 |
| claude.ai Github | ✓ Connected | ~50 |
| claude.ai Google Drive | ✓ Connected | ~15 |
| claude.ai Google Calendar | ! Needs auth | ~12 |
| claude.ai Gmail | ! Needs auth | ~12 |
| plugin:sentry:sentry | ! Needs auth | ~5 |

미연결 서버(Calendar·Gmail·Sentry)도 tool 스키마 텍스트가 시스템 프롬프트에 포함 가능.

## 자동 로드 파일

- **공통 (m0~m3)**: CLAUDE.md + AGENTS.md (cwd 기준 자동 로드)
- **m0 추가**: EPIC-STATE.md · PROJECT.md · CLAUDE-CODE-WORKFLOW.md (§7 프로토콜 지시 → 세션 초반 로드)
- **r0**: CLAUDE.md 없음 (pos-r0 프로젝트) → 최소 문맥. cache_read 10,266 = 연결 MCP 스키마 재사용 추정

## 줄일 수 있는 후보 (권장만 · 설정 변경 금지)

1. **미연결 MCP 서버 제거** — Calendar·Gmail·Sentry는 인증 없이 연결 불가. tool 스키마 텍스트만 소비. 허브별 `.claude/settings.json`에서 필요 없는 MCP 비활성화 시 ~1,000-2,000 토큰 절감 가능. (설정 변경이므로 Kyu 승인 필요)
2. **AGENTS.md 분리 로드** — 현재 모든 허브가 세션 시작 시 AGENTS.md(~6,800토큰) 를 전체 로드. 오케 요약 명령 등 특정 맥락에서만 필요한 섹션을 별도 파일로 분리해 필요 시만 참조하면 절감 가능.
3. **스크립트 사전 집계** — decision-token-saving-20261128.md 항목4: 오케가 직접 확인하는 `typecheck·test·git log` 등을 아이맥 주기 실행 → `status/digest/` 한 파일로 미리 저장. 현재 m0가 34k로 가장 큰 이유인 EPIC-STATE.md·PROJECT.md 첫 로드를 digest 요약본으로 대체 시 m0 문맥 ~5,000-8,000 토큰 절감 추정.
