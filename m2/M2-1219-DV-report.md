M2-1219-DV · relay #418 APPROVE · blocker 0 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head ddbf4e0d9b69b54b58e9a2ca36c44b4d6c2bd8df

**쉬운 말 결론**
1. 된다. Kyu 가 터미널이나 텔레그램에서 켜면 진짜 AI, 허브가 Wing 을 켜면 가짜 AI 다. 지어낸 열쇠로 직접 켜 봤다.
2. Kyu 가 켜 둔 Wing 에 허브가 `ds wing on` 을 해도 그대로 진짜다. 다만 허브가 `ds on`(전부 켜기)을 하면 Kyu 의 Wing 이 내려간다. 전부터 그랬고 이 PR 이 만든 것은 아니다.
3. 머지해도 된다. 허브와 Kyu 가 1초 안에 같이 켜면 가짜로 끝날 때가 있는데, 한 번 더 켜면 진짜가 된다.

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/418#pullrequestreview-6501063185 (리포 · 번호를 올리기 전후로 확인. 같은 계정이라 COMMENT 리뷰, 본문 첫 줄 `판정: APPROVE`)
- Kyu 확인 항목: 설계심 — 머지되고 Air 사본이 새 버전이 된 뒤 텔레그램에서 `ds wing on` → `ds wing status` 에 "허브가 켬 · 가짜 AI" 줄이 **없으면** Kyu 가 켠 것으로 친 것이다.

## R0 가 정할 것
일감의 blocker 정의에 "Kyu 가 켜 둔 것을 허브가 내림"이 있고, 허브의 `ds on` 이 글자 그대로 여기에 걸린다. main 에도 있던 동작이고 이 PR 이 그 줄을 건드리지 않아 nit 3 으로 두었다. 이것도 이 PR 에서 막으려면 CHANGES 로 바꾸면 된다. 넣을 줄은 리뷰에 있다(돌려 보지 않음).

## 직접 돌린 켜는 길
진짜 `ds.sh` → 진짜 `sim-up.mjs` → 지어낸 앱 · 지어낸 열쇠 파일.

| 경우 | 결과 |
| --- | --- |
| 허브 4가지(`ds wing on` · `ds app on` · `ds.sh tg` · ssh 를 건너온 표시) | 가짜 |
| 터미널 · 텔레그램 | 진짜 |
| 허브가 켜 둔 것 위에 Kyu | 내리고 진짜로 다시 뜸 |
| Kyu 가 켜 둔 것 위에 허브 `on` 4가지(ds · app · tg · sim-up 바로) | 같은 서버 · 진짜 그대로 |
| Kyu 가 켜 둔 Wing 위에 허브 `ds anchor on` | 거절(종료 5) · 그대로 |
| Kyu 가 켜 둔 Wing 위에 허브 `ds on` | 내려감 (nit 3) |
| 허브가 켜는 중(2초 뒤)에 Kyu | 진짜 |
| Kyu 가 켜는 중(0.4초 · 2초 뒤)에 허브 | 진짜 |
| 1초 안에 같이 켬 | 가짜로 끝날 때가 있음 (nit 1) |

## nit
1. **1초 안에 같이 켜기**: 허브가 터미널 길로 켠 뒤 0.2 ~ 0.8초에 Kyu 가 켜면 8번 중 7번 가짜로 끝났다. Kyu 에게는 "못 켰음"이 간다. 둘 다 텔레그램 길로 동시에 켠 한 번은 "이미 켜는 중"이라고 답하고 가짜로 떴다. 다시 켜 본 5번은 모두 진짜. 고칠 한 줄을 리뷰에 적었다(돌려 보지 않음).
2. **상담봇 관리자**: 허브가 켜도 열쇠 자리가 넘어간다(코드로만 봄 · main 도 같음). 화면의 스위치를 켜야 진짜를 부르므로 켜는 것만으로 돈이 나가지는 않는다. storeport #768 의 F3b 가 고칠 파일이다. PR 표의 "허브 `ds <앱> on` → 가짜"는 이 앱에는 맞지 않는다.
3. **허브의 `ds on` 이 Kyu 의 Wing 을 내림**: 위 "R0 가 정할 것".

## 증거
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| `node --test` 겹침 시험(내가 쓴 임시 파일) 2벌 | 0 · 0 | 겹침 18 + 12 경우, Kyu 가 켜 둔 것 1묶음. 결과는 위 표(어설션 없이 끝 상태를 찍어 읽음) |
| `node --test sim/core/boot/__tests__/sim-up.test.mjs` 1번째 | 1 | 21/22 |
| 같은 것, 겹침 시험 없이 다시 | 0 | 22/22 |
| `node --test scripts/__tests__/ds-app-tg.test.mjs` | 0 | 11/11 |
| `node --test scripts/__tests__/cmds.test.mjs` | 0 | 25/25 |
| `node --test scripts/__tests__/ds-units.test.mjs` | 0 | 10/10 |
| `node --test scripts/__tests__/ds.test.mjs` | 0 | 26/26 |
| `bash scripts/sim-charter-check.sh --mode report` | 안 적음 | 36 (PR 본문이 적은 main 값과 같음. main 은 따로 안 돌림) |

- 1번째 빨강은 `EADDRINUSE`. 내가 여러 시험을 겹쳐 돌려 무작위 포트가 부딪힌 것으로 본다.
- 전체 단위 시험은 이 맥에서 돌리지 않았다. 같은 head 의 CI 기록: 시험 861 · 문제 0. `sim-e2e` 는 CI 에서 건너뜀.
- 이 맥의 텔레그램 세션과 tmux 공통 환경에 허브 표시 0개.
- **미검증**: 진짜 두 맥 사이의 ssh, 진짜 Wing 서버와 진짜 텔레그램 봇으로 켜 보기.
- 진짜 AI · 결제 · 메시지 호출 0 · 진짜 열쇠 파일 읽기 0 · Air 상시 서버 켜고 끈 것 0 · 실채널 쓰기 0 · PR 가지 push 0.
- 내 워크트리는 지웠고, 남은 설계심 프로세스 0.

## 범용 5항
1 ~ 4 해당 없음(intake · 화면 · whereOf · 단계 사진을 건드리지 않음). 5 통과(헌장 합계 36).

## 이연 순증감
새로 미룬 것 2(nit 1 · nit 3) − 끝낸 것 0 = **+2** (nit 2 는 전에 미룬 것이라 세지 않음)
