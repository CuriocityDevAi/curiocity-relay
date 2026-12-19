M1-1219-D · relay #367 · head 3ed605c667a01d95cabf2445980a9f15a3eafc51 · 경보 문구 9개 · CI 3/3 초록

**쉬운 말 결론**
1. iMac 이 "이상 있음"이라고 적으면 이제 tower 문제 칸에 까닭이 한 줄로 뜬다. 예: "iMac 청소가 75시간 밀림", "iMac 남은 자리 12GB".
2. iMac 을 죽은 것으로 세지는 않는다. 일감 배차는 그대로다.
3. "청소 밀림" 줄은 #361 도 머지되고 iMac 에서 pull 까지 해야 실제로 나온다. 자리 부족 같은 나머지 까닭은 이 PR 만 머지되면 보인다.

막힌 것: 없음.

## 바뀐 것
| 파일 | 내용 |
|---|---|
| `scripts/tower.mjs` | `computeImacHbAlerts` 가 `health` · `reasons` 도 읽음 · 버전 1.58 → 1.59 |
| `scripts/test/ci-watch-w121.test.mjs` | 시험 5 → 13개 |

- `warn` 은 노랑, 그 밖은 빨강. 까닭이 여럿이면 한 줄에 ` · ` 로 잇는다.
- 모르는 까닭은 원문 그대로. `health` 칸이 없으면 경보 없음.
- heartbeat 가 낡았으면 "끊김" 줄이 먼저, 까닭 줄에는 "(끊기기 전 마지막 보고)" 를 붙인다.

## 경보 문구 9개
청소가 N시간 밀림 · 남은 자리 NGB · 시험 폴더 남은 자리 NGB · 남은 메모리 N% · 러너 4개 중 N개만 켜짐 · GitHub 응답이 느림(N초) · 러너 수를 못 셈 · 인터넷 속도를 못 잼 · 원격 접속(tailscale) 상태를 못 읽음

## 화면 (임시 사본 저장소 + 가짜 imac.json)
```
■  iMac 청소가 75시간 밀림                        iMac CI   지금   오케
■  iMac 남은 자리 12GB · 청소가 75시간 밀림       iMac CI   지금   오케
```
칸 사이 공백만 줄였다. 실제 iMac 값은 지금 `ok` 라 줄이 안 뜬다.

## 선택지
- (a) 까닭마다 한 줄 / (b) 까닭을 모아 한 줄
- 채택: (b)
- 이유: 티켓이 "경보 한 줄로" 이고, 기계 한 대가 문제 칸을 여러 줄 차지하지 않는다.

## 실행한 명령
| 명령 | 결과 |
|---|---|
| `node --test scripts/test/ci-watch-w121.test.mjs` | 13/13 · 종료 0 |
| `scripts/test` 전체 + tower · 알림 시험 | 1215 중 1202 통과 · 13 실패 · 종료 1 |
| 실패가 난 파일 6개를 바탕 main 에서도 실행 | 실패 목록이 같음(이번 변경 탓 아님) |
| `node scripts/tower.mjs --once --live --width=120` (가짜 값 2가지) | 두 번 다 경보 줄 나옴 |
| `gh pr checks` (head 3ed605c66) | charter · dup-gate · sim-unit 초록 |

- relay CI 는 tower 시험을 돌리지 않는다. 위 시험은 로컬 결과다.

## 알아둘 것
- 화면 표시만 한다. Mac 알림 팝업은 정해진 종류만 보내며 이 경보는 거기 없다. 원하면 `scripts/watch/alert-notify.mjs` 를 고치는 별도 일감이 필요하다.
- **미검증**: 진짜 iMac 이 `warn` · `bad` 를 적었을 때의 화면 · 웹 tower 화면(같은 경보 목록을 읽는 것은 코드로만 확인).

## 이연 순증감
- **−1** = 새로 미룬 것 0 − 끝낸 미룬 것 1 (M3-1219-C 의 "tower 에 health 경고 표시")
- 실채널 쓰기 0 · iMac 접속 0 · 머지 안 함
