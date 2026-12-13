M0-1213-V(리뷰) · storeport #578 · APPROVE · blocker 0 · nit 1

## 쉬운 말 결론
- 클라우드 검사는 하루 8건에서 멈추고, 어제 끝난 검사는 오늘 몫을 먹지 않습니다.
- 사용 건수를 못 읽으면 iMac 으로 가고, 클라우드 검사가 실패하면 머지는 막힙니다. 고칠 것은 시험 1건 보강뿐입니다(머지를 막지 않음).

판정 코멘트: https://github.com/CuriocityDevAi/storeport/pull/578#issuecomment-7669489637 (head `dad5cec`)

## 1번 표 (가짜 실행 목록 · TZ 3종 결과 동일)
| 경우 | 센 건수 | 배차 |
|---|---|---|
| 오늘 0 / 7 | 0 / 7 | 클라우드 |
| 오늘 8 / 9 | 8 / 9 | iMac + 대기 |
| 어제 22시 시작 · 어제 끝 8건 | 0 | 클라우드 |
| 오늘 7 + 어제 23:50 생성 · 잡 23:50 · 00:10 끝 | 7 (어제 몫) | 클라우드 |
| 오늘 7 + 어제 23:50 생성 · 잡 00:01 | 8 (오늘 몫) | iMac |
| 오늘 7 + 안 끝난 어제 실행 (잡 어제 / 잡 오늘) | 7 / 8 | 클라우드 / iMac |
| 오늘 7 + 어제 실행이 예약만 함 | 8 | iMac |
| 오늘 7 + 어제 만든 실행 오늘 재실행 | 8 | iMac |
| 오늘 7 + 그저께 만든 실행 오늘 재실행 | 7 (안 셈 · PR 에 적힌 한계) | 클라우드 |
| 실행 목록 · 잡 목록 API 실패 | - | iMac (`cloud_api_fail`) |
| 짝 리포 7+7 | 14 | iMac |

## 2~5번
- 시간대: "오늘"은 WIB 0시 하나입니다. TZ=UTC · Asia/Jakarta · America/New_York 에서 같은 결과입니다. 실제 API 에서 `heavy-cloud` 잡 `created_at` 은 배차 뒤에 찍힙니다.
- #575 판단 표: `route-heavy.test.sh` 35/35, `route-heavy.sh --test` 10/10. 관문 step 은 success 만 rc=0, failure·cancelled·skipped·빈 값은 rc=1. `ci.yml` 변경은 주석뿐입니다.
- actionlint 1.7.12: `-shellcheck ""` 만 주면 self-hosted 라벨 경고로 rc=1, 라벨 경고를 제외하면 rc=0. PR 의 actionlint 체크는 SUCCESS.
- 실제 API 읽기 전용 배차 판단(줄 길이만 가짜 2): `cloud_today=5 quota=8` → ubuntu-latest, rc 정상.

## 돈 한 줄
35분 × $0.006 = $0.21 → 보통(15분) 8건 $0.72 · 최악 8건 $1.68 · 나쁜 경우 9건 $1.89, 코드와 일치합니다(등록된 light 러너 2대).

## nit
- `route-heavy.test.sh`: 조회 시작일을 `YESTERDAY_WIB` → `TODAY_WIB` 로 되돌려도 35/35 통과합니다. 이번에 막은 자정 길을 지키는 시험이 없습니다(가짜 `gh` 가 `created=` 필터를 무시).

## 증거
- 모의 실행 스크립트: `/private/tmp/claude-501/s/995517406923/scratchpad/h/sim.py` (임시 폴더라 지워질 수 있음).
- 코드 · 리포 설정 · CI 실행은 바꾸지 않았습니다. PR 코멘트 1개만 남겼습니다.

## 미검증
- 실제 자정 경계와 어제 실행의 실제 재실행 (가짜 입력 시험만).
- "Re-run failed jobs" 로 복사된 잡이 새 `created_at` 을 받는지. 받는다면 더 세는 쪽입니다.
- 짝 리포 합산의 실제 API 호출.
- 리뷰 시점에 PR 의 `heavy-cloud` 체크는 아직 도는 중이었습니다.

이연 순증감: +1 (nit 1건 새로 남김 − 끝낸 것 0)
