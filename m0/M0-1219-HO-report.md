M0-1219-HO · storeport #964 APPROVE · blocker 0 nit 3 · 본 head 2e3ae71a5cd34193d9f0520880c92d6b750a00fd

**쉬운 말 결론**
1. 정말 되나: 계산과 시험으로는 된다. 상담봇 시험이 도는 PR 은 이제 무거운 러너 줄에 서서 한 번에 하나씩 돈다. 실제 CI 에서 줄 서는 모습은 아직 못 봤다(미검증).
2. 안전한가: 다른 CI 를 취소하지 않고, 서로 기다리다 멈추는 고리도 없다. 상담봇과 무관한 가벼운 PR 은 전과 똑같다. 대신 묶음을 잇달아 올리면 실행 하나마다 최대 약 15분 더 기다린다.
3. 머지해도 되나: 된다. 머지 뒤 첫 묶음에서 `heavy-mac-cd` 의 러너 이름만 한 번 보면 된다.

**Kyu 확인 항목**: 도구 (손님 화면 변화 없음)

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/964#pullrequestreview-6532124685 (`storeport/pull/964` 확인함)
- 같은 계정이라 COMMENT 리뷰로 올렸고, 본문 첫 줄이 `판정: APPROVE` 다.
- head 는 시작할 때와 올리기 직전에 확인했고 같았다.

## 막는 것 네 가지
| 볼 것 | 결과 |
|---|---|
| 다른 run 을 취소함 | 없음 (`concurrency` 그대로) |
| 서로 기다리다 멈춤 | 없음 (cd 는 pos 조각을 기다리지 않음) |
| main 뒤에서 몇 시간 더 밀림 | 새로 생기지 않음 (pos 조각이 전에도 같은 줄에서 기다림 · 느는 것은 cd 약 15분) |
| 가벼운 변경까지 무거운 줄 | 없음 |

## 경우마다 가는 러너 (모의 계산)
| 경우 | 전 | 뒤 |
|---|---|---|
| 보통 PR · 상담봇 무관 | 가벼운 | 가벼운 |
| PR · 상담봇 변경(묶음) | 가벼운 | **무거운** |
| PR · 손님 화면 변경 | 무거운 | 무거운 |
| main push · 억지 실행 | 무거운 | 무거운 |
| 클라우드 배차(관문만) | 가벼운 | 가벼운 |
| 실패만 다시 돌리기(상담봇 PR) | 가벼운 | **무거운** |
| iMac 꺼짐 넘김 | 클라우드 | 클라우드 |
| iMac 꺼짐 넘김 · 하루 한도 초과 | 무거운 | 무거운 |

## 기다림 (어림)
| 경우 | 전 | 뒤 |
|---|---|---|
| 혼자 | 약 70분 | 약 77분 |
| main 하나가 막 시작함 | 약 2시간 25분 | 약 2시간 35분 |
| 앞에 둘 + 클라우드 하루 한도까지 다 씀 | 약 3시간 35분 | 약 3시간 50분 |

## 돌린 것
| 명령 | 종료 | 합계 |
|---|---|---|
| `actionlint -shellcheck "" .github/workflows/*.yml` (1.7.12) | 0 | 오류 0 |
| `node --test .github/scripts/careagent-filter.test.mjs` | 0 | 5/5 |
| `bash .github/scripts/cd-runner.sh --test` | 0 | 11/11 |
| `bash .github/scripts/heavy-split.test.sh` | 0 | 58/58 |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 134/134 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| 옛 `cd-runner.sh` 로 되돌린 뒤 새 시험 | 1 (기대대로 빨강) | 4/5 |
| `ci.yml` 의 `CAREAGENT_BOT` 줄을 뺀 뒤 새 시험 | 1 (기대대로 빨강) | 4/5 |

- 시험은 임시 폴더의 복사본에서 돌렸다. PR 가지에 push 하지 않았고 코드도 고치지 않았다.
- 진짜 AI · 결제 · 메시지 0. 바깥 호출은 GitHub 조회 · 리뷰 올리기 · actionlint 내려받기뿐이다.
- 상담봇 시험 자체와 타입 검사 · lint 는 돌리지 않았다(바뀐 파일 3개가 모두 `.github/` 안).

## nit 3 (막지 않음 · 자세한 것은 PR 리뷰)
1. `careagent_bot` 필터에 `cd-runner.sh` 가 없어, 그 파일만 고친 PR 에서는 새 시험이 돌지 않는다.
2. 무거운 줄에 선 cd 도 줄 길이에 들어가, 뒤 PR 이 클라우드로 갈 때가 조금 늘 수 있다. 하루 한도 8건은 그대로다.
3. 본문의 "4 ~ 8분 느려짐"은 묶음 하나만 돌 때의 값이다.

## 미검증
- 실제 배차. #964 의 base 가 main 이 아니라 `ci.yml` 이 돌지 않는다. 다음 묶음 PR 에서 `heavy-mac-cd` 가 `ci-box-storeport-heavy-imac` 에서 도는지 보면 된다. M3-1219-DA 가 이미 미룬 항목이라 새로 세지 않았다.

이연 순증감: 0 (새로 미룬 것 0 · 끝낸 미룬 것 0)
