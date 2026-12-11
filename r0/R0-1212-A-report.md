R0-1212-A · PR #238 · REQUEST_CHANGES · 차단 1

대상 head f4866a2d9 · PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/238#issuecomment-7635747231
(자기 PR 이라 COMMENT 로 게시 — GitHub 머지 차단은 안 걸리므로 사람이 머지를 멈춰야 함) · 코드 수정·커밋·머지 없음 · 가짜 슬롯/tailscale 만 사용(launchd load·tailscale serve·실기동 없음)

## 한 줄 요약
지난 차단 B1~B5 는 전부 고쳐짐. 다만 B2 고침(복구 3회 상한)에서 새 차단 N1 — 일시적 네트워크 불통에 서버가 영구히 안 돌아옴. 오늘 Air 설치 전에 N1 만 고치면 됨.

## B1~B5 재확인 (실측)
- B1 ✅ 새 clone(브랜치 M2-1211-F) 4개 스크립트 모두 -rwxr-xr-x · 컨트롤러가 /bin/bash 로 호출
- B2 ✅ K1 정상 → K2 배포 실패(A 유지) → A 종료 → 연속 3회 실패 후 recover 가 K1 의 sha 3종으로 기동(fake slot 호출 로그: spsha=2222222). 첫 설치 빌드 실패는 같은 sha 재시도 없음(failed-before). recover 자체가 계속 실패하면 3회 후 중단(recover-gave-up) — 이것이 N1 의 원인
- B3 ✅ 가짜 빌드(node + 손자 sleep) 진행 중 헬스 타임아웃 → 슬롯 그룹째 회수 · 잔존 프로세스 0 · 정지 1초
- B4 ✅ status 실패 / 인증서 꺼짐(이전 serve 있음) / serve 명령 실패 3종 모두 배포 실패 처리 · A 200 유지 · B 내려감 · 정상이면 전환 후 옛 슬롯 종료
- B5 ✅ 임시 리포에서 (a) 충돌로 멈춘 rebase (b) edit 로 멈춘 rebase: 모두 rebase 정리 · 브랜치 main · 기존 미전송 커밋(X / M1·M2) + 말풍선 보존 · 파일 디스크 존재 · (b)는 origin 까지 push. (a)는 X 충돌로 pushed:false 로 로컬 보존

## 권고 반영 확인
R1 상시 풀 분리(ao-p<port>.pid · 상한 2 · 허브 3 별도) · R2 ExitTimeOut 300 · R3 HEALTH_TIMEOUT 900 · R6 last_tick 10분 초과 시 허브 바쁨 무시(러너 state.json 필드·형식 일치) · R7 --status 채널 미전송 경고 — 모두 코드에서 확인

## 차단
**N1. `scripts/sim-always-on-decide.mjs` (RECOVER_MAX=3 · `recover-gave-up`) + `scripts/sim-always-on.sh` `slot_checkout`(fetch 실패 시 return 1)**
- 시나리오: 상시 서버가 죽은 상태(재부팅·전원 복구)에서 origin 접속이 불가 → daemon 이 헬스 3연속 실패 뒤 recover 를 3번 시도, 전부 fetch 실패 → 부팅 약 5분 안에 영구 중단. 이후 네트워크가 돌아와도 `변경 없음 (recover-gave-up)` 이 계속되고, main 에 새 push 가 있거나 사람이 --deploy-now 를 하기 전엔 안 돌아옴
- 실측: 정상 기동 → 슬롯 종료 + origin 제거 → tick 5회(live-unhealthy 1/3, 2/3, recover 실패 ×3) → origin 복구 → tick 2회 모두 recover-gave-up, 상태 `복구실패 3/3 중단`
- 고침 제안: ① recover-gave-up 에 시간 기반 재시도(마지막 실패 후 30분 경과 시 count 리셋) ② slot_checkout 은 sha 가 로컬에 있으면 fetch 생략/실패 무시

## 권고(차단 아님)
1. `commit()` 이 성공 시 `failed` 를 지움 → recover 로 K1 복구 직후 이미 실패한 K2 를 즉시 다시 배포 시도(실측). recover 성공이면 failed 유지 권장
2. 배포 중 tailscale status 일시 오류도 failed 로 기록 → 그 sha 는 다음 push 전까지 재시도 안 함(안전하나 일시 오류 구분 없음)
3. 지난 권고 4(self_update_exec bash -n 없이 exec) · 8(--stop 을 daemon 이 되살림 · tick.lock pid 재사용)은 그대로

## 테스트
- `node --test scripts/__tests__/sim-always-on.test.mjs sim/core/store/__tests__/*.test.mjs` → tests 82 · suites 28 · pass 82 · fail 0 · 83.4s
- `bash -n` sim-always-on{,-slot,-memlog}.sh · sim-boot-storeport.sh → OK
- `plutil -lint scripts/launchd/*.plist` 4종 → OK
- 미실행(금지): 실제 launchd load · tailscale serve · 실 슬롯/빌드 기동 · iMac SSH

## 실행 로그 (끝부분)
```
ℹ tests 82
ℹ suites 28
ℹ pass 82
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 83376.378292
```
N1 재현 로그:
```
== 정상 기동            ✓ live = 슬롯 A
== 오프라인 상태
tick 1: 변경 없음 (live-unhealthy:1/3)
tick 2: 변경 없음 (live-unhealthy:2/3)
tick 3~5: ✗ recover 실패 — live 유지: A
== 네트워크 복구
tick 1~2: 변경 없음 (recover-gave-up:…)
status: 복구실패 … 3/3 중단 · 헬스실패 7/3
```
