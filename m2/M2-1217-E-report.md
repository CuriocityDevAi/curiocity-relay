M2-1217-E · 착지 · fork PR #365 · PR 마다 승인한 길 자동 재생 워크플로 완성(로컬 증명 · CI 실행은 머지 뒤라 미검증) — 단 QRIS 길이 재생기 규칙 탓에 헛빨강이라 재생기 수정 뒤 머지 권장

쉬운 말 결론:
1. POS PR 이 CI 초록을 받으면 iMac 이 승인한 길 2개를 다시 걷고 PR 에 "길별 초록/빨강 · 걸린 시간 · 스샷/로그" 표 코멘트 1개(다시 돌면 고쳐 씀)와 체크 `sim-replay · 승인한 길` 을 단다.
2. 일부러 망가뜨리면(`--break change` · 거스름돈 18,000→17,000) 현금 길이 빨강, 정상 코드의 현금 길은 초록 — 확인함. 그런데 QRIS 길은 승인 당시 코드로도 빨강(재생기의 `also_see` 규칙이 "Generate QR" 누르기 전 단계에도 QR 을 요구) → 지금 머지하면 모든 PR 에 헛빨강(필수 체크가 아니라 막지는 않음).
3. 오케/Kyu 할 일: ① 재생기(relay sim.config.json `replay.also_see`) 헛빨강 고치는 일감 → 그 뒤 #365 머지 ② iMac heavy 러너에 `~/projects/pos-m3`(npm 설치) · `~/projects/storeport` 사본이 있는지, 비공개 채널을 읽을 수 있는지 확인 — 못 읽으면 시크릿 `SIM_CHANNEL_TOKEN`(채널 contents:read) 추가. 없으면 체크는 "설정 필요(중립)" 로 끝난다.

## 결과물
- fork PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/365 (가지 `M2-1217-E` · 커밋 37eecc1 · 머지 안 함)
- relay PR: 없음(relay 수정 불필요 — 본체 출력 표를 그대로 옮김). relay worktree 는 변경 없이 만들어 로컬 재생에만 쓰고 지움.
- 건드린 파일: `.github/workflows/sim-replay.yml`(새) · `.github/workflows/ci-summary.yml`(sim-replay 제외 1줄) · `scripts/m2-1217-e-assertions.mjs`(새 · 20개 확인)

## 설계 요지
- 트리거: `workflow_run` (CI · completed) 중 event=pull_request · conclusion=success · 같은 저장소. 러너 `[self-hosted, curiocity-mac-fork]`(e2e-cd-pos 와 같은 heavy · 새 라벨/클라우드 0).
- concurrency: `sim-replay-<head 가지>` · cancel-in-progress. heavy-curiocity-mac-fork 그룹엔 안 넣음(GitHub 대기 1개 규칙으로 e2e-cd-pos 대기분 밀어낼 위험).
- `--wait 600`: 1벌 3~5분 추정 → 10분이면 앞 1벌 끝남. 넘으면 멈춘 재생일 가능성 · heavy 러너 붙잡지 않고 2(중립).
- 판정: 0 success · 1 failure · 2/4/그 밖/러너 준비 안 됨 neutral(4 는 "⚠ 지키는 길 0개" 머리).
- relay 는 공개라 RUNNER_TEMP 에 새로 clone(러너의 relay 폴더 안 건드림) · 채널은 sim-replay.sh 기본대로 읽기만.
- ci-summary: sim-replay 가 CI 뒤에 시작해 늘 ⏳ 로 잡혀 머리가 "all green → pending" 으로 바뀌는 회귀 → 제외.

## 실제로 친 명령 · 종료 코드 (Air 로컬 · relay main 6ebcea4 · iMac 은 ssh 권한 없어 접속 불가)
| # | 명령 | 종료 | 결과 | 시간 |
|---|---|---|---|---|
| ① | `bash scripts/sim-replay.sh --fork-sha 0c9770f --strict --wait 900 --out …/green` | 1 | 현금 5d94d2010f 초록 28초 · QRIS df5b9bb95c 빨강(4단계 · cd qris-qr-svg · 화면에 없음) | 전체 107초 · 준비 17초 |
| ①' | 같은 명령 재실행 | 1 | 동일(재현 2/2) | 108초 |
| ② | `… --paths 5d94d2010f` | 0 | 초록 1 · 빨강 0 | 걷기 56초 (+D13 잠금 대기 236초 — 겹치면 기다렸다 도는 것 실측) |
| ③ | `… --break change` | 1 | 현금 빨강 `12단계 · pos cash-change` 기대 IDR 18,000 · 본 값 "IDR 17,000" | 150초 |
| ④ | `… --storeport-sha ff341a2 --paths df5b9bb95c` (승인 당시 코드 · approvals.jsonl code fork 0c9770f / storeport ff341a2) | 1 | QRIS 여전히 빨강 → POS 회귀 아님 | 걷기 90초 |
- 로그: /private/tmp/claude-501/s/752774286063/scratchpad/{green,green2,green-cash,break,approved-code}.log (스샷 같은 폴더 */shots/)
- 헛빨강 원인: 채널 정답지 spec.mjs 4단계 기대값은 qris-amount 뿐, 재생기가 만든 spec line 141 에 4단계 cd `qris-qr-svg` 보임이 추가됨 = sim.config.json `replay.also_see`(qris-amount → qris-qr-svg) 가 Generate QR(5단계) 전에도 적용.

## 부담 측정
- Air(dist 빌드 캐시 있음): 새 DB 준비 17~28초 + 길 2개 걷기 약 86초 = 한 번 약 1분 50초~2분 30초(계획 추정 3~5분보다 짧음). iMac 첫 실행(빌드 캐시 없음 → expo export 붙음)은 미검증.

## 워크플로 lint · 시험
- `actionlint -shellcheck "" .github/workflows/*.yml` (v1.7.12) → 종료 0 (로컬) · PR #365 의 workflow-lint `actionlint` → pass 27s
- `node scripts/m2-1217-e-assertions.mjs` → 20/20 · 일부러 `conclusion == 'success'` 바꾸면 ✗ 1 로 잡힘. PR CI `assertions` → pass 1m13s
- PR CI: lint · unit-tests · flow-tests · route pass · heavy-cloud skipping(기존과 같음) · playwright 대기 중(리포트 시점)
- 표 만들기 단계 스크립트를 ① 로그로 로컬 실행 → 예시 표 PR 본문에 붙임 · "설정 필요" 분기도 로컬 확인

## 미검증
- 실제 PR 에서 workflow_run 실행(이 파일은 master 에 들어가야 돈다 → 머지 뒤 첫 PR) · 체크 생성/코멘트 고쳐 쓰기 API 호출 · iMac 러너 사본/채널 권한 유무 · iMac 실행 시간 · playwright(heavy) 결과

## 선택지 · 채택 · 이유
- 시점: workflow_run(CI success) 채택 — e2e-cd-pos 는 경로 필터, ci.yml needs 는 cancel-in-progress 에 묶임.
- 결과 위치: 자기 코멘트+체크 채택, ci-summary 는 제외 1줄 — ci-summary 머리 회귀 방지.
- 러너 준비 없음: 설정 필요 중립 채택 — 러너 설정 변경 금지 조건.

## 이연 순증감: +1
- 새로 미룸 1: QRIS 길 헛빨강(재생기 `also_see` 적용 시점) 수정 — relay sim/** 는 범위 밖.
- 끝낸 미룸 0.
