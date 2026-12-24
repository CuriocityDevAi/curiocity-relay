R0-1219-FB · relay #415 · 러너 기기 확인

**쉬운 말 결론**
1. 허브를 맡지 않는 맥(맥북 · 새 Mac mini)에서 러너가 켜지면 일감을 하나도 집지 않고, 까닭을 한 번만 남기고 끝난다. Air 와 iMac 이 집는 일감은 지금과 같다.
2. PR #415 는 CI 초록이고 머지하지 않았다. 머지하면 Air 러너가 하던 일감을 끝낸 뒤 스스로 다시 뜨므로, Kyu 가 깬 뒤에 머지한다.
3. 맥북의 옛 러너는 새 코드를 받기 전까지 한 번 더 일감을 집을 수 있다. 확실히 막으려면 맥북에서 한 번: `bash ~/projects/curiocity-relay/scripts/hub-runner-uninstall.sh`

## 못 막는 것 · 미검증
- 옛 러너(v8.11.14 이하)는 상태 보고에 기기 이름을 안 남긴다. 그래서 새 Air 러너도 "맥북의 옛 러너가 같이 살아 있음"은 알아보지 못한다. 두 쪽 다 v8.11.15 이상이어야 알아본다.
- Air 의 컴퓨터 이름(`AIR-M1`)을 바꾸면 다음 기동 때 Air 러너가 멈춘다. 푸는 한 줄은 docs/hub-runner.md 마지막 절에 있다.
- 미검증: 실제 맥북 · iMac · Mac mini 에서의 실행(이름을 흉내 낸 샌드박스로만 확인) · 텔레그램 실제 발송 · 실제 launchd 가 되살리는 상황(같은 러너를 2번 연속 실행해 대신 확인).

## 한 일
- 큐가 적은 `scripts/hub-runner.mjs` 는 "사용 안 함" 파일이라 실제 러너 `scripts/hub-runner-v8.11.mjs` 를 고쳤다(v8.11.15). 새 파일은 `scripts/lib/machine-guard.mjs`. 그 밖에 `device-config.mjs` 한 줄, 시험 3개 파일, `docs/hub-runner.md` 한 절.
- REQ 1: Air 가 아니고 `device` + `hubs_only` 가 없으면 relay 에 무엇이든 쓰기 전에 끝난다(종료 코드 0).
- REQ 2: 켜질 때, 같은 기기 이름(`device`)을 쓰는 다른 맥의 5분 안 신호가 있으면 겹치는 허브만 집지 않는다. 신호가 5분 끊기면 저절로 이어받는다.
- REQ 3: 이미 있는 `sendTelegram` 만 쓴다. 그 맥에 설정 파일이 있을 때만 나간다.
- REQ 4: 아래 시험. 상태 보고 `state.json` 에 `machine` 필드 하나가 늘어나는 것이 유일한 차이.
- REQ 5: preflight 37개를 전부 돌려 PR 에 붙였다.

## 선택지 (REQ 2)
- A: 다른 기기 신호면 무조건 보류 / B: `device` 이름이 같은 다른 맥만 보류.
- 채택: B.
- 이유: A 로 만들었더니 기존 시험에서 iMac 신호 때문에 Air 가 r0 를 멈췄다(REQ 4 위반). 이름이 다른 기기끼리는 예약 커밋(`shared_hubs`)이 이미 막는다.

## 내기 전에
- 기기 이름을 못 읽을 때 Air 가 멈추지 않는지: 이름을 비운 샌드박스 러너가 "기기 이름을 못 읽음 · 막지 않고 시작"을 남기고 일감 1건을 done 으로 끝냈다. `scutil` 이 실패하고 hostname 이 공유기 이름으로 바뀐 경우도 시작한다(함수 시험).

## 증거
| 무엇 | 결과 |
| --- | --- |
| `node --test` hub-runner-device + hub-runner-symlink-main | 23 통과 · 0 실패 · exit 0 |
| `node --test` 나머지 러너 시험 | 300 통과 · 4 실패 · exit 1. 4건은 바탕 커밋 bde7d22 에서도 똑같이 실패(usage-limit fixture 3 · runner-alerts 1) |
| preflight 자기 갱신 목록 전부 | 37개 중 37개 exit 0 (임시 HOME + 로컬 bare 저장소) |
| 맥북 흉내 러너 2번 실행 | 첫 번째 로그 1줄 · 두 번째 0줄 · 원격 ref 변화 0 · 일감 0 |
| 이 Air 의 실제 이름 · 실제 신호로 판정(읽기만) | `AIR-M1` → 시작 · 전 허브 · 겹침 없음 |
| `sim-charter-check --mode report` | 합계 36 (sim/ 은 안 건드림) |
| PR CI | charter · dup-gate · sim-unit 통과 |
| 원격 커밋 | `git ls-remote` = 내 HEAD = d0207175c1 |

도는 Air 러너(pid 72838)는 끄거나 다시 띄우지 않았다. 범용 5항: 1~4 해당 없음(intake · 화면 · whereOf · 단계 사진을 안 건드림), 5 새 앱 이름 · 경로 없음.

## 다음 일감으로
- main 에 이미 있던 빨간 시험 4건(`hub-runner-usage-limit` 3 · `runner-alerts` 1). CI 가 이 시험들을 돌리지 않아 드러나지 않았다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
