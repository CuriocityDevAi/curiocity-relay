M2-1212-G · #257 charter 초록 · E2E 주문 기준 단언 · 5회 1/5 · push ca399715e

## 쉬운 말 결론
1. 시험 파일을 옮겨 #257 의 CI 는 초록이 됐고(charter·dup-gate pass · MERGEABLE/CLEAN), 시험은 이제 "방금 결제한 그 주문"의 적립을 장부에서 확인합니다. 머지는 안 했습니다.
2. 제품 결함은 알려진 것(20건 중 3건)보다 자주 났습니다: 결제 10건 중 5건이 전화 손님에게 적립이 안 옮겨졌고, 5회 중 전부 통과는 1회입니다.
3. 그중 4건은 화면에는 "+Rp 320" 으로 보여서 눈으로는 안 잡힙니다. M1-1212-K 진단에 알려 주세요. 재배포해도 Kyu 확인 화면이 틀릴 수 있습니다.

## 한 일
- E2E 를 `scripts/__tests__/sim-seed-loyalty/` 로 이동 + `playwright.config.mjs` 추가
- N1: 파일 머리 사전 명령에 `SIM_APP_ID=meros-pos-cd` · `SIM_CD_DIST` · playwright 설치 추가
- N2: 결제마다 `earn:<주문 id>` +320 이 그 전화 손님 계좌에 있는지 단언
- N3·5: PR 본문에 간헐 실패 · 5회 표 · "두 번째 확인 화면이 가끔 Rp 0 일 수 있음(제품 결함 · 수정 중)" 추가
- 제품 코드 · seed 파일 · 8094/8095 상시 서버 수정 없음
- 커밋은 로컬 브랜치 M2-1212-G 에서 `HEAD:M0-1212-D` 로 push. M0 의 `M0-1212-D` worktree 는 한 커밋 뒤처져 있어 이어 쓰려면 pull 필요

## 실측
- `bash scripts/sim-charter-check.sh` → exit 미기록 · `TOTAL:36` (origin/main 도 36 · 수정 전 브랜치 37)
- `gh pr checks 257` → charter pass · dup-gate pass
- 부팅: `SIM_APP_ID=meros-pos-cd bash scripts/sim-boot-storeport.sh --port 8093` → `READY 8093 062e467` (fallback_seed · `loyalty enabled=true rate=1% round=floor`) · 시험 뒤 종료
- 시험: `npx playwright test -c scripts/__tests__/sim-seed-loyalty/playwright.config.mjs` (BE 8093 · 셸 8190)

| 회 | exit | cash-then-qr | qr-then-cash | 합계 |
|---|---|---|---|---|
| 1 | 1 | 실패 #2 | 통과 | 2/3 |
| 2 | 1 | 통과 | 실패 #2 | 2/3 |
| 3 | 1 | 실패 #2 | 통과 | 2/3 |
| 4 | 0 | 통과 | 통과 | 3/3 |
| 5 | 1 | 실패 #2 | 실패 #1 | 1/3 |

(합계에는 설정 확인 1건 포함 · #n = 실패한 결제 순번)

- 실패 5건을 몇 분 뒤 admin API 로 재조회: 모두 `payment_status=captured` · `receipt_no` 없음
- 로그·스샷(임시 폴더 · 지워질 수 있음): `/private/tmp/claude-501/s/727411346586/scratchpad/run1.log` ~ `run5.log`, 같은 폴더 `shots`, `shots2` ~ `shots5`

## 조건 · 미검증
- "새 DB 에서 5회" = 새 DB 1개에서 5회 (회차마다 새 DB 를 만들지 않음 · 서버 자리 상한 3개가 차 있어 약 14분 대기)
- 5회 실행 뒤 파일 머리에 설치 명령 주석 1줄만 추가 (`node --check` 통과 · E2E 재실행 안 함)
- 파일 머리의 사전 명령을 처음부터 그대로 복사해 돌리는 것: 미검증 (같은 구성 요소를 나눠 실행함)
- enabled=false 음성 대조: 새 코드로는 미검증
- `receipt_no` 유실 원인: 미검증 (M1-1212-K 몫). 자동 시험은 사람보다 빨리 번호를 넣으므로 실매장 발생 빈도는 알 수 없음
- Kyu 실기(재배포 뒤 확인 화면): 미검증

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
