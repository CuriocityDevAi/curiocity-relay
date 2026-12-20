M0-1220-A · storeport #653 · head 982758dc1e4699283828efec4d53c89dff9460d3 · 시험 113/113 · CI

쉬운 말 결론:
1. 감사가 맞았다. 12-19 #622 의 "main 초록" 은 통합 시험 없이 4.1분 검사만 한 것이었다(로그 확인).
2. 이제 main 은 바로 앞 커밋이 아니라 **마지막 큰 초록부터** 바뀐 파일을 본다. 그 사이 서버 파일이 하나라도 바뀌었거나 기준을 못 찾으면 통합 시험이 돈다.
3. 옛 짧은 초록은 세지 않는다. 머지 뒤 첫 main 큰 시험은 전부 돌고, 그 초록이 첫 기준이 된다. PR 실행은 그대로다. 머지는 안 했다.

## 배경 확인 (REQ 1)
| 감사 내용 | 확인 |
|---|---|
| 12-19 17:10Z 큰 시험 19.5분째 취소 | 맞음 · run 50515256090(#619 · 6b488cb · 17:08Z 시작) heavy-mac-pos 19.4분 cancelled · 통합 시험 도는 중이었음. 그 앞 #620 실행(50512121455)도 28.7분에 취소 |
| #622 초록 4.2분 = 통합 시험 건너뜀 | 맞음 · run 50518491231(9012583) 로그 `commerce_core: false` · 단위 시험 96묶음만 · 견준 범위 `6b488cb..main` |
| 통합 시험까지 끝난 마지막 main = 12-18 15:07Z(89901d9) | 맞음 · run 50067175133 2회차 · 41.5분. 그 뒤 9012583 까지 서버 쪽 파일 15개 바뀜 |
| `_main_green_age` · `_main_watch` 가 통합 시험 여부를 안 봄 | 맞음(코드) |
| force_main_heavy 는 맨 앞 커밋 하나만 견줌 | **일부 다름** · paths-filter 코드는 "마지막 커밋" 을 보지만, 얕은 체크아웃에서는 그 커밋이 모든 파일 추가로 보여 전부 돌 수 있다(로컬 재현). main 억지 실행 기록이 0건이라 실제 로그로는 못 봄. 고친 뒤에는 push 와 같은 기준을 쓴다 |

## 무엇을 바꿨나
- PR: https://github.com/CuriocityDevAi/storeport/pull/653 · 가지 `M0-1220-A` · 워크트리 ~/curiocity-live/storeport-wts/M0-1220-A
- 파일 3개: `.github/workflows/ci.yml`(changes-filter 만) · `.github/scripts/route-heavy.sh` · `.github/scripts/route-heavy.test.sh`
- changes-filter 에 main 전용 단계 `Pick main heavy base` → `route-heavy.sh --main-base` 가 마지막 초록 커밋을 찾아 paths-filter 의 `base` 로 넘긴다. 못 찾음 · API 실패 · 커밋을 못 받음 = heavy 가 보는 네 값 모두 true.
- 첫 기준(REQ 3): 날짜나 커밋 번호를 박지 않았다. 이 단계의 success 기록이 있는 실행만 초록으로 센다. 옛 실행에는 그 기록이 없어 저절로 빠진다. 12시간 양보와 6시간 감시도 같은 기준이다.
- 억지 실행의 초록도 기준과 12시간 계산에 들어간다(전에는 push 만 셈).
- PR(REQ 4): 새 단계는 skipped 이고 필터 값이 그대로 나간다. 잡 · 러너 · 필수 검사 이름은 같다. 달라진 것은 건너뛴 단계 한 줄과 changes-filter 토큰의 `actions: read`(읽기) 권한이다.

## 선택지 · 채택 · 이유
- (A) changes-filter 단계 성공을 표식으로 (B) 걸린 시간으로 짐작 (C) heavy-steps 에 표식
- **A** 채택
- B 는 러너 빠르기에 흔들리고 C 는 금지 파일이다

## 늘어나는 양 (REQ 5 · 어림)
- 12-19 기록: **+1회 · iMac 약 +40분**(#622 실행이 큰 시험이 됨). 12-17 기록: 2회가 더 큰 시험이 되지만 둘 다 다음 머지에 끊겼을 것이다.
- main 큰 시험은 클라우드로 가지 않아 돈은 그대로다. 12시간 · 6시간 · 한도 · 러너 설정은 안 바꿨다.
- 남는 위험: 첫 새 초록이 나올 때까지 main 은 PR 에 양보하지 않는다. 머지가 40분보다 촘촘하면 서로 취소돼 첫 초록이 늦어질 수 있다(`cancel-in-progress` 는 범위 밖이라 그대로).

## 실제로 친 명령 · 종료 코드
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.test.sh` | 0 | 113/113 (원래 92 + 새 21) |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 20/20 |
| 같은 시험을 고치기 전 route-heavy.sh · ci.yml 로 | 1 | 93/113 · "앞 커밋 취소 + 문서 커밋 → 돈다" 가 통합=false 로 실패 |
| 표식 검사를 뺀 사본으로 | 1 | 109/113 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| `bash .github/scripts/ci-summary.test.sh` | 0 | PASS=14 FAIL=0 |
| actionlint 1.7.12 `-shellcheck "" .github/workflows/*.yml` | 0 | 오류 0 |
| `bash scripts/precheck.sh` | 0 | PASS=5 FAIL=0 (앱 변경이 없어 lint · typecheck · 단위 시험은 스킵) |
| 실 API 읽기만 `route-heavy.sh --main-base` | 0 | `base=` · "새 규칙 heavy 초록 없음 — 시험을 전부 돌린다" |
| 실 API 읽기만 · 표식 이름만 기존 단계로 바꾼 사본 | 0 | `base=9012583…` (기록 읽기와 커밋 찾기가 실제로 동작) |
| 실 API 읽기만 `DRY_RUN=true route-heavy.sh --main-watch` | 0 | `main_watch=none reason=young_23m` |

실행 로그(고친 뒤 · 발췌):
```
| main-base · 앞 커밋(서버) heavy 취소 + 이번은 문서뿐 → 돈다 | 통합=true 견줌=2d6ac94 | 통합=true 견줌=2d6ac94 | PASS |
| main-base · 마지막 초록 뒤 문서만 둘 → 안 돈다 | 통합=false 견줌=59699e6 | 통합=false 견줌=59699e6 | PASS |
| main-base · 기준 초록 없음 → 전부 | 통합=true 견줌=all | 통합=true 견줌=all | PASS |
| main-base · 표식 없는 옛 초록뿐 → 전부 | 통합=true 견줌=all | 통합=true 견줌=all | PASS |
| main-base · API 실패 → 전부 | 통합=true 견줌=all | 통합=true 견줌=all | PASS |
결과: 113 통과 / 113 전체
```
고치기 전:
```
| main-base · 앞 커밋(서버) heavy 취소 + 이번은 문서뿐 → 돈다 | 통합=true 견줌=dfbfd59 | 통합=false 견줌=5585aa8 | FAIL |
결과: 93 통과 / 113 전체
```

## PR CI (작성 시점 · run 50582955409)
- 통과: changes-filter(새 단계 = skipped 확인) · actionlint · check
- 대기: route · markers-and-forbidden. heavy-mac-pos/cd 는 그 뒤에 뜬다. 초록을 기다리지 않고 끝냈다.

## 미검증
- main 에서의 실제 동작. 머지 뒤 볼 명령:
  `gh run list -R CuriocityDevAi/storeport -w ci.yml -b main -L 5` → 첫 실행 요약에 "main heavy 기준 없음 … 전부 돌린다" · heavy-mac-pos 약 40분
- 워크플로 토큰으로 기준 커밋을 받아 오는 것(로컬 git 저장소로만 시험)

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
