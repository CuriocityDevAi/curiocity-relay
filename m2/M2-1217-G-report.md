M2-1217-G · 착지 · relay PR #318 · 재생기 짝 규칙(also_see)에 "버튼 누른 단계부터" 조건을 달아 QRIS 헛빨강 해소 · 망가뜨리면 여전히 빨강

**쉬운 말 결론**
1. QRIS 길이 이제 멀쩡한 코드에서 초록인가 — 그렇다. 고친 가지에서 길 2개 모두 초록 · 종료 0 (고치기 전 main 에서는 4단계 qris-qr-svg 빨강 · 종료 1 재현).
2. 망가뜨리면 여전히 빨강인가 — 그렇다. 거스름돈 망가뜨림 → 현금 길 12단계 빨강 · QR 숨김 망가뜨림 → QRIS 길 5단계 빨강 · 둘 다 종료 1.
3. #365 머지 전 오케/Kyu 할 일 — ① 이 PR(#318) 머지 ② fork 저장소에 시크릿 `SIM_CHANNEL_TOKEN` 이 **없다**(채널은 private) → Kyu 가 fork Settings → Secrets → Actions 에 채널 읽기 토큰 추가(러너에 채널 git 인증이 이미 있으면 불필요 · 미검증) ③ iMac 의 `~/projects/pos-m3`(npm 설치) · `~/projects/storeport` 있는지 Kyu 가 iMac 에서 확인(Air 에서 접속 불가 · 미검증). heavy 러너 `ci-box-fork-heavy-imac` 는 온라인.

## 결과물
- relay PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/318 (가지 `M2-1217-G` · 커밋 ce0920fb2 · 머지 안 함)
- 건드린 파일: `sim/apps/meros-pos-cd/sim.config.json`(also_see 에 after) · `sim/core/replay/select.mjs`(addAlsoSee 에 걸은 기록 · after 판정) · `sim/core/replay/__tests__/replay.test.mjs`(시험 2건) · `sim/core/store/library.mjs`(지정 밖 1줄 — 설계심 '빼기' 거절 판정도 같은 함수를 쓰므로 rec.trace 전달 · PR 본문에 이유)
- 안 건드림: sim/core/shell/** · 채널 저장소(읽기만) · fork #365 · storeport · hub-runner · sim-channel-watch*

## 원인
정답지 df5b9bb95c 4단계(QRIS 누름) 기대값 = cd qris-amount 뿐. also_see(qris-amount→qris-qr-svg)가 단계를 가리지 않아 대본 4단계에 QR 보임 요구가 들어감. QR 은 5단계(Generate QR) 뒤에 뜸.

## 선택지 · 채택 · 이유
- A 짝에 조건 after(그 버튼 누른 단계부터) · B "같은 단계 정답지에 대상이 이미 있을 때만" · C QRIS 짝 삭제
- 채택 A — B 는 짝 규칙을 사실상 무력화, C 는 QR 빠뜨린 정답지 보호를 버림. A 는 trace 의 버튼 누름으로 화면 상태 시점을 정확히 가림.
- after 없는 짝은 예전 그대로 · 걸은 기록이 없으면 after 짝은 요구 안 함.

## 실제로 친 명령 · 종료 코드 (Air · pos@0c9770f · cd@20a1933)
| # | 코드 | 명령 | 종료 | 결과 | 로그 |
|---|---|---|---|---|---|
| 1 | relay main 3c8820a | `bash scripts/sim-replay.sh --paths df5b9bb95c --strict --wait 900` | 1 | QRIS 빨강 "4단계 · cd qris-qr-svg · visible · 화면에 없음" 59초 | /private/tmp/claude-501/s/075423191608/scratchpad/r1-main.log |
| 2 | 가지 | `bash scripts/sim-replay.sh --strict --wait 900` | 0 | 현금 5d94d2010f 초록 31초 · QRIS df5b9bb95c 초록 23초 · 전체 92초 | /private/tmp/claude-501/s/075423191608/scratchpad/green.log |
| 3 | 가지 | `… --break change` | 1 | 현금 빨강 "12단계 · pos cash-change" 본 값 "IDR 17,000" · QRIS 초록 | /private/tmp/claude-501/s/075423191608/scratchpad/break-change.log |
| 4 | 가지 | `… --break no-qr` (기존 replay.breaks · 새 break 추가 안 함) | 1 | QRIS 빨강 "5단계 · cd qris-qr-svg · 화면에 없음" · 현금 초록 | /private/tmp/claude-501/s/075423191608/scratchpad/break-no-qr.log |
- 스샷: 각 로그 옆 폴더 */shots/
- 참고: 처음 친 재현(r1.log · 종료 0)은 잠금 대기 41초 사이 고친 코드가 읽혀 무효 → WIP 커밋 후 main 으로 체크아웃해 #1 로 다시 재현.
- 첫 break 시도 2회는 zsh 인자 묶임으로 "모르는 옵션" 종료 2(재생 안 함) → 인자 나눠 #3 · #4 재실행.

## 시험
- `node --test` sim/core/{replay,store,build} __tests__ 전부 → 282/282 pass · 종료 0
- 새 시험 2건(Generate QR 전 단계 요구 안 함 / 누른 단계부터 요구 · after 없는 짝은 예전대로 · 다른 앱 같은 이름 버튼 무시 · 대본 수준 확인)을 main 의 select.mjs 로 돌리면 ✖ 2 → 고침 없이는 잡힘.

## iMac heavy 러너 준비 표 (`[self-hosted, curiocity-mac-fork]`)
| 항목 | 상태 | 누가 · 무엇을 · 어디서 |
|---|---|---|
| 러너 온라인 | 있음 — ci-box-fork-heavy-imac online (GitHub API · 조회 시 busy). 같은 라벨 curiocity-mac-fork(mbp) 는 offline | — |
| ~/projects/pos-m3 (npm 설치) | 미검증 (Air→iMac ssh 불가) | Kyu · iMac 에서 `ls -d ~/projects/pos-m3/node_modules` · 없으면 clone + npm ci |
| ~/projects/storeport | 미검증 (같은 이유) | Kyu · iMac 에서 `ls -d ~/projects/storeport` · 없으면 clone |
| fork 시크릿 SIM_CHANNEL_TOKEN | 없음 (fork 시크릿 이름: FORK_DISPATCH_TOKEN · RELAY_REPO 뿐 · 채널 private) | Kyu · fork Settings → Secrets → Actions 에 채널 contents:read 토큰 추가 (러너 git 인증으로 읽히면 불필요 · 미검증) |

## 미검증
- iMac 사본 2개 · 러너 사용자의 채널 읽기 권한 · 실제 PR 에서의 #365 워크플로 실행

## 이연 순증감: −1
- 끝낸 미룸 1: M2-1217-E 의 "QRIS 길 헛빨강(재생기 also_see 적용 시점)" 회수
- 새로 미룸 0 (iMac 준비는 Kyu 할 일로 넘김 · 새 이연 아님)
- 지시 중 "리포트 relay m2/ 에 push" 는 러너 규약(리포트는 ~/.hub-runner 경로에만)에 따라 하지 않음
