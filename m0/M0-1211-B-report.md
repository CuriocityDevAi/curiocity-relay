M0-1211-B · 5경우 5/5 통과 · MBP 넘김 기본 off · PR #550

## 결과
- PR: https://github.com/CuriocityDevAi/storeport/pull/550 (커밋 7879fe0 · 머지 안 함)
- 이제 iMac 이 바빠도 heavy 테스트는 iMac 차례를 기다림. 꺼진 MBP 로 가지 않음.
- 변경: `route-heavy.sh` · 새 `route-heavy.test.sh` · `ci.yml` route 잡 env 1줄

## 5경우 (가짜 gh · 넘김 on)
| 경우 | 배차 | 판정 |
|---|---|---|
| MBP offline | cloud (한도 초과 시 iMac) | PASS |
| MBP 등록 해제 | cloud (한도 초과 시 iMac) | PASS |
| 러너 API 실패 | iMac | PASS |
| iMac 한가 | iMac | PASS |
| iMac 바쁨 · MBP online | MBP | PASS |

- 기본값(off) 추가 4경우도 전부 iMac · 합계 9/9. 같은 테스트를 수정 전 스크립트에 돌리면 2/9.
- 기존 `--test` 10/10 · `check:pr` PASS=5 FAIL=0
- 실 CI: route 가 `→ iMac (MBP fallback off)` · heavy-mac-pos/cd 둘 다 iMac 에서 success · PR 체크 전부 pass (heavy-cloud 는 skip)
- 미검증: actionlint·shellcheck 로컬 실행(미설치 · CI actionlint 는 pass) · MBP 종료 명령

## Kyu 가 알 것
- 기본 off 에서는 cloud 넘김도 꺼짐. iMac 이 밀리면 대기만 함. cloud 를 되살리려면 후속 티켓 필요.
- 넘김을 on 해도 실 CI 의 `GITHUB_TOKEN` 은 러너 목록 API 권한이 없어 MBP 로 안 갈 것으로 봄(미검증 · 안전 방향).

## 남은 일 (Kyu)
1. #550 머지
2. MBP 에서 러너 4개 종료 (초안 · 미검증 · 잡이 안 도는 때):
```bash
for p in ~/Library/LaunchAgents/actions.runner.CuriocityDevAi-*.plist; do launchctl unload -w "$p" && echo "off: ${p##*/}"; done
for r in storeport agilo-medusa-pos-fork; do gh api repos/CuriocityDevAi/$r/actions/runners --jq '.runners[]|"\(.name) \(.status)"'; done
```
- 확인함: 4개 러너(storeport 2 · fork 2)는 현재 online. 워크플로가 쓰는 공용 라벨은 iMac 러너에도 있고, fork 배차 스크립트는 MBP 전용 라벨을 쓰지 않음.
- 종료 후 light 러너는 리포당 1개라 대기가 늘 수 있음.

## 이연 순증감
- 원장(EPIC-STATE) 변경 0 · 해소: M2-1211-D "미커버 라벨 1" (머지 시)
- 원장 미등재 후속 후보 +2: cloud 넘김 분리 · `ci.yml` 의 옛 설명("iMac → MBP → cloud") 정리
