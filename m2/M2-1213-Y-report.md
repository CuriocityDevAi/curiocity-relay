M2-1213-Y · 완료 · storeport PR #578 (head dad5cec) · 머지 안 함 · R0 리뷰와 CI 초록 대기

## 쉬운 말 결론
1. 클라우드 검사 하루 한도를 10건에서 8건으로 낮췄습니다. 하루 보통 약 $0.72, 최악 $1.68 입니다.
2. 자정에 PR 이 몰리면 한도를 넘던 길도 닫았습니다. 겹치는 나쁜 경우는 9건 · $1.89 입니다(값만 낮췄다면 12건 · $2.52).
3. 그저께보다 오래된 검사를 사람이 "Re-run all jobs" 로 다시 돌리면 그건 여전히 한도에 안 잡힙니다(누를 때마다 최대 $0.21).

## 바꾼 줄 (전 → 후)
| 파일 | 전 | 후 |
| --- | --- | --- |
| route-heavy.sh | `QUOTA=$((10 + EXTRA))` | `CLOUD_DAILY_LIMIT=8` · `QUOTA=$((CLOUD_DAILY_LIMIT + EXTRA))` |
| route-heavy.sh 실행 목록 | `created>=오늘` | `created>=어제` 이고 (안 끝남 또는 `updated_at >= 오늘 WIB 0시`) |
| route-heavy.sh 잡 세기 | `select(.conclusion != "skipped")` | `select(.conclusion != "skipped" and .created_at >= $since)` |
| ci.yml 주석 2줄 | "10건" | 숫자 없이 `CLOUD_DAILY_LIMIT` 참조 |
| docs/ci-heavy-job.md | 10건 · $0.9 · $2.1 | 8건 · 아래 돈 표 (커밋 훅의 prettier 가 표 정렬도 바꿈) |
| 시험 | 10 고정 | 스크립트의 `CLOUD_DAILY_LIMIT` 을 읽음 · 날짜 경계 2건 추가 · `--test` 도 같은 값 |

다음에 값을 바꿀 때 코드는 `CLOUD_DAILY_LIMIT` 한 줄만 고치면 됩니다(문서의 금액 표는 따로). relay `ci/cloud-quota` 의 extra 방식은 그대로입니다.

## 돈 표 (한 건 최대 35분 × $0.006 = $0.21)
| 하루 | 건수 | 금액 |
| --- | --- | --- |
| 보통 (한 건 15분) | 8 | 약 $0.72 |
| 최악 (전부 35분) | 8 | $1.68 |
| 나쁜 경우: 가벼운 러너 2대가 같은 건수를 읽음 | 9 | $1.89 |
| 표 밖: 그저께 이전 실행 "Re-run all jobs" | 누를 때마다 +1 | +$0.21 |

발부서의 "나쁜 경우 약 $2.3"(11건)은 자정 +3 만 더한 값입니다. R0 계산(8 + 러너 1 + 자정 3)대로면 값만 바꿨을 때 12건 · $2.52 였습니다.

## 선택
- 선택지: (A) 값만 변경 / (B) 값 변경 + 날짜 기준을 heavy-cloud 잡 생성 시각으로 통일.
- 채택: B.
- 이유: 몇 줄로 자정 +3 이 닫히고, 오늘 안 바뀐 실행은 잡 목록을 안 읽어 API 호출이 거의 늘지 않습니다.

## 실측 증거
| 명령 | 결과 |
| --- | --- |
| `bash .github/scripts/route-heavy.test.sh` | 35/35 |
| `bash .github/scripts/route-heavy.sh --test` | 10/10 |
| 새 시험 → 옛 날짜 로직(한도만 8) | 33/35 (날짜 경계 2건 실패 = 의도) |
| actionlint 1.7.12 `-shellcheck ""` | 종료 코드 0 |
| 실제 API 읽기 전용 배차 판단 (줄 길이만 가짜 2) | `cloud_today=4 quota=8` → ubuntu-latest |
| `pnpm run check:pr` | PASS 5 · FAIL 0 (lint · typecheck · 시험은 바뀐 패키지 없어 스킵) |
| PR #578 CI | 16:0x WIB 에 `route` 등 5개 QUEUED 확인 (결과는 안 기다림) |

리포 설정 변경 없음 · CI 취소/재실행 없음 · 제품 코드 0줄.

## 미검증
- 실제 자정 경계와 어제 실행 재실행(가짜 입력 시험만).
- 짝 리포 합산의 실제 API 호출(가짜 값 시험만). `gh variable list` 의 리포 변수에 `PARTNER_REPO` 가 보이지 않았습니다. 조직 변수나 실제 실행 로그는 확인하지 않았으니, 합산이 실제로 켜져 있는지는 미확인입니다.
- R0 nit 2~4 는 한도를 넘기는 길이 아니고 이번 범위 밖이라 손대지 않았습니다.

이연 순증감: −1 (새로 미룸 0 · 끝냄 1 = 자정 걸친 실행이 한도에 안 잡히던 것)
