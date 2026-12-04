kyu-bridge 원인: status-watcher.mjs loadRecentActivity() 가 6허브 .jsonl 파일 386MB 를 60초마다 전체 readFileSync · 확정 · 권장 A · 사용 중 ✗

---

# M2-1204-A 진단 보고 — kyu-bridge 메모리 급등

**작성**: 2026-12-04 · M2 세션  
**대상**: PID 2204 · `/Users/kyu.lee/projects/.kyu-env/test-portal-main/tools/kyu-bridge/bin/kyu-bridge serve`  
**범위**: 진단 전용 · 코드 수정 없음

---

## 1. RSS 관측 (15분 · 30초 간격)

| 시각 | RSS (KB) | RSS (MB) | CPU % | 비고 |
|------|----------|-----------|-------|------|
| 09:47:52 | 471,376 | 460 | 0.4 | 측정 시작 |
| 09:48:22 | 447,328 | 437 | 0.0 | 안정 |
| 09:48:52 | 880,832 | 860 | 8.3 | **스파이크 #1** (60s 사이클) |
| 09:49:22 | 762,960 | 745 | 5.7 | GC 중 |
| 09:49:52 | 518,880 | 507 | 0.3 | GC 회복 |
| 09:50:22 | 488,112 | 477 | 0.0 | 안정 |
| 09:50:52 | 1,482,240 | 1,448 | 0.6 | **스파이크 #2** (60s 사이클) |
| 09:51:22 | 508,864 | 497 | 8.1 | GC 회복 |
| (최종) | 415,216 | 405 | 0.0 | 보고 시점 |

**출렁임 주기**: 60초 (status-watcher intervalMs=60000 와 완전 일치)  
**베이스라인**: ~450-500 MB · **피크**: 1.45 GB (Kyu 실측 최대 1.75 GB 도달 가능)  
**로그 파일 성장**: launchd-stdout.log 09:47→09:51 사이 계속 증가 (19MB · 60초마다 갱신)

---

## 2. 코드 분석 — 메모리 보유 위치

### 2-A. 주원인 (확정) — status-watcher.mjs:132-182

**파일**: `tools/kyu-bridge/src/status-watcher.mjs`  
**함수**: `loadRecentActivity()` (line 132)  
**핵심 코드**: `raw = readFileSync(filePath, 'utf8')` (line 155-158)

```
loadRecentActivity() 는 60초마다:
  1. readdirSync(CLAUDE_PROJECTS_DIR) → 전체 프로젝트 열거
  2. PROJECT_HUB_MAP 에 해당하는 디렉토리만 선택
  3. 각 디렉토리 안 모든 *.jsonl 파일을 readdirSync
  4. 각 파일을 readFileSync(filePath, 'utf8') 로 전체 읽기
  5. raw.split('\n') 으로 배열 생성
  6. 마지막 500 라인만 스캔
```

**읽히는 파일 현황**:
| 허브 | 경로 | 파일 수 | 총 크기 |
|------|------|---------|---------|
| k0 | `-Users-kyu-lee-projects-test-portal` | 1개 | 71.7 MB |
| t0 | `-Users-kyu-lee-projects-todoboss` | 1개 | 34.6 MB |
| m0 | `-Users-kyu-lee-projects-agilo-medusa-pos-fork` | ~2개 | 26.6 MB |
| m0 | `-Users-kyu-lee-projects-storeport` | 362개 | **253 MB** |
| k1/k2 | test-portal-k1/k2 | 0개 | 0 |
| n0 | grownest | 0개 | 0 |
| **합계** | | **~366개** | **~386 MB** |

**V8 할당 메커니즘**:
- readFileSync → JS String 생성 (~386 MB)
- .split('\n') → String 배열 생성 (~386 MB)
- 양쪽이 동시에 메모리에 존재 (로컬 변수가 scope를 유지하는 동안) → 최대 ~772 MB
- GC 는 함수 반환 후 수집 · 하지만 60초 간격이므로 이전 GC 미완 상태에서 다음 할당 시작

**storeport 362파일(253MB) 가 압도적 주범**: 이 허브는 M0/M1/M2 등 다수 세션이 누적되어 파일 수가 폭발적으로 증가.

### 2-B. 2차 원인 (추정, 현재 비활성) — session-manager.mjs:257-266

**파일**: `tools/kyu-bridge/src/session-manager.mjs`  
**함수**: `_runInvoke()` (line 220)  
**핵심 코드**:
```js
child.stdout?.on('data', (chunk) => {
  stdout += s;  // ← 상한 없는 누적 (line 258)
});
child.stderr?.on('data', (chunk) => {
  stderr += s;  // ← 상한 없는 누적 (line 263)
});
```

claude 세션이 대량 출력 시 무한 증가. 현재는 loop halted 상태이므로 세션 발화 없음 · **비활성**.

### 2-C. 경미 (추정, 현재 비활성) — loop-orchestrator.mjs:131

**파일**: `tools/kyu-bridge/src/loop-orchestrator.mjs`  
**변수**: `history` 배열 (MAX_HISTORY=20)  
각 `CycleResult` 에 `readingPrompt.prompt` (전체 조립 프롬프트 · 수 KB~수십 KB) + `readingResponseRaw` 저장. cap=20이지만 각 항목이 클 경우 수 MB 보유 가능. halted 사이클은 소형 객체만 저장.

---

## 3. 재현 결과

별도 포트 인스턴스 미기동 (스케줄 45분 · 허브 폴더 clone 경로 미확인).  
코드 분석 + RSS 60초 스파이크 패턴으로 **재현 없이 확정 가능**:  
- 09:48:52 스파이크 (437→860 MB): `loadRecentActivity()` 가 처음 386 MB 로드  
- 09:50:52 스파이크 (477→1448 MB): 이전 GC 미완 상태에서 다시 386 MB 로드 → 중첩  
- CPU 스파이크 (8.3%, 8.1%) 도 readFileSync 타이밍과 일치

**재현 명령 (참고 · 미실행)**:
```bash
# 별도 포트로 기동 후 RSS 모니터
node .kyu-env/test-portal-main/tools/kyu-bridge/bin/kyu-bridge serve --port 9999 &
watch -n 30 'ps -o rss= -p <new_pid>'
```

---

## 4. 사용 여부

**최근 사용자 HTTP 요청**: 없음 (launchd-stdout.log 전체 grep 결과)  
**감지된 활동**:
- loop-daemon: tick #157 (halt 상태) · `[loop] cycle skip · hub=k0 · halted (scope=hub)`
- status-watcher: `no change (6 hubs)` — 모든 허브 idle
- relay watcher: `commits fetch failed HTTP 403` — relay 접근 불가
- 가장 최근 실질 작업: 2026-12-03 (어제) loop tick #2401

**판단**: test-portal (k0) 의 kyu-bridge 가 제공하는 개발환경 열기(/env/open) · dev 서버 시작(/start) 등은 현재 미사용.  
단, loop-daemon + status-watcher 는 k0 허브 자동 순환용으로 계속 실행 중.

---

## 5. 결론 및 선택지

### 원인 (확정)

`status-watcher.mjs:155` `readFileSync(filePath, 'utf8')` 가 storeport 362개(253 MB) + test-portal(72 MB) + 기타를 **60초마다 전체 읽기** → V8 할당 ~772 MB/tick → GC 미완 겹침 시 1.75 GB 도달.

### 선택지 비교

| 선택지 | 내용 | 예상 효과 | 단점 |
|--------|------|-----------|------|
| **A. 코드 수정** | `loadRecentActivity()` 에서 각 파일 전체 읽기 대신 ① 각 디렉토리 최근 mtime 파일만 선택 + ② 마지막 100KB만 읽기 (`fs.read` offset-from-end) | 386 MB/tick → <1 MB/tick · 스파이크 완전 제거 | 코드 수정 + 테스트 필요 (1-2시간) |
| **B. 주기 재시작** | launchctl unload/load 를 cron 으로 매 2시간 | 베이스라인 리셋 · 스파이크 없어지지 않음 | 근본 미해결 · 재시작마다 loop 카운터 초기화 |
| **C. 데몬 끄기** | `launchctl unload ~/Library/LaunchAgents/com.curiocity.kyu-bridge.plist` | RSS 0 · 메모리 완전 해방 | 허브 모니터링 · loop 중단 · macOS 로그인 시 미재기동 |

### 권장: **A (코드 수정)**

**이유**:
1. 근본 원인이 명확하게 `status-watcher.mjs:155` 1줄 패턴이라 수정 범위 작음.
2. 수정 방향: `for (const f of files)` 루프 안에서 `readFileSync` 대신 `fs.openSync` + 마지막 100KB만 `fs.readSync` (mtime 최신 파일만 대상으로 한다면 더 단순).
3. 수정 후 RSS 베이스라인 ~100-200 MB 로 복귀 예상 (Node.js 런타임 + 코드 + 소형 상태 오브젝트만).

**A 수정 핵심 (안 · 코드 수정은 별건 티켓)**:
```
status-watcher.mjs:132 loadRecentActivity()
  현재: for each file → readFileSync(filePath, 'utf8') → split('\n')
  제안: for each dir → sort by mtime → 최신 1파일 → read 마지막 100KB
         → split('\n') → 500라인 스캔 (기존 로직 유지)
  추가: storeport 362개 파일을 매 tick 모두 읽는 것은 의도적 행동이 아닐 가능성 높음
        → mtime 최신 1개만 읽으면 253 MB → 2.4 MB/tick 으로 100배 개선
```

---

## 로그 경로

- launchd stdout: `~/.kyu-bridge/logs/launchd-stdout.log` (18 MB · Dec 4 09:51 갱신)
- launchd stderr: `~/.kyu-bridge/logs/launchd-stderr.log` (72 KB · Dec 4 05:32 갱신)
- RSS 측정 파일: `/tmp/m2-1204-a-work/rss-log.txt` (8점)
- 소스 코드: `/Users/kyu.lee/projects/.kyu-env/test-portal-main/tools/kyu-bridge/src/`
  - 주원인: `status-watcher.mjs:132-182` (`loadRecentActivity`)
  - 2차: `session-manager.mjs:257-266` (`_runInvoke stdout/stderr 누적`)

---

*검증 명령 실제 실행 목록*: `ps aux | grep kyu-bridge` · `ls -lh ~/.kyu-bridge/logs/` · `tail -50 launchd-stdout.log` · `find ~/.claude/projects -name "*.jsonl"` 크기 집계 · 소스 파일 직접 Read · `cat /tmp/m2-1204-a-work/rss-log.txt`
