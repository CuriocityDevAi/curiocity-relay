M3-1219-FP · storeport #1116 APPROVE · blocker 0 nit 2 · 본 head 57194cf8ac68a5652ba9c9a0c49ecdaff014f22e (+ relay #455 APPROVE · blocker 0 nit 0 · 본 head 1ad002b0501134e6a19ad5e37b8c6ae142d65d4a)

## 쉬운 말 결론
1. 정말 된다: 진짜 주문 서버를 임시로 띄워 사람이 켠 것처럼 돌리니 가게 이름과 두 매장 주소가 비공개 설정의 값으로 바뀌었다.
2. 안전하다: 공개 저장소에 이 PR 이 더한 실제 값은 0 이고, 허브나 CI 가 켜면 전과 똑같이 시험 값이다. 운영 서버의 설정은 바꾸지 않는다.
3. 머지해도 된다. 단, storeport #1116 의 CI 셋(heavy-mac-cd · pos-shard 둘)이 아직 대기 중이라 초록을 보고 합친다.

Kyu 확인 항목: 도구 — 두 PR 이 합쳐진 뒤 시험 서버를 껐다 켜면 켜기 글에 "가게 설정: 실림" 이 나온다.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/storeport/pull/1116#pullrequestreview-6586593612
- https://github.com/CuriocityDevAi/curiocity-relay/pull/455#pullrequestreview-6586593912
- 같은 계정이라 승인 단추가 막혀, 둘 다 첫 줄이 `판정: APPROVE` 인 COMMENT 리뷰다.
- 지시문 끝의 "storeport #455" 는 relay #455 로 보고 그쪽에 올렸다.

## blocker 로 볼 것 여섯
| # | 본 것 | 결과 |
| --: | --- | --- |
| 1 | 공개 저장소에 실제 값 | 더한 줄 · 시험의 기대값 · 커밋 글 · PR 본문에서 0건. 켠 사람에게 보이는 줄은 실림 / 안 실림과 까닭뿐. 가게 이름은 그 컴퓨터의 이번 실행 폴더 기록에만 남고 끄면 지워진다 |
| 2 | 설정을 읽는 길 | 없거나 깨지면 시험 값으로 뜨고 쓰기 0. 허브 · CI · 시험 포트로 켜면 파일의 자리를 안 넘긴다 |
| 3 | 12곳의 표 | 코드와 맞다. 빠진 칸은 못 찾음. Admin 의 'Default Store' 는 **들어간다**(가게 이름으로 바뀜). 'Default Sales Channel' 은 **안 들어간다**(그대로) |
| 4 | 로고와 이름 | 같은 칸은 아니다. 로고는 그림 파일, 이름은 설정. 사람이 켜면 둘이 같은 가게로 맞는다 |
| 5 | 운영 서버 | `setup-wing.ts` 는 선택 칸의 타입 둘만 늘었고 쓰는 코드가 없다. 넣는 스크립트는 이 컴퓨터의 서버가 아니면 멈춘다 |
| 6 | 진짜 주문 서버 | 임시 DB · 빈 포트로 돌림. 허브 쪽 바뀐 것 0 · 깨진 설정 바뀐 것 0 · 사람 쪽 실림 · 두 번 돌려도 같음 |

6번의 주문 서버는 이미 구워 둔 ad42d5f 것이다. 이 head 와의 차이는 매장 문의 코드와 이 PR 의 파일뿐이고, 스크립트와 설정은 이 head 의 것을 썼다.

## nit 2 (storeport)
1. 되돌리기가 실패하면 일부만 바뀐 채 "안 실림" 이라고 말한다(고칠 줄은 리뷰에 적음).
2. 첫 설정의 검사가 새 칸을 아직 보지 않는다. 그 칸을 쓰는 일감에서 같이 넣으면 된다.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --: | --- |
| `node --test` shop-settings · wing-ask · one-shop-adapter (relay) | 0 | 39/39 |
| `node --test setup-shop.test.mjs` | 0 | 3/3 |
| `jest --runInBand setup-wing.unit.spec.ts` | 0 | 16/16 |
| commerce-core `tsc --noEmit` | 0 | 오류 0 |
| `sim-charter-check.sh --mode report` (relay #455) | - | 합계 36 |
| 진짜 주문 서버 걷기(migrate → seed → setup-backend → shop 단계) | 0 | 위 6번 |

시험 합계 58/58. 진짜 AI · 결제 · 메시지 0. 주문 서버의 바깥 연결은 막아 두었고 막힌 기록도 없었다.

## 미검증
- 브라우저로 본 화면(탭 제목 · 저장 그림 · 픽업 매장): 코드로만 확인.
- `ds wing on` 으로 처음부터 끝까지 켜기: Kyu 의 시험 서버를 켜고 끄지 않는 규칙이라 안 했다.
- 상담봇의 답 · lint · 대기 중인 CI 셋.

코드 수정 0 · PR 가지에 push 0.
이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
