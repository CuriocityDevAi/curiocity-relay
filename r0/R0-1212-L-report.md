R0-1212-L · 장치 구현 2/8 · 승인 경로 자동 재생 = 없음 · 머지 차단 = 없음

## 쉬운 말 결론
1. 승인한 정답지는 git 에 저장은 되지만, **어느 PR 에서도 다시 걸어 보지 않습니다.** 빨강이어도 막힐 장치가 없습니다(애초에 빨강을 만들 실행이 없음).
2. 지금 만들어지는 자동 대본은 **돌려도 껍데기**입니다. 버튼을 눌러도 아무 일 없는 죽은 앱, 마지막 버튼 2개가 없는 앱 모두 "통과"였습니다(실측).
3. 먼저 "대본이 진짜 실패하게" 고치고, 그다음 PR 필수 검사로 걸어야 합니다. 일감 7개 · 약 5~6시간입니다.

## 1. 장치 1~8 (원장 decision-sim-purpose-20261207.md)
relay 코드 기준 = origin/main (51e9d4d). serve = sim/core/build/serve.mjs

| 장치 | 판정 | 근거 |
|---|---|---|
| 1 승인 기록 글자를 git 에 | **구현** | serve:1036 이후 저장 · 채널 커밋 da36aa3(path) · 2fb6453(expected) |
| 2 정답 값 확인 | **일부** | 확인 팝업 app.js:1073-1118 · expected.json `checked: auto 5, accepted 0, rejected 0`(예외만 묻음, #254) · 확인한 값이 대본에는 안 들어감(아래 2절) |
| 3 PR 마다 실행 + 빨강 차단 | **없음** | 2절 |
| 4 말풍선 → 반대 단언 | **없음** | main 말풍선에 kind·expected 필드 없음 · M3-1212-E 브랜치가 필드만 추가(단언 변환은 없음) |
| 5 전/후 화면 확인 | **없음** | 결정 decision-sim-flow-20261212.md 상 2차 |
| 6 고정 테스트 데이터 | **일부** | 시드 파일 seed/idr-seed.ts·preload.json 있음. 그러나 개발 DB 설정 파일이 있으면 복사본 우선(sim-boot-storeport.sh:169-183) · 기록의 `db` 는 시각 문자열뿐(app.js:1099), 스냅샷 아님 |
| 7 정답 버전 | **구현** | channel.mjs:420 bumpExpected(덮어쓰기 금지 보관) · serve:1137 · 시험 채널에 v1~v3 파일. 실행 시험은 미검증. 단 버전을 올려도 대본은 다시 안 만듦 |
| 8 효과 측정 | **일부** | ledger/metrics.md 에 일별 재작업률은 있음(마지막 날짜 행 11-30). 변경 건별 구현 횟수 · "승인 경로 CI 가 잡은 버그 수"는 없음 |

## 2. 승인 경로를 재생하는 코드
**대본을 만드는 코드는 있고, 돌리는 곳은 없습니다.**
- 생성: scripts/sim-trace-to-playwright.mjs ← 통과 승인 때 serve:1036 이 호출. 채널 `paths/<id>/spec.mjs` 저장, 서버 시작 때 `sim/verify/approved/` 로 복원(channel.mjs:303).
- 실행: 전용 설정 sim/verify/approved/playwright.config.mjs 뿐. 이를 부르는 워크플로·스크립트를 찾지 못함(relay sim·scripts·워크플로, fork·storeport 의 .github·scripts·e2e 검색). sim/verify/run.sh 도 이 폴더를 안 돌림. 사람이 손으로 돌린 기록은 미검증.
- 워크플로: relay = sim-charter-check · build-index 뿐. 설계심 자체 테스트(sim/core)도 CI 에서 안 돔.
- 머지 규칙(rulesets 실측, 우회자 없음):
  - fork 필수 = flow-tests · assertions · lint · unit-tests
  - storeport 필수 = route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd
  - relay · sim-channel = 필수 검사 없음
  - 위 어느 것도 채널 경로를 재생하지 않음. fork e2e-cd-pos(최근 run 48795594984 성공, 12-11)는 손으로 쓴 시험이고 필수도 아님.

**돌려도 빨강이 안 나는 이유 3가지**
1. 대본에 값 단언 0개: serve:1036 은 `expectedPath` 없이 생성하고, expected 는 그 뒤(serve:1085)에 저장. 채널 spec.mjs 의 `toHaveText` = 0.
2. 클릭 실패를 삼킴: sim-trace-to-playwright.mjs:123 `.catch(console.warn)`.
3. 값을 넣어 다시 만들어도 `visible` 형식 14개를 모름(:78 assertLine) → 주석 처리. `toHaveText` 4개만 생김.

**실측** (로컬 8931 포트의 가짜 화면 서버 · Air 서버 · 실채널 쓰기 없음)

| 실험 | 대본 | 결과 |
|---|---|---|
| A 버튼은 있으나 아무 동작 없는 앱 | 채널의 spec.mjs 그대로 | 1 passed · exit 0 |
| B 위에서 마지막 버튼 2개 제거 | 〃 | 2단계 skipped 경고 후 1 passed · exit 0 |
| C A 와 같은 앱 | expected 넣어 재생성 | 1 failed · exit 1 (checkout-grand-total 없음) |

명령 = `python3 -I stub.py <trace.jsonl> 8931 "<뺄 testid>"` 후 `SIM_PORT=8931 playwright test <spec>`. 로그·stub.py = /Users/kyu.lee/.hub-runner/reports/r0/R0-1212-L/ (A-inert-app.log · B-buttons-missing.log · C-with-expected.log).
진짜 storeport+POS 를 띄운 재생은 **미검증**.

## 3. 오늘 채널의 승인 경로
- 실제 승인 경로 **1개**(53ca02d292 · 21단계). `_test/` 3개는 제외. approvals.jsonl 8줄은 같은 경로의 재승인.
- 파일 형식상 대본 있음 **1개** · 실제로 믿고 재생 가능한 것 **0개**.

재생에 필요한데 없는 것:

| 빠진 것 | 내용 |
|---|---|
| 입력값 | serve 의 `_scrubValue`(:401)가 **모든 숫자를 0 으로** 바꿈 → 타이핑한 금액이 있는 경로는 재생 불가. 이 경로는 입력칸이 없어 해당 없음 |
| 시드 · DB | 어떤 상품·가격 데이터였는지 식별자 없음(시각만) · 지역 · 레지스터/로그인 시작 상태 없음 |
| 손님 상태 | "첫 방문" 화면을 지남. 같은 번호가 DB 에 남으면 두 번째 재생은 다른 화면이 됨(실서버 재현은 미검증) |
| 대기 조건 | QRIS 결제 완료 등 "무엇이 보일 때까지" 기록 없음(고정 5초 클릭 대기뿐) |
| 외부 결제 | 대본 머리에 "Xendit 테스트 모드 + 웹훅 통로 필요". CI 에서 필요한지 미검증 |
| 정답 값의 질 | `receipt-card` 단언 값에 시각·계산원 등 매번 바뀌는 글이 통째로 들어 있음. 지금은 visible 형식이라 비교는 안 함 |
| 앱 버전 | fork · storeport · relay SHA 는 **있음** |

부수 발견: 손님 번호를 키패드 버튼으로 누르면 "key-숫자" 단계로 남아 번호 가림이 적용되지 않음(비공개 채널. 이 리포트에는 번호를 적지 않음). L2 에 포함.

## 4. 빠진 고리를 잇는 최소 계획

| 순서 | 일감(각 30~60분) | 건드릴 파일 | 선행 |
|---|---|---|---|
| L1 | 대본이 진짜 실패하게: 클릭 실패 = 실패 · expected 저장 후 생성 · `visible` 지원 · 버전 올리면 재생성 · A/B 실험을 어설션 시험으로 | scripts/sim-trace-to-playwright.mjs · serve.mjs · scripts/__tests__/sim-trace-to-playwright.test.mjs | M3-1212-E 머지 |
| L2 | 재생 재료 기록: 금액 입력값 보존(개인정보만 가림, 키패드 번호 포함) · 시드 id · 지역 · 손님 상태 · 대기 조건 | serve.mjs · bridge.js · app.js · channel.mjs | L1 |
| L3 | 무인 재생기: 새 시드 DB 강제 → storeport·fork 지정 SHA 부팅 → 통과 경로만 실행 → 결과·스샷 (상시 서버와 다른 포트 · SIM_CHANNEL=off) | scripts/sim-replay.sh(신규) · sim-boot-storeport.sh · sim-build-fork.mjs | L2 |
| L4 | 53ca02d292 를 대체할 **올바른 통과 경로** 1개를 Kyu 가 다시 승인 → 3회 연속 초록 + 일부러 깨서 빨강 확인 | 코드 없음 (Kyu 실기 5분) | L3 |
| L5 | fork PR 워크플로 → 안정 확인 후 필수 검사 등록 | fork .github/workflows/sim-replay.yml · ruleset(관리자) | L4 |
| L6 | storeport PR 에 동일 적용 | storeport .github/workflows/sim-replay.yml · ruleset | L5 |
| L7 | 효과 측정: 재생이 잡은 실패 수를 metrics.md 에 | relay scripts · ledger/metrics.md | L5 |

합계 = 허브 일감 6개(L1~L3, L5~L7) + Kyu 실기 1회.

**iMac CI 부담 (추정, 미검증)**
- 참고 실측: fork e2e-cd-pos 1건(실서버) 3분 46초 (ci-box-fork-heavy-imac). storeport CI 성공 PR run 15건은 대부분 5~34분(1건 248분).
- 재생 job: 부팅·빌드 5~8분 + 경로당 0.5~1분 → 경로 1개 **약 6~9분/PR**, 10개 **약 10~18분/PR**. 하루 PR 8건이면 50~140분.
- fork 러너가 비공개 채널·relay 를 읽을 권한은 미검증.

**기술 선택지**: A 제품 리포 PR 필수 검사 / B relay 야간 실행 / C 오케 수동 실행.
채택: A. 이유: 장치 3 과 flow 확정 4 가 "PR 마다 + 빨강이면 차단"을 요구하며 B·C 는 머지를 못 막음.

## 5. M3-1212-E · 2차와의 겹침/어긋남
확인한 브랜치 = M3-1212-E @230c16d75 (12-12 17:19, "진행" 상태 — 이후 바뀔 수 있음).

**맞는 점**
- 실패 케이스를 정답지와 분리 저장(`/sim/failures`, `fails/`), 실패 상태 경로는 대본 복원에서 제외 → L3 의 "통과 경로만"과 일치.
- `kind`·`expected`·`want_proposal` 저장 → 장치 4 의 재료.

**겹침** (순서를 지키면 해결)
- serve.mjs · channel.mjs · app.js · bridge.js 를 E 가 고치는 중 → L1·L2 는 E 머지 뒤.
- 2차 "자동 재생"과 L3 는 같은 것. **재생기를 하나만** 만들어 2차(전/후 화면)와 CI 가 같이 써야 함.

**어긋남**
1. E 는 sim-trace-to-playwright.mjs 를 안 고침 → E 가 머지돼도 [통과로 종료]는 여전히 값 단언 0개 대본을 만듦.
2. E 의 [REQ 6] · flow 결정의 "expected v1 에 Current balance Rp 0" 은 **사실과 다름**: expected.json 과 spec.mjs 에 balance / Rp 0 검색 0건. 틀린 값은 정답지에 굳은 것이 아니라 **아예 검사 대상이 아니었음**(후보 목록 expected-candidates.json 쪽 보강 필요). 경로를 "승인"으로 둔 것이 문제라 실패로 되돌리는 조치 자체는 유효.
3. 말풍선 `expected` 는 자유 글 → 2차 "✓ → 정답지 승격"이나 반대 단언을 하려면 대상 testid + 비교 방식 + 값으로 바꾸는 단계가 필요. testid 없는 요소(E 의 [REQ 5])는 자동 단언이 안 될 수 있음.
4. 2차 순서 권고: **L1·L2 → L3 → 2차 화면 → L5·L6**. 대본이 실패하지 못하는 상태에서 ✓ 승격을 만들면 껍데기 정답지가 늘어남.

## 확인 범위
- 코드 수정 · PR · 실채널 쓰기 · iMac SSH · Air 서버 접촉 없음. 채널은 읽기용 복제만.
- 어설션 파일: 진단 전용이라 리포에 넣지 않음(L1 에 포함).
- 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0).
