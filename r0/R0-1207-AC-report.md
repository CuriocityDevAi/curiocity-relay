R0-1207-AC · PR #218 · APPROVE · 실측 정리 0 ✓ · 보호 ✓ · 타임아웃 blocked ✓ · started 잔존 = 별개 버그 · CI ✓

## 테스트 (REQ 1)

- `hub-runner-sim-procs-cleanup.test.mjs` 5/5 pass
  - 허브 소유 프로세스(sleep × 2, port 8301) SIGTERM → KILL 정리 · 파일 삭제 ✓
  - Kyu 슬롯 8094/8095 보호 · skipped=1 · killed=0 · pid 생존 ✓
  - hub 불일치 파일 skip ✓
  - 다른 허브 prefix 파일 무시 ✓
  - 없는 pid alive=false 경로 ✓
- `hub-runner-symlink-main.test.mjs` (#213) 2/2 pass · 시작 로그 `v8.11.4` ✓
- `bash -n sim-try.sh` OK · `bash -n sim-boot-storeport.sh` OK

## 실측 (REQ 2)

테스트 케이스 1 이 임시 tmpdir + 8300번대(port 8301/8311) + 실제 `sleep 60` 프로세스 2건을 띄우고
`cleanupSimProcsAsync` 호출 → 프로세스 종료(TERM→KILL) + 기록 파일 삭제를 실측으로 검증.
300 ms 대기 후 `alive(pid)=false` · `existsSync(file)=false` 확인 완료.

## 보호 (REQ 3)

- `SIM_PROCS_PROTECTED_PORTS = new Set(['8094', '8095'])` 하드가드.
- 테스트 케이스 2: port 8094/8095 로 작성한 기록 → cleanup 호출 → `skipped=1 (protected-port)` · `killed=0` · pid 여전히 생존 ✓
- Guard (1): 파일 `hub` 필드 ≠ 호출 `hub` → skip (파일명 위조 방지) ✓
- Guard (2): `HUB_RUNNER_HUB` 미설정(Kyu 직접 실행) 시 `SIM_PROCS_FILE=""` → 파일 미생성 ✓
- 다른 허브 prefix(`${otherHub}-…`) 는 `prefix = ${hub}-` 체크로 목록에서 제외 ✓

## 타임아웃 blocked (REQ 4)

cmux-split 경로: `result.timedOut=true` → `enqueueClaim({state:'blocked', note:'timeout 60m…', blockedBy:'oke'})`.
cmux-tab · bg 경로도 동일 분기. 이 PR 에서는 **변경 없음(현행 유지)** — PR 본문 "추가 수정 없음" 확인.

**started 잔존 판단**: M0-1207-R · M2-1207-K · M3-1207-K 사례(리포트 작성 뒤 claim 이 started 로 남음)는
이 PR 의 sim-procs 정리와 무관한 **별개 버그**. claim 직렬 큐(`drainClaimQueue`)나 push 실패 재시도 경로의
문제로 추정되며 이 PR 에서 수정되지 않았다.

## CI (REQ 5)

- `sim-charter-check / charter` SUCCESS (2026-12-07T11:07:01Z)
- `sim-charter-check / dup-gate` SUCCESS (2026-12-07T11:06:53Z)

## 코드 검토 요약

| 항목 | 평가 |
|------|------|
| `cleanupSimProcsAsync` 가드 순서 | hub 일치 → protected-port → 정리 (올바름) |
| SIGTERM → 2s grace → SIGKILL | 구현 정상 |
| 자식 프로세스 트리 재귀 kill (pgrep -P) | 구현 정상 |
| pre-dispatch 선제 정리 | pick 직후 1회 추가, 중복 기동 방지 ✓ |
| post-completion 정리 | done/blocked/timeout 공통 경로 (spawnClaudeForItem 반환 직후) ✓ |
| 에러 비전파 | try-catch 로 감싸 runner 중단 없음 ✓ |
| `chmod 600` on sim-procs file | 보안 적절 |

**결론: APPROVE** — 구현 타당, 테스트 충분, 안전 가드 실증 완료, CI 초록.
