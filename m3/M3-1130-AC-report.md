v8.8 프롬프트 파일 전달 <됨> · 이어쓰기 복구 <됨> · selftest 7/7

## 작업 요약

### REQ1 — 일반 경로 프롬프트 파일 전달

- `writePromptFile(hub, id, text)`: `~/.hub-runner/prompts/<hub>/<ID>.txt` 에 저장
- `dispatchInPane` 비-resume 경로: `shellEscape(promptMsg)` → `"$(cat <path>)"`
- `guardShellCmd`: shellCmd 에 `\n` 있으면 송신 거부 + 로그 (`shell-line-guard` reason)

### REQ2 — 이어쓰기 프롬프트 복구

- `CONTINUATION_PROMPT_RE = /\b(quote|dquote|cmdsubst)>[ \t]*$/`
- `detectPaneState`: 마지막 비어있지 않은 라인이 위 패턴 → `state: 'continuation'`
- `ensurePaneShell`: `continuation` → Ctrl+C × 3 → 안 풀리면 `respawnPaneShell` → 실패 시 `continuation-stuck` reason 반환
- `dispatchInPane`: `ensurePaneShell` 실패 시 `continuation-stuck` reason 패스스루

### REQ3 — selftest

| selftest | 결과 |
|---|---|
| selftest-prompt-file | OK |
| selftest-continuation-stuck | OK |
| selftest-bug1~5 (기존) | OK |
| selftest-merge-fail3 | OK |
| selftest-report-path-off | OK |
| selftest-main-guard-d/e | OK |
| selftest-pane-busy-stable | OK |

### REQ4 — 버전/설치

- `hub-runner-v8.8.mjs` 신규 (v8.7 기반)
- `RUNNER_VERSION = 'v8.8.0'`
- `SELF_UPDATE_FALLBACK_RUNNER = 'hub-runner-v8.7.mjs'`
- `hub-runner-install.sh`: TARGET v8.8 / FALLBACK v8.7

## 커밋

`feat(runner): v8.8 prompt-file dispatch + continuation recovery (M3-1130-AC)`
push origin HEAD:main → 완료
