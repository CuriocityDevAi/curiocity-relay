M3-1219-FI · fork #376 APPROVE · blocker 0 nit 5 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 571b44a15153a6db17f35b099c8ed5ec381fe75a

**쉬운 말 결론**
1. 됩니다. 태블릿이 주문 서버의 문의를 받고, 맡고, 돌려놓습니다. 두 태블릿이 동시에 누르면 하나만 맡고, 진 쪽에는 맡은 사람의 이름이 약 5초 보입니다. 브라우저와 가짜 서버로 본 것이고, 실제 태블릿에서는 안 해 봤습니다.
2. 안전합니다. 처음 값은 꺼짐이고 그때 서버를 부르는 횟수는 0입니다. 인터넷이 끊기거나 느리거나 로그인이 풀려도 담은 상품은 그대로이고 결제 화면으로 넘어갑니다. Kyu 가 써 보던 미리보기도 전과 같습니다.
3. 머지해도 됩니다(Kyu 의 단추). 다만 진짜로 켜도 **손님의 대화 창은 아직 안 열립니다**. 상담함의 주소를 앱에 넣는 일이 남았습니다.

## Kyu 확인 (POS)
새 화면 둘입니다. 사진은 PR 안에 있습니다.
- **Settings 의 "Use real customer inquiries" 스위치**: [사진](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/571b44a15153a6db17f35b099c8ed5ec381fe75a/docs/M1-1219-KB/5-settings.png). 계획서 12절에 없는 새 스위치입니다. 서버가 아직 꺼져 있으면 아래에 "Waiting for the store server. Nothing rings until the broadcast is turned on there." 가 보입니다.
- **상세의 [Give it back]**: [사진](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/571b44a15153a6db17f35b099c8ed5ec381fe75a/docs/M1-1219-KB/4-give-it-back.png). 계획서 12절과 같습니다. 내가 맡은 줄에만 나옵니다.
- **고를 것 하나**: 남이 맡았을 때의 줄이 계획서 그림과 다릅니다. 그림은 "Rani is on it · phone" 과 손님 끝 네 자리, 화면은 "Rani is handling it" 뿐입니다([사진](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/blob/571b44a15153a6db17f35b099c8ed5ec381fe75a/docs/M1-1219-KB/3-taken-by-phone.png)).

## 리뷰 주소
- https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/376#pullrequestreview-6584188009 (`agilo-medusa-pos-fork/pull/376` 확인함)
- 같은 계정이라 승인 단추가 막혀 COMMENT 로 올렸습니다. 첫 줄은 `판정: APPROVE` 입니다. 올린 뒤 사람 이름 하나를 잘못 적은 것을 고쳤습니다.

## 실측
| 명령 | 결과 |
| --- | --- |
| `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1 npm run check:pr` | 종료 0 · PASS 5 FAIL 0 · 124 파일 · 1806 통과 · 6 expected fail · 3 todo |
| `playwright` 새 걷기 `m1-1219-kb-real-doors` | 종료 0 · 6/6 |
| `playwright` 미리보기 걷기 `m0-1219-ja` · `m1-1219-jv` | 종료 0 · 46/46 |
| `playwright` 내가 만든 탐침(커밋 안 함) | 종료 0 · 5/5 |
| CI (같은 head) | 돌아간 검사 모두 통과 · sim-replay 와 heavy-cloud 는 건너뜀 |

탐침 5: 꺼짐일 때 부름 0 · 태블릿만 켜면 12초에 부름 1 · 동시에 눌러 200 하나와 409 하나(대화 창이 열리는 경우와 안 열리는 경우 둘) · 답이 안 와도 54ms 에 결제 화면으로 넘어감.

- 진짜 AI · 결제 · 메시지 · 주문 서버 · 상담함 부름 0. 모두 가로챈 가짜입니다.
- 🔴 "시험은 한 번에 하나만" 과 다르게 한 것: 마지막 걷기 3묶음(미리보기 둘 · 탐침 하나)은 워커 하나씩으로 **같이** 돌렸습니다. 시작 전 부하는 8코어에 5.65, 끝난 뒤 2.98 이었습니다. vitest 와 그 앞의 걷기는 하나씩 돌렸습니다.
- check:pr 는 발부 안에서 "돌려라" 와 "돌리지 않는다" 가 엇갈려, 막는 것 ⑧ 과 CLAUDE.md 대로 돌렸습니다.

## 어긋남 6 을 다음 일감으로
- **켜기 전에 꼭**: 상담함의 주소. 앱 빌드에 넣거나 서버가 알려 줍니다. 이때 미리보기의 가짜 주소도 같이 고쳐야 합니다. 안 고치면 미리보기의 대화 창이 안 열립니다(코드로 읽음).
- **서버 · 약속, 급하지 않음**: 켜졌는지 묻는 길 · 약속의 문 목록에 돌려놓기 더하기 · 이름 없는 계정의 이름 맞추기.
- **고칠 것 없음**: 해결 문(봇이 정함) · 요약의 동사와 언어(앱에서 맞춤).

## nit 5
1. "남이 맡음" 줄이 계획서 그림과 다름.
2. 상담함 주소를 넣으면 미리보기의 대화 창이 막힘.
3. 진짜 스위치가 "Store broadcast (preview)" 제목 아래에 있음.
4. 서버가 403 · 404 로 답해도 "Can't reach the store server" 로 나옴.
5. 오래 끊겨도 스피커가 초록 그대로임.

## 미검증
실제 iPad · 안드로이드 · 진짜 주문 서버 · 진짜 상담함 · 결제를 끝까지 마치는 것(결제 화면으로 넘어가는 것까지만 봄).

범용 5항: 해당 없음 5. POS 앱만 고쳤고 intake · 레인 · `sim/**` · 템플릿을 건드리지 않았습니다.

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0. 상담함 주소와 끊김 표시는 M1-1219-KB 가 이미 셌음)

코드 수정 · push · 머지 없음. 시험용 worktree 는 지웠습니다.
