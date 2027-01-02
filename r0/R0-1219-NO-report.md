R0-1219-NO · fork #380 APPROVE · blocker 0 nit 3 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 2bcbba25adf0aa4d9a2f9b0c7a16da34e9f586fa

## 쉬운 말 결론
1. 정말 된다. 손님 정보 없이 판 새 주문에는 어디에도 배달되지 않는 주소가 들어가고, 옛 주소의 주문도 전처럼 "손님 없음"으로 보인다.
2. 안전하다. 포인트와 금액은 서버가 전화번호로 정하고 이 주소를 보지 않는다. 옛 주문과 옛 손님 줄을 고치는 코드도 없다.
3. 머지해도 된다. 새 앱을 내보낼 때는 태블릿을 모두 같이 올린다(아래 nit 2).

- **Kyu 확인 항목**: POS — 새 빌드 뒤 손님 없이 하나 팔고, 관리 화면 주문의 Customer 칸이 `noreply+pos-guest@pos.invalid` 인지 본다.
- 리뷰 주소: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/380#pullrequestreview-6586912502 (리포 이름과 380 번을 올리기 전 · 뒤에 확인). 같은 계정이라 COMMENT 로 올렸고 첫 줄이 `판정: APPROVE` 다.

## blocker 여섯
| | 결과 |
|---|---|
| ① check:pr | 종료 0 · PASS 5 FAIL 0 (아래 블록) |
| ② 읽는 곳 여섯 | 표시하는 다섯은 옛 · 새 주소를 둘 다 알아본다. 찾고 만드는 곳은 새 주소만 쓴다(맞음). 일곱째 없음 |
| ③ 공용 손님 줄 | 있으면 다시 안 만든다. 두 태블릿이 동시에 만들면 한쪽의 누름 한 번이 실패하고, 다시 누르면 된다. 결제는 막히지 않는다 |
| ④ storeport `89354f17` | 이 글자로 갈리는 실행 코드 0. 포인트와 번호 상태는 전화번호로 정한다. 분석 화면에는 손님을 세는 칸이 없다 |
| ⑤ 옛 빌드와 섞임 | 돈 · 포인트는 안 틀어진다. 표시와 버튼 하나가 달라진다(nit 2) |
| ⑥ 옛 줄 고치기 | 없음 |

## nit 3
1. 동시에 만들 때 "New order" 는 안내 없이 실패한다(전부터 있던 성질). 만들기가 실패하면 한 번 더 찾는 몇 줄을 리뷰에 적었다.
2. 옛 빌드 태블릿에서 새 주소의 결제 끝난 주문을 열면 Phone entry 버튼이 사라지고, Link customer 가 "이미 연결됨"이라고 잘못 경고한다. Replace 를 누르면 연결은 된다. PR 본문에 한 줄 더하기를 권함.
3. PR 본문에 check:pr 요약 블록이 없다.

## check:pr 요약 블록
```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/master 충돌 없음 · 최신 상태
  PASS: lint
  PASS: typecheck (변경 파일 오류 없음 · 기존 15건은 무시)
  PASS: 단위 테스트
```

## 실측
| 명령 | 종료 | 합계 |
|---|---|---|
| `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 npm run check:pr` 1번째 | 1 | lint 오류 1 · 단위 1864 통과 |
| `npm ci --prefer-offline` | 0 | 리뷰 폴더에 `expo-speech` 가 안 깔려 있었다 |
| `check:pr` 2번째 | 1 | 같은 lint 오류 1(eslint 캐시의 옛 결과) |
| `npx eslint --no-cache components/broadcast/speech.ts` | 0 | 오류 0 |
| `check:pr` 3번째(eslint 캐시를 치운 뒤) | 0 | lint 오류 0 · 단위 126파일 1864 통과 |
| `npx expo export -p web` | 0 | 시험용 웹 빌드 |
| `PW_PORT=4391 npx playwright test --workers=1`(관련 4파일) | 0 | 11 통과 |
| `gh pr checks 380` | - | 실패 0(통과 8 · 건너뜀 3) |

- 작업 지시가 check:pr 를 두고 엇갈린다(blocker ① 은 "네가 돌려", 부하 줄은 "돌리지 않고"). 이 리뷰를 콕 집은 ① 을 따랐다.
- 진짜 AI · 결제 · 메시지 0. 브라우저 시험은 가짜 서버로 돌렸다. 코드 수정 · push 없음. 상시 설계심은 건드리지 않았다.
- 미검증: iPad 실기 · 운영 DB · 두 태블릿 동시 만들기와 옛 빌드 섞임의 실제 재현(코드로만 확인).

## 범용 5항
다섯 모두 해당 없음. intake · 레인 · whereOf · 단계 사진 · `sim/**` 을 건드리지 않은 PR 이다.

## 이연 순증감
+1 (새로 미룬 것 1: nit 1 의 동시 만들기 − 끝낸 것 0)
