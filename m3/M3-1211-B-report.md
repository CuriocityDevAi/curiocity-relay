M3-1211-B · 포크 e2e 성공 · 러너=ci-box-fork-heavy-imac · 소요 4분 · MBP 없이 전 job 커버 예

## 실서버 e2e
- run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/48795594984
- 트리거: workflow_dispatch · ref=master(84e3a7e) · storeport_sha 미지정(미러 062e467 = storeport main HEAD 확인)
- 러너: ci-box-fork-heavy-imac (머신 IMAC-M1) · 대기 약 5초
- 결과: success · 8 passed · 1 skipped · job 3분 46초 (13:47:57 → 13:51:43 UTC)
- skipped 1건: `sequential.spec.ts` 3-5 연속 주문. 코드에 `test.fixme` 로 걸린 기존 항목(설계 승인 대기 주석)
- 직전 e2e run 은 2026-12-07 10:31 UTC (약 99시간 전)

## light 레인 확인
- run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/48796300864
- workflow-lint(actionlint) dispatch · success · ci-box-fork-light-imac · 27초

## runs-on 라벨 표 (모두 self-hosted)
| 워크플로 | job | 라벨 | 집는 온라인 러너 | 확인 방식 |
|---|---|---|---|---|
| e2e-cd-pos | e2e | curiocity-mac-fork | ci-box-fork-heavy-imac | 실행 |
| CI | playwright | curiocity-mac-fork (route 출력) | ci-box-fork-heavy-imac | 라벨 대조 |
| ci-summary | post | curiocity-mac-fork | ci-box-fork-heavy-imac | 라벨 대조 |
| workflow-lint | actionlint | curiocity-mac-fork-light | ci-box-fork-light-imac | 실행 |
| CI | route | curiocity-mac-fork-light | ci-box-fork-light-imac | 라벨 대조 |
| CI | heavy-cloud (항상 skip) | curiocity-mac-fork-light | ci-box-fork-light-imac | 라벨 대조 |
| CI | assertions | curiocity-mac-fork-light (route 출력) | ci-box-fork-light-imac | 라벨 대조 |
| CI | flow-tests | curiocity-mac-fork-light (route 출력) | ci-box-fork-light-imac | 라벨 대조 |
| CI | unit-tests | curiocity-mac-fork-light (route 출력) | ci-box-fork-light-imac | 라벨 대조 |
| Lint | route | curiocity-mac-fork-light | ci-box-fork-light-imac | 라벨 대조 |
| Lint | lint | curiocity-mac-fork-light (route 출력) | ci-box-fork-light-imac | 라벨 대조 |
| cancel-on-close | cancel | curiocity-mac-fork-light | ci-box-fork-light-imac | 라벨 대조 |

## 러너 상태 (리포 등록 기준)
| 러너 | 상태 | 라벨 |
|---|---|---|
| ci-box-fork-heavy-imac | online | self-hosted, curiocity-mac-fork, curiocity-mac-fork-imac |
| ci-box-fork-light-imac | online | self-hosted, curiocity-mac-fork-light |
| curiocity-mac-fork (MBP) | offline | self-hosted, macOS, ARM64, curiocity-mac-fork, curiocity-mac-fork-mbp |
| curiocity-mac-fork-light (MBP) | offline | self-hosted, macOS, ARM64, curiocity-mac-fork-light |

## 판정
- MBP 전용 라벨을 요구하는 job 없음 → 워크플로·러너 라벨 수정안 불필요
- 주의: heavy·light 각각 iMac 러너 1대뿐. 같은 레인 job 은 순서대로 처리되고, iMac 러너가 내려가면 해당 레인은 대기(queued)에 머문다

## 이연 순증감
- -1 (해소: 포크 실서버 e2e 미실행) · 신규 0

코드·워크플로 수정, commit, PR, iMac SSH 없음. Actions 트리거 2건만 실행.
