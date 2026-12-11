M2-1211-G · PR #238 차단 5/5 · 권고 반영 6 · 테스트 82/82 · 실기동 OK

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/238 (같은 PR 갱신 · 새 PR 없음 · 머지 안 함)
커밋: f4866a2d9 (e222fdd4f 위) · 작업 worktree ~/projects/curiocity-relay-wts/M2-1211-G (브랜치 M2-1211-G) → `git push origin M2-1211-G:M2-1211-F` (fast-forward)

## 차단 고침
| 차단 | 고침 | 테스트 |
|---|---|---|
| B1 | sim-always-on{,-slot,-memlog}.sh 100755 커밋 + 컨트롤러 `/bin/bash "$SLOT_CMD"` | `B1: 슬롯 스크립트가 실행 비트로…` · 통합 가짜 슬롯 0644 · Air 새 clone 실기동 |
| B2 | recover = live.remote(relay·storeport·fork 고정 · mirror pin ref + `sim-boot --ref <sha>`) · 헬스 연속 3회 실패 판정 · 마지막 성공 복구 3회 실패 시 중단+상태 표시 · 첫 설치 같은 sha 재시도 금지 | decide 7건 + 통합 2건 |
| B3 | 슬롯 `set -m` 자체 프로세스 그룹 · 리더 TERM(≤120s) → 그룹 TERM → KILL · 빌드 백그라운드+wait · pid 파일에 boottime | `B3: 빌드 중 시간 초과 → 그룹째 정리 · 고아 0` |
| B4 | deploy 에서 tailscale status/serve 실패 = 배포 실패(이전 슬롯 유지) · 인증서 꺼짐은 serve 미설정일 때만 통과 · state.serve 기록 | B4 2건(가짜 tailscale) |
| B5 | 커밋 전 recoverInterrupted(HEAD rescue ref → abort → 파일 복원 → rescue 커밋 cherry-pick · 원격 커밋 제외) · `.git/sim-channel.lock` 프로세스 간 잠금 | channel-interrupted.test.mjs 5건 (재현 2건: 구 코드 ✖ → 신 코드 ✔ 확인) |

## 권고
- 반영 6: R1(상시 풀 `ao-p<port>.pid` 상한 2 분리) · R2(ExitTimeOut 300) · R3(HEALTH_TIMEOUT 900 · 근거 MBP 캐시 미스 pos 24s+cd 13s · Air/최초 install 여유 + READY 240s) · R5(run_timeout 파이프 지연 — B4 테스트에 필요해 함께) · R6(러너 last_tick 10분) · R7(--status 채널 미전송 경고 · 로그만)
- 이연 2: R4(self_update bash -n) · R8(--stop 되살림 · tick.lock pid 재사용) — PR 본문 기록
- 이연 순증감: 리뷰 권고 8 중 6 해소 · 2 이연 유지 → 이연 +2 (신규 이연 0)

## 실행 로그
```
node --test scripts/__tests__/sim-always-on.test.mjs sim/core/store/__tests__/*.test.mjs
ℹ tests 82 · pass 82 · fail 0 · duration_ms 82572
bash -n sim-always-on.sh · sim-always-on-slot.sh · sim-boot-storeport.sh → OK
plutil -lint scripts/launchd/*.plist → 4종 OK
```
Air 실기동 (새 clone `git clone --branch M2-1211-G` · sp 8096 / sim 8098 · SIM_AO_TAILSCALE=off · SIM_CHANNEL=off · 임시 HOME/STATE):
```
recover → 슬롯 A · 444694d-062e467-84e3a7e (no-live)
고정 pos@84e3a7e (~/projects/pos-m3) · 고정 cd@062e467 (~/projects/storeport)
빌드 OK (캐시 히트) · storeport READY 8096 062e467 · 슬롯 A 헬스 OK (25 s)
/ 200 · /pos/ 200 · /cd/ 200 · sp/health 200 · leader pgid=leader · lock ao-p8096.pid
--stop → 그룹 잔존 0 · LISTEN(8096/8098) 0 · lock 0 · storeport worktree 제거 · 시험 DB(_8096_) 0 · 관련 프로세스 0
```
임시 clone(~/curiocity-live/sim-ao-test-M2-1211-G) 삭제.

## 미검증
- launchd load / bootout(ExitTimeOut 실효) · 실 tailscale serve · 실 캐시 미스 빌드 시간(R3 900s 는 추정 근거) · 실 슬롯 빌드 도중 정지(B3 는 가짜 슬롯으로만 확인)
- 허브·러너·텔레그램·CI·hub-runner.mjs 링크·iMac 건드리지 않음
