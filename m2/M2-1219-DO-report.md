M2-1219-DO · relay #416 APPROVE · blocker 0 nit 4 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head bc1e818ff536c37017bd943d40e8eb98da52d0b5

**쉬운 말 결론**
1. 정말 되나: 된다. 지어낸 열쇠 파일로 직접 켜 보니, 사람이 `ds wing on`(터미널 · 텔레그램)으로 켜면 진짜 AI, 걷기 시험 · CI 는 가짜 AI 였다. 진짜 AI 의 답은 아직 아무도 받아 보지 않았다(호출 0).
2. 안전한가: 안전하다. 열쇠 파일이 없거나 권한이 틀려도 Wing 띄우기는 멈추지 않고, 열쇠 글자는 기록에 남지 않았다. 기존 시험 242개도 모두 초록이다.
3. 머지해도 되나: 된다. #416 만 머지하면 되고 #414 는 따로 머지하지 않는다.

- **Kyu 확인 항목 (설계심):** 머지되고 Air 에 반영된 뒤 `ds wing on` → 터미널에서 `ds app wing status` 에 `상담창 AI: 진짜 (한 달 3달러까지)` 가 보이는지. `가짜` 나 `알 수 없음` 이면 열쇠 파일이 없거나 권한이 틀린 것이다.
- PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/416#pullrequestreview-6499523962 (리포 · 번호를 올리기 전과 뒤에 확인 · 같은 계정이라 COMMENT, 첫 줄 `판정: APPROVE`)

## [REQ] 1 · 켜는 길 (직접 켬)
진짜 Wing 레시피의 열쇠 묶음 · `by_hand` · `capture` 에 지어낸 서버를 붙이고, 임시 HOME · 빈 포트 · 지어낸 600 파일로 켰다.

| 켜는 길 | 결과 |
| --- | --- |
| 사람: 터미널 `ds.sh wing on` | 진짜 |
| 사람: 텔레그램 `ds.sh tg` · `cmds.sh tg` 에 `ds wing on` | 진짜 (텔레그램도 사람으로 본다) |
| 사람: `sim-up.mjs wing on` | 진짜 |
| 걷기: `SIM_UP_PORT` (바깥에 `SIM_BOOT_BY_HAND=1` 이 있어도) | 가짜 |
| CI: `sim-up.mjs` · `ds.sh` | 가짜 |
| 허브가 `sim-up.mjs` 를 바로 | 가짜 |
| `run.mjs --recipe` 를 바로 | 가짜 |
| 재생기 `bootBackends` 에 바깥의 `1` | 레시피는 빈 값을 받음 (이 함수만 불러 확인) |
| 허브가 `ds.sh wing on` | 진짜 (PR 에 적힌 남은 것 · nit 1) |

## [REQ] 2 · 남의 열쇠 자리 (사본을 일부러 깸)
안 깬 사본은 초록, 깬 것 넷은 모두 빨강(종료 코드 1)이었다.
- 새 앱이 상담봇 관리자의 열쇠 자리를 적음
- 허락 표에 앱을 하나 더함
- Wing 의 열쇠 묶음을 늘 넘기게 바꿈
- 걷기 도구의 "사람이 켠 벌은 안 걷는다"를 지움

## [REQ] 3 · 열쇠 파일 상태 (진짜 상담봇 · storeport `a4991c87` · 글은 안 보냄)
| 열쇠 파일 | 결과 |
| --- | --- |
| 600 · 걷기 | `가짜 (열쇠 없음…)` |
| 600 · 사람 | `진짜 (한 달 3달러까지)` |
| 없음 · 사람 | `가짜 (…파일이 없다)` · 상담봇은 뜸 |
| 644 · 사람 | 상담봇이 까닭을 말하고 멈춤 → 빈 자리가 404 로 답함 → 띄우기는 Wing 단계로 감 (Wing 은 묻기 칸 없이) |

네 경우 모두 기록에 열쇠 글자 0 · AI 를 부른 줄 0. 상담봇 단계까지만 띄웠고 Wing 화면은 띄우지 않았다.

## [REQ] 4 · 지킨 것
진짜 열쇠 파일은 열거나 찾지 않았다. Air 의 설계심 · 실채널 · 러너 폴더의 파일은 건드리지 않았다. 진짜 AI · WhatsApp · 결제 호출 0. PR 가지에 push 하지 않았다.

## nit 4 (머지를 막지 않음)
1. 허브가 `ds.sh wing on` 을 치면 진짜 AI 로 뜬다. 걷기 도구는 그 벌을 걷지 않고 한 달 3달러 한도가 있어 막지 않았다.
2. 권한이 틀리면 답 글이 `상담창 AI: 알 수 없음` 뿐이고, 까닭은 상담봇 기록에만 있다.
3. 텔레그램으로 켜면 답에 AI 줄이 없다. 터미널에서 봐야 한다.
4. "아닌 표시가 없으면 사람"으로 본다. 표시 없이 켜는 새 예약 작업이 생기면 진짜 AI 가 붙는다. 지금 저장소에는 그런 길을 찾지 못했다.

## 범용 5항
1 intake · 2 레인 수 · 3 whereOf · 4 단계 사진 = 해당 없음(건드리지 않음). 5 앱 이름 · 경로 = 통과(합계 36 = main 36).

## 돌린 명령과 결과
| 명령 | 결과 |
| --- | --- |
| `node --test` boot 3개 파일 + `sim/verify/wing-ask.test.mjs` | 54 통과 · 종료 0 |
| `node --test sim/core/walk/__tests__/*.test.mjs` | 20 통과 · 종료 0 |
| `node --test sim/core/replay/__tests__/*.test.mjs` (파일마다) | 74 통과 · 종료 0 |
| `node --test` one-shop-adapter · one-shop-walks · store-seed | 24 통과 · 종료 0 |
| `node --test scripts/__tests__/ds*.test.mjs` | 70 통과 (44 + `ds.test.mjs` 26) |
| `bash scripts/sim-charter-check.sh --mode report` | 합계 36 · 종료 0 (main 도 36) |
| CI (`gh pr checks 416`) | sim-unit · charter · dup-gate · toy replay · result 통과, sim-e2e 건너뜀 |

- 합계 **242 통과 · 실패 0 · 건너뜀 0**.
- `ds.test.mjs` 는 첫 판에 내가 건 110초 제한에 걸려 멈췄다(종료 124). 제한을 늘려 다시 돌려 26개 통과 · 종료 0.
- 직접 만든 확인 스크립트와 기록: `/private/tmp/claude-501/s/339450843553/scratchpad/` 의 `paths/paths.mjs` · `paths/bot.mjs` · `paths/bb.mjs` · `mut/*.txt` · `t1.txt` · `walk.txt` · `ds2.txt` (임시 폴더라 지워질 수 있다).

## 미검증
Wing 화면까지 띄운 `8-ask` 걷기 · Air 에서 `ds wing on` · 진짜 AI 의 답.

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0. nit 1 은 M0-1219-DM 이 이미 다음 일감으로 적었다)
