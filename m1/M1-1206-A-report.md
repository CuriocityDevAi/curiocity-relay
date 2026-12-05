kyu-bridge 끔 ✓ · 재기동 안 됨 ✓ · hub-runner 정상 ✓ · 해제 메모리 0MB(작업 시작 전 이미 미실행) · 의존처 7곳

## 작업 전 상태

```
launchctl list | grep -E "kyu-bridge|hub-runner"
→ 79536  0  com.curiocity.hub-runner
  (kyu-bridge 없음 — 이미 launchd 미등록)

ps aux | grep -i kyu-bridge | grep -v grep
→ (출력 없음 — 프로세스 미존재)

launchctl print-disabled gui/<uid> | grep kyu-bridge
→ "com.curiocity.kyu-bridge" => disabled
```

kyu-bridge는 작업 시작 전부터 disabled + 미실행 상태였음.

## 실행한 명령

```bash
# bootout (이미 미등록이므로 예상된 실패)
launchctl bootout gui/$(id -u)/com.curiocity.kyu-bridge
→ Boot-out failed: 3: No such process

# disable (재부팅 시 자동 기동 차단 — exit 0)
launchctl disable gui/$(id -u)/com.curiocity.kyu-bridge
→ exit 0
```

## 끈 뒤 확인 (즉시 + 10초 후)

```
ps aux | grep kyu-bridge  → (없음)
launchctl list | grep kyu-bridge  → (없음)
launchctl list | grep hub-runner  → 79536  0  com.curiocity.hub-runner  ✓
launchctl print-disabled | grep kyu-bridge  → "com.curiocity.kyu-bridge" => disabled  ✓
```

KeepAlive=true 이지만 disabled 상태이므로 재부팅·로그인 후에도 자동 기동 없음.

## kyu-bridge 의존처 (7곳 — 수정 없음)

모두 `test-portal-main` 내부. 네트워크 호출(127.0.0.1:9876) 포함:

| 파일 | 종류 |
|------|------|
| `src/lib/SettingsSheet.svelte` | HTTP 127.0.0.1:9876 호출 |
| `src/lib/LauncherButton.svelte` | kyu-bridge-client import |
| `src/lib/kyu-bridge-client.test.ts` | 단위 테스트 |
| `src/routes/+page.svelte` | kyu-bridge-client import |
| `src/routes/prs/+page.svelte` | kyu-bridge-client import |
| `src/routes/pr/[owner]/[repo]/[id]/+page.svelte` | HTTP 127.0.0.1:9876/env/open |
| `tools/kyu-devenv/src/registry.mjs` | 소스 dynamic import (네트워크 아님) |

relay scripts · `.hub-runner/` 설정에는 의존처 없음.

## 다시 켜는 명령 (2줄)

```bash
launchctl enable gui/$(id -u)/com.curiocity.kyu-bridge
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.curiocity.kyu-bridge.plist
```
