# M0-1207-C · PR #202 · channel 저장 ✓ · 재시작 복원 ✓ · 실패 대기열 ✓ · 이전 스크립트 dry-run 0건

## 결과 요약

| 항목 | 결과 |
|------|------|
| PR | https://github.com/CuriocityDevAi/curiocity-relay/pull/202 (`feat/sim-path-record-git`) |
| 채널 저장 | ✓ `savePath` pushed:true (gh api 확인: 4파일) |
| 재시작 복원 | ✓ `loadApprovedSpecs` 채널 pull → outDir 복원 (paths/_test 제외) |
| 실패 대기열 | ✓ push 실패 시 pushed:false + 로컬 커밋 보존, 다음 save 시 재시도 (saveBubble 패턴 동일) |
| 이전 스크립트 dry-run | 0건 (worktree에 approved spec 없음 — Kyu 맥북에서 실행 시 기존 파일 발견) |
| 테스트 | channel-path.test.mjs 11/11 ✓ · channel.test.mjs 5/5 ✓ |

## 변경 파일 (commit 3335eb6)

| 파일 | 내용 |
|------|------|
| `sim/core/store/channel.mjs` | `savePath()` + `loadApprovedSpecs()` 추가 |
| `sim/core/build/serve.mjs` | `/sim/approvals` → `channelSavePath` 호출 · 시작 시 `channelLoadApprovedSpecs` · `channel_saved` 응답 필드 |
| `sim/core/shell/app.js` | 토스트 "저장소 저장 ✓ / 저장소 대기 중" 구분 |
| `scripts/sim-migrate-approved.mjs` | 로컬 approved spec → channel paths/ 1회성 이전 (dry-run 기본) |
| `sim/core/store/__tests__/channel-path.test.mjs` | savePath·loadApprovedSpecs 11개 테스트 |

## channel 저장소 변경

- `paths/README.md` 추가 (commit efed4b7 · main push)

## 자기 검증 증거

```
# savePath 직접 호출 → channel paths/_test/self-verify-.../
savePath result: {"path_id":"self-verify-1796584545090","pushed":true}

# gh api 확인
gh api repos/CuriocityDevAi/curiocity-sim-channel/contents/paths/_test/self-verify-... --jq '[.[].name]'
["approvals.jsonl","path.json","spec.mjs","trace.jsonl"]

# _test 정리 완료 (commit 0274b40 · channel main)
```

## 아침 이전 절차 (Kyu/오케가 처음 하는 기준)

```bash
# 1. PR #202 머지 후 relay 최신 pull
cd ~/projects/curiocity-relay && git pull

# 2. dry-run으로 이전 대상 확인 (Kyu 맥북에서)
node scripts/sim-migrate-approved.mjs --verbose

# 3. 실제 이전
node scripts/sim-migrate-approved.mjs --apply

# 4. 확인
ls ~/projects/curiocity-sim-channel/paths/
```

> 허브(M0)는 dry-run만 실행 가능.  
> apply는 Kyu/오케가 로컬(`~/curiocity-live/sim-inbox/`에 실데이터 있는 머신)에서 직접 실행.
