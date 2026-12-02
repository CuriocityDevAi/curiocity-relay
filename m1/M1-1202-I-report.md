PR #135 · fail-closed ✓ · 재시도 ✓ · 유실 0 ✓ · S7 같은 뿌리 예 · 테스트 5/5

## REQ1 — push 경로 대사

| 단계 | 파일:줄 |
|------|---------|
| 호출 진입 | `app.js:sendToOke()` → POST `/sim/inbox` |
| 서버 수신 | `serve.mjs:347` |
| 채널 호출 | `serve.mjs:381` `channelSaveBubble()` |
| push 판정 | `channel.mjs:tryPush()` — `git push` exit code |
| 실패 시 현재 UI(수정 전) | `app.js:480` `r.ok !== false` 만 체크 → `pushed=false` 무시 → `app.js:493` 모든 버블 `sent:true` → "오케에게 보냄" |

## REQ2 — fail-closed 구현

- `channel.mjs`: `tryPush()` → `{ok, error}` 반환, `saveBubble` 에러 전파
- `serve.mjs`: `pushError` 응답 포함
- `app.js:sendToOke()`: `r.pushed===false` 분기 추가
  - 미송신 버블에 `send_failed:true` 세팅, `state.draft` 보존(유실 0), `sent` 미설정
  - 재시도 성공 시 `send_failed:false`, `sent:true` 설정
- `app.js:renderBubbleSidePanel()`: `send_failed` 버블 → "못 보냄 — 채널 push 실패"(빨강) + [다시 보내기] 버튼(`data-testid-bubble-retry`)

## REQ3 — S7 "수정 원문 빈칸" 진단

**같은 뿌리.** push 실패에도 `sent:true` 세팅 → `unsent = bubbles.filter(!b.sent).length = 0` → `sendOn = false`(보내기 비활성, `app.js:710`) + `state.draft = ''` 삭제(`app.js:495`) → 사용자가 다시 입력하려 해도 draft 영역 빈칸.

## REQ4 — 테스트 결과

```
# tests 5 / pass 5 / fail 0
ok 1 - push 성공 › pushed:true + bubble_id 반환
ok 2 - push 성공 › 버블 파일이 채널 저장소에 존재 (유실 0)
ok 3 - push 실패 (fail-closed) › pushed:false + error 반환
ok 4 - push 실패 (fail-closed) › push 실패해도 버블 파일 로컬에 존재 (유실 0)
ok 5 - 재시도: push 실패 후 복구 › 복구 후 pushed:true, 이전 커밋도 함께 push
```

## REQ5 — 코어 앱 이름 · 충돌

- 헌장 A4(앱 이름 추가 금지) 준수: `channel.mjs`, `serve.mjs` 에 앱 이름 추가 없음
- #131(`feat/sim-v2-modes-colors`) 충돌: 없음 (testMode 추가·dataSource 제거 줄과 미겹침)
- M3-1202-G 충돌: 없음 (맵 칩 표시 줄 미수정)

## REQ6 — 포트

8093: storeport 프로세스(남의) — 대기  
8095: 다른 작업자 sim(남의) — 대기  
내가 띄운 sim 없음.

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/135  
브랜치: `feat/m1-1202-i-fail-closed-bubble` → `main`
