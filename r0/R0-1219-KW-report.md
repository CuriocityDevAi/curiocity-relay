R0-1219-KW · relay #444 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head a992046d997a87470504312109a2dc79dbb0c670

## 쉬운 말 결론
1. 정말 됩니다. QR 화면에서 멈췄을 때 `ds wing on` 이 찍어 주는 "가짜 결제 넘기기" 주소를 열고 [돈 냈어요] 를 누르면, QR 화면이 저절로 완료 화면으로 넘어가고 My orders 에도 보입니다.
2. 안전합니다. 가짜 결제사가 아닌 서버에서는 화면도 단추도 없고, 금액이 다른 알림은 거절됩니다. Kyu 가 켜 둔 시험 Wing 은 건드리지 않았습니다.
3. 머지해도 됩니다. 다른 기기에서 QR 을 찾으려면 storeport #991 도 들어가야 하고, 그 뒤 시험 Wing 을 다시 켜야 보입니다.

## Kyu 확인 항목
- 도구: 다시 켠 뒤 폰에서 QR 까지 가고, "가짜 결제 넘기기" 주소를 열어 [돈 냈어요] 를 누르면 완료 화면이 나오는지.

## PR 리뷰
- https://github.com/CuriocityDevAi/curiocity-relay/pull/444#pullrequestreview-6538135180
- 리포 `CuriocityDevAi/curiocity-relay` · 번호 444 · head 를 올리기 전과 뒤에 확인함. 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`.

## 해 본 것 (Air · 따로 띄운 시험 Wing · 포트 9484~9491 · 폰 너비 390)
- 켜기: `node sim/core/boot/run.mjs --recipe … --ref d8b578e1…` → `READY`, 66초. 끝낼 때 종료 코드 0.
- 조건: PR 의 레시피에서 포트만 바꾸고 굽기 세 단계를 뺐다. 구워 둔 9f1c1b0 의 복제본에 #991 의 `fake-xendit.cjs` 를 넣었다.
- QR 두 개(Rp 36.000 · Rp 18.000), 쿠키 없는 브라우저에서 `/sim-pay`:
  - 금액이 다른 알림 → 400 거절, QR 그대로.
  - [돈 냈어요] → 누른 쪽만 완료(PS-26C1000), 다른 쪽은 QR 그대로. 이어서 나머지도 완료(PS-26C1001).
- 첫 회원: 번호 `Confirmed`, Points 150. Rp 18.000 을 더 주문하니 330. DB 적립 기록 150 · 180 과 같다. My orders 에 두 주문.
- 둘째 회원: `Not ready for store points yet` → 찍힌 주소의 6자리 코드 → `Confirmed`.
- 가짜를 안 끼운 상품 서버(9496): `/sim-pay` 404 · 단추 셋 모두 404 · 서버에 간 알림 0 · 켜기 글의 줄은 빠지는 값.
- 브라우저 걷기 스크립트 4번(결제 · 첫 회원 · 둘째 회원 · 주문과 번호) 모두 종료 코드 0. 결제 · 회원 걷기 3번에서 센 브라우저의 바깥 요청 0. 진짜 AI · 결제 · 메시지는 쓰지 않았다(상담창은 가짜 AI).
- 관련 시험: `node --test --test-concurrency=1 sim/core/fakes/__tests__/*.test.mjs sim/core/boot/__tests__/run.test.mjs sim/verify/wing-ask.test.mjs sim/verify/answers-file.test.mjs` → 76/76, 종료 코드 0.
- `bash scripts/sim-charter-check.sh --mode report` → 합계 36. main 의 36 은 PR 본문의 값이고 따로 재지 않았다.
- CI: 초록, `sim-e2e` 는 건너뜀.
- Kyu 의 시험 Wing: 네 프로세스의 시작 시각 05:09~05:10 그대로, 200.
- 사진 `shots/`(bank · done · m1 · orders)와 켜기 기록 `boot.log` 는 이 리포트와 같은 폴더.

## nit 2
1. `0812-0000-0001` 은 이제 첫 회원의 확인된 번호다. 안내대로 새 회원이 그 번호를 확인하면 번호가 옮겨 가고, 첫 회원은 확인 전으로 돌아간다(포인트는 남음). 다시 켜면 풀린다. `docs/cmds.md` 와 켜기 글의 안내 번호를 바꾸면 된다.
2. 기다리는 결제가 여럿이면, 하나를 넘긴 몇 초 뒤 같은 화면이 다음 결제로 바뀐다. 또 누르면 다음 것이 넘어간다. 금액은 같이 보인다.

## 알아 둘 것
- 상시 설계심이 켜져 있으면 시험 Wing 을 막는 검사가 있다. 설계심을 끄면 안 되어서, 여유 메모리 68% 를 보고 시험용 설정 `SIM_BOOT_ALWAYS_ON` 으로 지나갔다. 최소 메모리 검사는 그대로 뒀다.
- 내가 띄운 것은 다 껐고, 복제본과 relay worktree 도 지웠다. 코드 수정 · push 0.

## 미검증
- `ds wing on` 명령 그대로 켜기(Kyu 의 Wing 이 떠 있음).
- 진짜 폰에서 tailnet 주소로 열기.
- 진짜 결제사 열쇠를 넣은 서버.
- #991 이 없는 storeport 와의 조합(코어 시험으로만 봤다).

## 범용 5항
1~4 해당 없음(건드리지 않음) · 5 통과(코어에 앱 이름 · 경로가 늘지 않음).

## 이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
