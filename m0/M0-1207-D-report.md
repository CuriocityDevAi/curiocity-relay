M0-1207-D · PR #202 · 시작 시 재전송 ✓ · 테스트 4/4

## 작업 내용

**REQ-1: flushPending() + serve.mjs 연결**
- `sim/core/store/channel.mjs`: `flushPending()` export 추가
  - `git rev-list --count origin/main..HEAD`로 미push 커밋 수 계산
  - `origin/main` 미존재 시(초회 push 전) `git rev-list --count HEAD` fallback
  - push 성공: `{flushed:N, pending:0, pushed:true}`
  - push 실패: `{flushed:0, pending:N, pushed:false, error}`
- `sim/core/build/serve.mjs`: listen 콜백에서 `channelFlushPending()` 호출
  - 로그: `[serve] channel: 대기 기록 N건 저장 ✓ / M건 계속 대기`

**REQ-2: 테스트**
- `sim/core/store/__tests__/channel-flush.test.mjs` 신설
  - 대기열 없음 → flushed:0·pending:0
  - push 실패 → 로컬 커밋 1건 대기
  - 재시작 후 재전송 → flushed>=1·pushed:true·원격 반영
  - 재전송 실패 → pending>=1·error·로컬 파일 유지

## 테스트 결과

```
channel-flush.test.mjs  pass 4 / fail 0
channel-path.test.mjs   pass 11 / fail 0
channel.test.mjs        pass 5 / fail 0
```

## 커밋

```
c6e3b2956 feat(sim): M0-1207-D — 시작 시 대기 기록 재전송 (flushPending)
```

## 비고

- origin/feat/sim-path-record-git: rebase on origin/main(7b77a53) 후 force push
- PR #202 본문 M0-1207-D 내용 추가
