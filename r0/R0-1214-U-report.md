R0-1214-U · storeport #590 · APPROVE · blocker 0 · nit 2
머지해도 됩니다: 클라우드 시험이 35분에 잘리던 문제는 풀렸고, 실측은 46분 46초에 끝까지 돌았습니다.
다만 그 실측에서 시험 1개가 실패해, 머지해도 클라우드 실행이 바로 초록이 된다는 보장은 없습니다(별도 작업 필요).
"시험 110개 초과면 iMac" 기준은 너무 높아 약 103개부터 다시 시간 초과가 납니다(지금 83개 · 곧 낮추기 권장).

## 실측
- 실행 49216154261 · heavy-cloud 잡 151407470293: 결론 failure(cancelled 아님) · 05:01:15→05:48:01Z · 46분 46초. 통과 기준 충족.
- 실행 커밋은 임시 커밋 ae6bd20. PR head 930f358 은 그 되돌림이며 6450d92 와 트리가 같음.
- 통합 시험 83파일 2043초(24.6초/파일) · 나머지 단계 12.7분 · e2e 260 passed · admin e2e 27 passed.
- 실패 1건: loyalty/m2-1213-p-returning-customer.spec.ts "캐셔연결 손님 × 현금/QRIS × 결제 전/뒤 확인 → 320" (1 failed, 10 passed). 원인(흔들림/결함) 미검증.

## 판정 코멘트
https://github.com/CuriocityDevAi/storeport/pull/590#issuecomment-7694323729

## 확인
- diff 3파일뿐 · 제품 코드 0줄.
- SPEC_COUNT 는 pos 56 + loyalty 27 = 83. 실제 실행 스크립트와 같은 glob.
- CLOUD_DAILY_LIMIT=8 · iMac 경로 · 문서 전용 경로 변경 없음.
- ci-summary 커밋 930f358 = PR head.

## nit
1. CLOUD_MAX_SPECS=110 이면 예상 약 57.8분 > 55분. 권장 95 안팎, 시험 식은 ×25초 + 13분.
2. 시험 폴더를 못 찾으면 SPEC_COUNT=0 으로 클라우드 경로를 계속 탐. route-heavy.test.sh 는 CI 에서 자동 실행되지 않음.

## 돌린 명령 (930f358 을 scratchpad 에 git archive 로 풀어서 실행)
- `bash .github/scripts/route-heavy.test.sh` → exit 0 · 43 통과 / 43 전체 · FAIL 0줄
- `bash .github/scripts/route-heavy.sh --test` → exit 0 · 10 통과 / 10 전체
- 없는 폴더로 개수 세는 줄만 따로 실행 → SPEC_COUNT=0 · 클라우드 경로 계속
- `gh run view 49216154261` · `gh run view --job 151407470293 --log` (읽기만)

로그 첨부(임시 폴더 · 지워질 수 있음): /private/tmp/claude-501/s/804790939771/scratchpad 의 t1.log, t2.log, hc2.log

## 미검증
- 실패한 시험의 원인과 반복 여부.
- 930f358 자체의 클라우드 실행(새 실행 금지). 이 head 의 CI 에서 heavy-cloud 는 skipped.

## 선택지
- 선택지: 상한 110 때문에 CHANGES / APPROVE 후 후속 수정.
- 채택: APPROVE 후 후속 수정.
- 이유: 지금 83개에서는 문제가 없고 main(35분)보다 확실히 나아짐. 파일 수가 빨리 늘고 있어(12-13 00:00 64개 → 83개) 후속은 미루지 않는 것이 좋음.

## 이연
순증감 +2 (새로 3: 상한 낮추기 · 0개 처리와 시험 자동 실행 · 실패 시험 조사 / 해소 1: heavy-cloud 실측 미검증)
