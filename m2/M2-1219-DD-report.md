M2-1219-DD · relay #410 · blocker 고침

**쉬운 말 결론**
1. 크기 값 넣기가 실패해도 Wing 설계심이 멈추지 않고, 크기 없이 그대로 뜬다. 일부러 틀린 값을 넣어 확인했다.
2. 정상일 때는 전처럼 크기가 들어간다(예: Chocolate Cake (Whole) 22 cm · 8-10명).
3. "how big is the size?" 에 폰에서 답을 받으려면 R0 재확인 → #410 머지 → 설계심 다시 켜기가 남았다. 폰에서는 아직 확인하지 않았다.

🔴 **알아 둘 것**: CI 의 sim-unit 이 처음에 빨강이었다. 이 PR 이 건드리지 않은 "두 프로세스가 동시에 말풍선 저장" 시험 1개가 실패했고, 같은 커밋으로 다시 돌리니 초록이다. 원인은 고치지 않았다(아래 "다음 일감으로").

- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/410 · 가지 `M2-1219-DC` · head `46954a903fb32c37d7cd0d1d83ebfd906800aa9e` (`git ls-remote` 로 원격과 같음 확인) · 머지 안 함
- PR 코멘트(고친 줄): https://github.com/CuriocityDevAi/curiocity-relay/pull/410#issuecomment-7949434771

## 바꾼 것
- `sim/apps/wing/boot.json` 의 `sizes` 단계: R0 리뷰에 적힌 줄 그대로 `sh -c "$@" || echo …` 로 감쌌다. `$comment` 끝 문구도 리뷰대로 바꿨다.
- `sim/verify/wing-ask.test.mjs`: 시험 1개 추가. psql 이 실패해도 단계가 0 으로 끝나고 알림 한 줄을 남기는지, 성공하면 알림이 없는지 본다.
- nit: PR 본문의 머지 순서(storeport #752 는 이미 머지됨)와 "하나라도 못 찾으면 멈춘다" 문구를 고쳤다.

## 내기 전에
- sizes 단계 실패 시 Wing 이 뜨는지: sku 하나를 없는 것으로 바꿔 돌림 → 부트가 끝까지 가서 READY, Wing 자리 응답 200. 단, Wing 자리는 대역 서버다.

## 실제로 돌린 것
부트는 진짜 `sim/core/boot/run.mjs` + 구워 둔 Medusa(storeport 777bdbd) + 임시 DB, 포트 18385~18391. DB · migrate · products · sizes 는 진짜이고, 상품 서버와 Wing 자리는 대역 서버다.

| 명령 · 경우 | 종료 코드 | 결과 |
|---|---|---|
| `run.mjs --recipe …/dd-ok/boot.json` 정상 | 0 | READY · 값 5줄 맞음(조각 케이크는 뜻대로 비어 있음) |
| `run.mjs --recipe …/dd-bad/boot.json` sku 하나 틀림 | 0 | READY · 다섯 줄 모두 원래 값(반만 바뀐 것 없음) |
| `node --test` wing-ask + 부트 러너 시험 | 따로 안 적음 | 20/20 (그중 wing-ask 8) |
| `npm run test:unit` (sim-unit 전체, 로컬) | 0 | 851/851 |
| `bash scripts/sim-charter-check.sh --mode report` | 0 | 합계 36 (R0 리뷰 때와 같음) |
| CI sim-unit 1차 | 실패 | 850/851 · 위의 말풍선 시험 1개 |
| CI sim-unit 2차(같은 커밋) | 통과 | charter · dup-gate 도 통과 · sim-e2e 는 건너뜀 |

- 로그: `/private/tmp/claude-501/s/534847527880/scratchpad/dd-ok.log` · `/private/tmp/claude-501/s/534847527880/scratchpad/dd-bad.log` · `/private/tmp/claude-501/s/534847527880/scratchpad/unit.log` · `/private/tmp/claude-501/s/534847527880/scratchpad/ci.log` (임시 폴더라 지워질 수 있음)
- 진짜 AI · WhatsApp · 결제 호출 0. 실채널 · 상시 서버 · Air 설치본에 쓰지 않음. 시험 포트에 남은 서버 0.

## 고른 것
- 발부문에 "새 가지 M2-1219-DD"(고정 머리)와 "#410 가지 · 같은 PR"([REQ])이 같이 적혀 있었다.
- 채택: 같은 가지 · 같은 PR. 작업은 새 워크트리 `~/projects/curiocity-relay-wts/M2-1219-DD` 에서 하고 `M2-1219-DC` 로 push 했다.
- 이유: [REQ] 가 더 구체적이고, R0 가 #410 에서 고친 줄만 다시 보기로 했다.

## 범용 5항
1. intake app 필드: 해당 없음(intake 를 건드리지 않음)
2. 레인 수 무관: 해당 없음(화면 변경 없음)
3. whereOf 레인 3개: 해당 없음
4. 단계 사진 레인 무관: 해당 없음
5. 앱 이름 · 경로 금지: 통과(`sim/core` · `scripts` 변경 0)

## 미검증
- 진짜 Wing 과 상품 서버까지 포함한 전체 부트. 디스크 여유가 6.8GB 라 새로 굽지 않았다.
- 상담봇이 크기에 답하는 것 · Kyu 폰 화면.

## 다음 일감으로
- `sim/core/store/__tests__/channel-interrupted.test.mjs:105` "두 프로세스가 동시에 말풍선 저장" 이 가끔 실패한다. CI 에서는 저장했다고 돌려준 번호(`…-3164`)가 기록에 없었다. 시험만의 문제인지, 동시에 저장할 때 번호나 말풍선이 어긋나는 진짜 문제인지 모른다.
- 이 파일만 로컬에서 17번 돌려 1번 실패했다. 그 1번은 시험 이름을 남기지 않아 같은 시험인지는 모른다.

## 이연 순증감
새로 미룬 것 1(위의 가끔 실패하는 시험) − 끝낸 미룬 것 0 = **+1**
