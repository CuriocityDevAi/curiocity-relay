M0-1219-HG · relay #440 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head b7c673d02c0ac8dfb626baa7a6e5ee40defc1717

## 쉬운 말 결론
1. 정말 되나: 된다고 본다. 켜기 글 끝에 시험 회원 이메일 · 비밀번호 두 줄이 나온다. 다만 `ds wing on` 을 그대로 켜 보지는 않았다(미검증).
2. 안전한가: 손님이 쓰는 곳에는 안 생긴다. 회원 만들기가 실패해도 Wing 은 켜지고, 켜기 글의 다른 줄은 그대로다.
3. 머지해도 되나: 된다. 머지 뒤 시험 Wing 을 껐다 켜야 보인다.

## Kyu 확인 항목
- 도구: 머지 뒤 `ds wing on` → 켜기 글 끝의 시험 회원 이메일 · 비밀번호로 로그인 → 내 주문에 한 건이 보이는지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/440#pullrequestreview-6525703429
- 리포 이름과 PR 번호는 올리기 전과 뒤에 확인했다. 승인(APPROVE)은 같은 계정이라 막혀(HTTP 422) COMMENT 리뷰 첫 줄에 `판정: APPROVE` 로 적었다.

## [REQ] 답
1. 시험 Wing 밖에서 불리나 → 아니다. `sim/apps/wing/boot.json` 에만 있고 이 컴퓨터의 서버로만 보낸다. 거꾸로 넣어 보니 가짜가 없는 서버에는 GET 한 번(404) 뒤 멈춰 POST 0, 로그인이 닫혀 있으면 요청 0.
2. 비밀번호 → 켤 때마다 새로 만들고 켜기 기록에 안 찍힌다. 더해진 줄에 진짜 이메일 · 주소 · 비밀번호 없음(이메일은 example.com 하나).
3. 실패해도 켜기가 끝까지 가나 → 간다. 가입이 500 이면 0.7초, 답이 아예 없으면 31초 뒤 READY. 두 줄만 빠졌다.
4. #439 와 합쳐도 되나 → 된다. 충돌 0, 새 두 줄에도 `[서버명]` 머리가 붙는다. 텔레그램 답에는 두 줄이 안 나간다.
- 더 본 것: 미리 적어 둔 번호가 다른 계정의 가입을 막지 않는다. 계정이 있는 손님의 번호 칸은 찾을 때 안 본다(storeport `find-customers-by-phone.ts` · 코드로만 확인).

## nit (안 고쳐도 됨)
- 상품 서버가 답 없이 매달리면 켜기가 요청 하나에 30초까지 늦어진다.
- 일부러 건너뛴 때에도 `안 됨` 이라고 나온다. `건너뜀` 이 더 맞다.

## 실측 (PR 을 origin/main fa301a57dd 과 로컬에서 합친 나무)
| 명령 | 결과 |
|---|---|
| `node --test --test-concurrency=1 sim/verify/wing-ask.test.mjs` | 23/23 |
| `node --test --test-concurrency=1 sim/core/boot/__tests__/run.test.mjs` | 14/14 |
| `node --test --test-concurrency=1` ds-app-tg · ds-on-show | 24/24 |
| `node --test --test-concurrency=1 sim/verify/answers-file.test.mjs` | 3/3 |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 |
| 진짜 `run.mjs` + PR 의 두 단계 + 가짜 서버, 다섯 경우(정상 · 로그인 닫힘 · 가짜 없음 · 500 · 무응답) | 다섯 다 READY · 종료 코드 0 |

- 시험 합계 64/64 · 실패 0 · 건너뜀 0. 시험 명령은 출력을 걸러 읽어 종료 코드를 따로 남기지 않았다. 판단은 pass/fail 숫자로 했다.
- 헌장의 main 값 36 은 PR 에 적힌 값이다. main 만 따로 돌리지는 않았고, CI 의 charter 는 통과다.
- CI: charter · dup-gate · result · sim-unit · toy/replay 통과, sim-e2e 는 건너뜀.

## 미검증
- `ds wing on` 그대로 켜기(Kyu 의 시험 Wing 을 건드리지 않으려고).
- 진짜 상품 서버에서 주문이 끝나는 것은 PR 작성자의 실측을 따랐다. 내 "정상" 경우는 회원까지만 가짜가 답했고 주문 단계는 첫 요청에서 멈췄다.
- 바깥 호출 0 은 코드로 확인했다. 통신을 잡아 보지는 않았다. 내가 돌린 것에 진짜 AI · 결제 · 메시지는 없다.

## 범용 5항
1~4 해당 없음(intake · 새 화면 · whereOf · 단계 사진을 안 건드림) · 5 통과(코어에 앱 이름이 새로 안 늘어남).

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 것 0)

## 참고
- 일감 파일 머리에 적힌 sha `26c1740b…` 는 받아 온 relay 리포에 없는 커밋이다. 판정은 PR 의 실제 head 로 했다.
- 코드 수정 · push 0. 만든 worktree 와 로컬 가지는 지웠다.
