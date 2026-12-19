R0-1219-R · relay #372 APPROVE · blocker 0 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 8d1bcb62b8000dfafabeeaf763d958ed0ef54ad5

## 쉬운 말 결론
1. **정말 되나**: 된다. [다시]를 눌렀는데 POS 가 또 못 떠도 안내와 [다시]가 매번 나오고, 앱이 뜨면 안내는 사라진다. 두 브라우저에서 확인했다.
2. **안전한가**: 안전하다. 흰 화면의 원인 고침은 그대로이고(5번씩 눌러 모두 정상), 손님 화면에 영향이 없고, 기존 시험도 모두 초록이다.
3. **머지해도 되나**: 된다. 진짜 Safari 는 아직 안 돌려 봤으니 머지 뒤 Kyu 실기가 필요하다.

Kyu 확인 항목: 설계심을 새로 띄운 뒤 Safari 에서 [버리기] → 상품 담기 → Add to cart 를 눌러도 POS 칸이 하얘지지 않음.

리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/372#pullrequestreview-6425465983
(올리기 전 리포와 번호, 올린 뒤 주소 확인함 · 같은 계정이라 승인이 막혀 COMMENT 로 올림 · 첫 줄 `판정: APPROVE`)

## REQ 대조
1. **지난 blocker**: 풀림. 시작 오류 · 서버 안 받음에서 [다시] 3번 이어 누르기 × 두 레인 × 두 브라우저 × 3회, 매번 안내가 나왔다.
2. **원인 쪽**: [버리기] → 담기 5회, 두 브라우저 모두 5/5 담김 · 기록 길이 늘 3 · POS 는 늘 `/sell`.
3. **안내가 사라지나 · 다른 레인**: 응답을 20초 늦추면 약 15초에 안내가 나오고, 약 21초에 앱이 뜨자 저절로 사라졌다. 손님 화면은 다시 뜨지 않았다. 멈춘 채 [버리기]를 눌러도 안내가 안 남는다.
4. **시험**: 아래 표. 흔들리는 시험은 nit 4.
5. **범용 5항**: 1 intake 해당 없음 · 2 레인 수 통과 · 3 whereOf 해당 없음 · 4 단계 사진 해당 없음 · 5 앱 이름 통과.

## nit
1. 화면 명세는 "주소를 못 열면 1.5초"인데, 연결을 끊은 시험에서 WebKit 은 약 15초 걸렸다(Chromium 약 2초). 첫 진입이면 그동안 빈 칸으로 보인다.
2. 첫 진입부터 못 뜨는 경우는 잘 되지만 리포에 시험이 없다.
3. 시작 오류가 감시보다 먼저 나면 오류 글 대신 "앱이 아무것도 그리지 않아요"가 나온다(작업자도 적음).
4. 흔들리는 sim-unit 은 `serve-approval-script.test.mjs` 의 "어긋나면 승인 자체가 실패하고 …" 이다. 이 시험이 `sim/verify/approved/` 의 파일 수를 세는 동안, 같이 도는 `serve-approval-token.test.mjs` 가 같은 폴더에 파일을 쓰고 안 지운다(5 대 4). 코드와 남은 파일을 본 결론이고 빨강을 다시 일으키지는 않았다. 이 PR 탓이 아니다.

## 실측 (POS b3ad5a9 · 새 DB · own-stack)
앞 세 줄은 `FORK_SHA=b3ad5a9 npx playwright test -c scripts/__tests__/sim-app-reset` 뒤에 붙인 것이다.

| 명령 | 종료 · 합계 |
|---|---|
| `--project webkit --repeat-each 3` | 0 · 27 passed |
| `--project chromium -g '기록 ·\|멈춤 ·' --repeat-each 3` | 0 · 27 passed |
| `--project chromium --grep-invert '기록 ·\|멈춤 ·'` | 0 · 7 passed |
| 1회용 시험 3개 × 두 브라우저(리포에 안 남김) | 0 · 6 passed |
| 견본 앱(sample-toy) 19초 · 두 브라우저(1회용 스크립트) | 0 · 잘못 덮임 0 · 가로 스크롤 0 |
| `cd sim && npm run test:unit` | 0 · 620개 · 문제 0 (바닥 620) |
| `bash scripts/sim-charter-check.sh --mode report` | head 36 = main 36 (main 7588b85f2) |
| `git merge-tree --write-tree origin/main HEAD` | 0 · 충돌 없음 |
| CI | sim-unit · charter · dup-gate 초록 · sim-e2e 꺼져 있어 건너뜀 |

## 미검증
진짜 Safari · 한 칸 더 감기는 까닭 · 옛 주문 번호가 남은 상황 · `sim-flow` 전체

## 뒷정리
내 시험 서버 · 포트 · DB · 임시 폴더 · 워크트리가 남지 않은 것을 확인했다. 8392 · 8394 는 12-17 · 12-18 부터 떠 있던 다른 서버라 두었다. 코드 수정 · 실채널 쓰기 0.

이연 순증감: 0 (새로 미룸 0 / 끝낸 것 0 · 흔들리는 sim-unit 은 M2-1219-G 가 이미 셈)
