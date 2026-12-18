M2-1218-C · relay #356 · head 0421c9876 · B1~B2 풀림 2/2 · 7꼴 × 4곳 가림 · CI 3/3 초록

쉬운 말 결론
1. 이벤트 줄 화면 · 사진에서 문장 속 전화번호와 로그인 토큰(Bearer · Basic · auth 계열 헤더 · [이름, 값] 헤더)이 이제 가려진다.
2. 금액 · 시각 · 주문 번호는 그대로 보이게 규칙을 정했고, 애매한 숫자 덩어리는 가린다.
3. 리뷰가 찾은 7가지 꼴을 시험으로 고정했고 CI 3개 모두 초록 — 다시 리뷰(R0) 받으면 된다.

## 한 일
- PR #356 가지 `M2-1218-A` 이어서(새 PR 없음) · origin/main 합침 — 바닥 파일만 충돌 → 515 + 31 = 546 → 이번 단위 +6 = 552
- 작업 worktree: `~/projects/curiocity-relay-wts/M2-1218-C`(로컬 가지 M2-1218-C · push 는 `HEAD:M2-1218-A`)
- 커밋: `b5e6ad823`(main 합침) · `0421c9876`(고침 1차)
- 고친 파일(전부 `sim/core/shell/lanes/events/**` + 바닥 파일): `model.mjs` · `__tests__/events-lane.test.mjs` · `__tests__/events-lane.e2e.spec.mjs` · 새 `__tests__/fixtures/review-seven.json` · `.github/workflows/sim-unit-floor.txt`(552)

## [REQ] 대조
1. B1 — 글 안 번호 꼴만 `•••`(`paid by •••`) · 9자리 이상 정수는 칸 이름이 시각·금액·번호 꼴이 아니면 가림. 규칙 · 선택지 3줄은 PR 본문 표.
2. B2 — 가림 이름 + auth · credential · session · Bearer/Basic 값 전체·글 안 · `가림이름: 값`/`=값` 글 꼴 · `[이름, 값]` 짝 헤더.
3. 7꼴 × 줄 글 · 펼친 원본 · 사진 JSON · 사진 png 글(fillText 받아 적기) — 단위 + e2e 둘 다.
4. U9 대화 레인 사진: 같은 구멍 있음 — `chat/snapshot.mjs` 는 `snapshot.mask` 에 address 있을 때 참가자 주소 글자만 바꿈 → 말풍선 글 속 번호 · 토큰이 png · text · json 에 남는다. **U5 때 같이**(안 고침).
5. nit 2 — model.mjs 주석 한 줄 + PR 본문 한 줄(주소는 칸 이름만 · 더하려면 snapshot.mask). nit 3 = U5 몫.
6. 시험 · CI · 망가뜨리기 — 아래 실측.
7. 범용 5항 — 1 해당 없음(intake 안 씀) · 2 통과(새 e2e 도 가로 스크롤 0) · 3 해당 없음 · 4 통과(snapshot.mjs 안 바뀜) · 5 통과(헌장 main 41 = PR 41 · model.mjs 에 앱 이름/업무 용어 grep 0)

## 선택지 · 채택 · 이유
- A 값 전체 일치만(옛) / B 글 안 숫자 덩어리 전부 / C 번호 꼴 + 금액·epoch·날짜·식별자 예외 → **C 채택**
- 이유: 리뷰 7꼴을 막으면서 금액 · 시각 · 주문 번호를 남김 · 애매하면(예 `8123456789`) 가림
- 숫자 값은 칸 이름 허용 목록 방식(이름 없거나 중립이면 가림)

## 실측
- `node --test __tests__/events-lane.test.mjs` → tests 37 · pass 37 · fail 0
- `npx playwright test -c events-lane.playwright.config.mjs` ×3 → 7 passed ×3
- `cd sim && npm run test:unit` → exit 0 · `sim-unit 초록 · 파일 47개 · 돈 시험 552개 · 바닥 값 552 · 문제 0건`
  - 주의: 로컬 4회 중 2회 `core/build/__tests__/serve-approval-script.test.mjs` 흔들림 빨강(이 PR 밖 파일 · 다시 돌리면 초록 · CI 는 초록). 따로 볼 거리.
- 망가뜨리기 ① 글 안 번호 가림 끔 → 단위 fail 3 ② 짝 헤더 + auth/credential/session 끔 → 단위 fail 3 · e2e 1 failed · 둘 다 되돌림 확인
- CI(head 0421c9876): charter pass · dup-gate pass · sim-unit pass(552) = 3/3 · 헌장 main 41 → PR 41

## 이연 순증감
- 새로 미룸 1(U9 대화 레인 사진 가림 구멍 → U5) − 끝낸 미룸 0 = **+1**
- (nit 3 은 리뷰가 원래 U5 몫으로 둔 것이라 셈에 넣지 않음)

실채널 · 상시 서버(8094/8095) · 러너 폴더 · Air 설치본 쓰기 0 · 진짜 LLM/WhatsApp/결제 호출 0 · e2e 는 0번 포트 서버.
