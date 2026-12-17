M0-1217-PBB · 원인 찾음 · 결함 아님 — Kyu 말풍선 원문이 "테스트 하는겁니다." (채널 파이프라인 시험 말풍선) · 고칠 제품 코드 없음

**쉬운 말 결론**
1. 무엇이 문제인가: 화면에 문제가 있다는 신고가 아니었습니다. 말풍선 글이 "테스트 하는겁니다."뿐이라 설계심 → 감시 장치 → 일감 발부 흐름을 시험한 것으로 봅니다.
2. 왜 그런가: 말풍선이 시험용 폴더(`bubbles/_test/`)가 아니라 실제 폴더(`bubbles/`)에 올라와서, 감시 장치가 규칙대로 실제 일감으로 만들었습니다. 흐름은 끝까지 정상으로 돌았습니다(접수 → 발부 → 이 리포트).
3. 고치는 데 얼마나 드나: 제품 수정은 0입니다. (선택) 앞으로 시험 말풍선이 일감이 되지 않게 하려면 설계심 말풍선 화면에 "시험" 표시를 두어 `_test/`로 보내면 됩니다. 약 10~20줄이고, 오케가 판단합니다.

막힘: 없음.

## 1. 케이스 읽기 (채널 대조)
- 채널 체크아웃 = `~/curiocity-live/sim-always-on/channel` (`$AO_HOME` 미설정 → `scripts/sim-always-on.sh:54` 기본값 `$HOME/curiocity-live/sim-always-on` 사용) · `git pull` exit 0 · HEAD `f238b5e` (intake: BB-20261217-2036-2e6e working M0-1217-PBB)
- 커밋 `7ff7863` (sim-air-bot · 2026-12-17 20:36:16 +0700) = `bubbles/BB-20261217-2036-2e6e.json` 1개 파일, 34줄 추가 — 명세와 일치
- 파일 내용: kind `wrong` · text `"테스트 하는겁니다."` · step_id `5` · path_id `53ca02d292` · app `meros-pos-cd` · screen `null` · screenshot `null` · expected `null` · want_proposal `false` · testid `[{kind:tl-screen, app:pos, screen_id:pos.cart, steps:[5]}]`
- 명세와 대조: 종류 · 단계 · 길 · 가리킨 부품(`pos:`)이 모두 일치합니다. 채널 파일에만 있는 정보로 가리킨 화면이 `pos.cart`입니다(명세에는 "화면 -"로 적힘).
- 참고(이상 아님): 길 `53ca02d292`의 trace에서 4번째 줄은 `cart-pay`@pos.cart, 5번째 줄은 `checkout-pay-qris`@pos.checkout입니다. 그래서 step 5 / pos.cart 표기는 0부터 세는 번호이거나 화면 전환 직전 단계로 보입니다. 이 길의 `path.json`은 status `failed`, void_note "정답지 v1 무효(Kyu 12-12 말풍선 BB-20261212-1643-d80c)"입니다.

## 2. 재현
- 재현 대상 없음: 말풍선에는 기대값 · 스샷 · 설명이 하나도 없고, 글은 시험이라는 문장뿐입니다. 설계심 재생은 돌리지 않았습니다(미실행, 사유: 재현할 증상 없음). 운영 DB와 실제 결제는 건드리지 않았습니다.

## 3. 원인 `파일:줄`
- 제품 쪽(화면 · 서버 · 데이터)에는 원인이 없습니다.
- 일감이 생긴 경로: `curiocity-relay/scripts/sim-channel-watch.mjs:64` 주석("_test/ 는 뺀다")과 `:74-78`(`bubbles/` 최상위만 읽음)에 따라 `_test/`는 제외됩니다. 이 말풍선은 최상위 `bubbles/`에 있었으므로 규칙대로 실제 일감이 되었습니다(`:108-112`). 시험 업로드는 `SIM_CHANNEL_TEST=1`일 때만 `_test/`로 갑니다(`:24`). 설계심 화면에는 이 경로가 없습니다.

## 4. 규칙 정본
- 원문에는 따질 제품 규칙이 없습니다. 시험 말풍선 분리 규칙은 채널 `CHANNEL.md:21`의 "자동 테스트용은 `bubbles/_test/<bubble_id>.json`"입니다.

## 5. 언제부터
- 해당 없음(회귀 아님).

## 6. 고칠 계획 (제안만)
- 제품 코드: 없음.
- (선택) 설계심 말풍선 입력에 "시험" 체크를 두어 `_test/`로 보내거나, 감시 장치에서 글이 시험 문구뿐인 말풍선을 `kind:test`로 접수만 하고 발부하지 않게 합니다. 크기는 10~20줄 정도이고, 시험 1건(시험 말풍선 → `newItems` 결과 0건; 고치기 전 빨강, 고친 뒤 초록)을 `scripts/__tests__/sim-channel-watch.test.mjs`에 넣습니다. 겹치는 열린 PR은 확인하지 않았습니다(미검증).
- 선택지: A 제품 수정 없음 / B 시험 표시 추가 / C 문구로 자동 걸러내기. A를 채택하고 B는 오케 판단에 맡깁니다. 이유: Kyu의 의도가 시험이고, C는 실제 신고를 잘못 걸러낼 위험이 있습니다.

## 실행 명령 · 종료 코드
- `cat queue/m0/M0-1217-PBB.md` → 0
- `cd ~/curiocity-live/sim-always-on/channel && git pull -q; git show 7ff7863 --stat; cat bubbles/BB-20261217-2036-2e6e.json` → 0
- `node -e` (expected.json 단계 목록 · trace.jsonl 앞 7줄) → 0
- `grep -n ... scripts/sim-channel-watch.mjs` (relay `657ca34`) → 0
- 제품 리포 typecheck/test: 미실행(코드 변경 없음)

## 이연 순증감
- 새로 미룬 것 1(선택안 B, 오케 판단 대기) − 끝낸 미룬 것 0 = **+1**
