M0-1219-DN · relay #415 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head d0207175c199fbac65a3a9cf79e5e2a89fb5b610

**쉬운 말 결론**
1. 정말 되나: 된다. 설정 없는 맥북 · Mac mini 흉내에서는 러너가 켜져도 일감을 하나도 집지 않고 끝났다.
2. 전과 똑같은가: Air 는 다섯 허브, iMac 은 r0 를 전과 같이 집는다. 이름을 못 읽어도 Air 는 멈추지 않는다. 다만 Air 의 이름이 재기동 사이에 바뀌면 최대 5분 쉬었다가 저절로 이어 간다(지금 이 Air 는 해당 없음).
3. 머지해도 되나: 된다. Kyu 가 깬 뒤에 한다(머지하면 Air 러너가 하던 일을 끝내고 스스로 다시 뜬다).

**Kyu 확인 항목**: 러너 — 머지 뒤 Air 러너 버전이 v8.11.15 로 바뀌고 일감을 계속 집는지.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/415#pullrequestreview-6499332671 (`curiocity-relay/pull/415` 확인). 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`.
- head 는 시작할 때와 올리기 직전 모두 같은 sha.

## 다섯 경우 (임시 HOME · 로컬 bare 저장소 · 가짜 claude/gh · 허브마다 일감 1건)
| 경우 | 설정 | 끝낸 허브 | exit |
| --- | --- | --- | --- |
| Air | 없음 | m0 m1 m2 m3 r0 | 0 |
| Air | hubs_except r0 | m0 m1 m2 m3 | 0 |
| iMac | device=imac · hubs_only r0 | r0 | 0 |
| 맥북 | 없음 | 0 | 0 |
| Mac mini | 없음 | 0 | 0 |
| Mac mini | device=mini · hubs_only m3 | m3 | 0 |
| 이름 못 읽음 | 없음 | m0 m1 m2 m3 r0 | 0 |
| 이름 바꾼 Air + 문서의 푸는 한 줄 | 문서 값 | m0 m1 m2 m3 r0 | 0 |

## 시험
| 명령 | 결과 |
| --- | --- |
| `node --check` + preflight 목록 전부 | exit 0 · 37개 중 37개 exit 0 |
| `node --test` PR 이 건드린 시험 3파일 | 38 통과 · 0 실패 · exit 0 |
| `node --test` 나머지 러너 시험 | 298 통과 · 4 실패 · exit 1. 바탕 bde7d223 에서도 같은 4건(usage-limit fixture 3 · runner-alerts 1) |
| `node --test` 위 다섯 경우 + 이름 바뀜 탐침(직접 씀) | 9 통과 · 0 실패 · exit 0 |
| `sim-charter-check.sh --mode report` | 합계 36 |

첫 실행은 내 셸 명령 실수로 시험이 하나도 안 돌아(exit 127) 다시 돌렸다. 표는 다시 돌린 결과다.

## nit
1. 재기동 전후로 Air 이름이 다르게 읽히면(`AIR-M1` → `AIR-M1.local` · `AIR-M1 (2)` 등) 5분 안의 자기 신호를 다른 맥으로 보고 다섯 허브를 모두 보류한다. 재현했다. 마지막 신호에서 5분 뒤 저절로 풀린다. 이 Air 는 ComputerName 과 hostname 이 모두 `AIR-M1` 이라 `scutil` 이 실패해도 걸리지 않아 blocker 로 보지 않았다. 고치는 두 줄을 리뷰에 적었고, 복사본에서 바로 집는 것과 기기 시험 20건 통과를 확인했다.
2. 막힌 Air 를 푸는 한 줄은 문서에 있다(docs/hub-runner.md 485행). 이 PR 의 코드를 되돌리는 명령은 새 절에 없고 앞 절의 M2-1217-I 예시를 바꿔 써야 한다.

## 안전
- 도는 러너(pid 72838) · `~/.hub-runner/bin` · tmux 세션 목록은 시험 전후 같음. `machine-refused.txt` 안 생김. 러너가 평소 하는 기록 외에 내가 바꾼 것 없음.
- 시험에서 진짜 AI · 결제 · 메시지 호출 0. 코드 수정 · 가지 push 0. 리뷰용 워크트리 2개는 지웠다.

## 미검증
- 실제 맥북 · iMac · Mac mini 에서의 실행, 실제 launchd 재기동, 텔레그램 발송.
- iMac 의 실제 설정 파일. 지금 origin 에 `runner-status-imac` 브랜치가 없어 iMac 러너가 도는지도 확인하지 못했다. 설정 파일이 없으면 이 PR 뒤로 iMac 러너는 멈춘다(의도된 동작).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
