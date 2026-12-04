PR #144 (test-portal) · tick 당 읽는 양 386MB → 896KB · RSS 최대 507MB→22MB · 결과 동일 ✓

## 변경 요약

- **브랜치**: `fix/kyu-bridge-tail-read` (test-portal)
- **커밋**: `3db4cc1`
- **PR**: https://github.com/CuriocityDevAi/test-portal/pull/144

## 수정 내용

### 1. status-watcher.mjs — tail-read 방식

`loadRecentActivity()` 개선:
- 기존: 허브별 모든 jsonl 파일을 통째로 읽음 (`readFileSync`) → 386MB/tick
- 변경: 허브당 mtime 최신 3파일 × 끝 128KB만 읽음 (`openSync` + `readSync` offset) → 896KB/tick
- `tailReadLastActivity(filePath, sessionId)` 헬퍼 export (테스트용)
- `setClaudeProjectsDir(dir)` 주입점 추가 (테스트용)
- 상수: `TAIL_BYTES = 128 * 1024`, `TOP_N_FILES = 3`

### 2. session-manager.mjs — stdout/stderr 상한

```js
const MAX_OUTPUT_BYTES = 1024 * 1024; // 1MB
stdout += s;
if (stdout.length > MAX_OUTPUT_BYTES) stdout = stdout.slice(-MAX_OUTPUT_BYTES);
// (stderr 동일)
```

### 3. 테스트 — status-watcher-tail-read.test.mjs (8 케이스)

| 케이스 | 내용 |
|--------|------|
| 소파일 tool_use 있음 | timestamp 반환 ✓ |
| tool_use 없음 | null ✓ |
| 파일 없음 | null ✓ |
| 대파일 꼬리 tool_use | 옛/새 결과 동일 ✓ |
| 여러 tool_use | 최신 1건 반환 ✓ |
| 소파일 첫줄 버리지 않음 | 마지막 tool_use 반환 ✓ |
| 머리에만 tool_use (꼬리 없음) | null 허용 동작 문서화 ✓ |
| 꼬리 500줄 범위 내 비교 | 옛/새 동일 ✓ |

## 실측 결과 (실제 ~/.claude/projects 데이터 · 1.7GB)

### tick당 읽는 양

| 프로젝트 | OLD | NEW |
|---------|-----|-----|
| storeport (363파일) | 253MB | 384KB |
| agilo-medusa-pos-fork | 27MB | 256KB |
| todoboss | 35MB | 128KB |
| test-portal | 72MB | 128KB |
| **합계** | **386MB** | **896KB** |

### RSS (node --expose-gc 측정 · 20 ticks)

| 항목 | 변경 전 | 변경 후 |
|------|---------|---------|
| RSS 최대 | 507MB | 22MB |
| RSS 최소 | 441MB | 18MB |
| 출렁임 폭 | 66MB | 4MB |
| active_hubs 일치 | — | ✓ (3→3) |

## Kyu 적용 절차 (머지 후 · 오케가 안내 · Kyu가 실행)

```bash
# 1. test-portal-main pull
cd ~/projects/.kyu-env/test-portal-main
git pull

# 2. kyu-bridge 데몬 재시작 (launchctl · 기존 PID 2204 교체)
launchctl unload ~/Library/LaunchAgents/com.curiocity.kyu-bridge.plist
launchctl load  ~/Library/LaunchAgents/com.curiocity.kyu-bridge.plist

# 3. RSS 확인 (10초 후)
sleep 10 && ps aux | grep kyu-bridge | grep -v grep | awk '{print "RSS=" $6/1024 "MB"}'
```

## 사전 존재 테스트 실패 (내 변경 무관)

- `approvals-e2e.test.mjs`, `contract-portal.test.mjs`: worktree `.svelte-kit/tsconfig.json` 미생성 (gitignore 된 generated file) — main 브랜치에서는 통과
- `queue.test.mjs`: main test-portal에서도 동일하게 1건 실패 (pre-existing)
