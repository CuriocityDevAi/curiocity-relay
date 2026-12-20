M3-1219-AL · storeport #653 APPROVE · blocker 0 nit 3 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 982758dc1e4699283828efec4d53c89dff9460d3

쉬운 말 결론:
1. **정말 된다.** 오늘 main 이 건너뛴 까닭은 어젯밤 4분짜리 짧은 초록을 큰 초록으로 믿었기 때문이다(로그 확인). 이 PR 은 그 초록을 세지 않으므로 오늘 같은 일이면 큰 시험이 돈다.
2. **안전하다.** PR 실행 · 맥북 러너 길 · 가벼운 러너(#640) · 클라우드 돈은 전과 같다. 기준을 못 찾으면 건너뛰지 않고 전부 돌린다.
3. **머지해도 된다.** 단, 허브가 `gh pr merge` 로 해야 한다. 머지 뒤 약 50분은 다른 머지를 쉬어야 첫 기준 초록이 바로 생긴다.

- 리뷰 주소(`storeport/pull/653` 확인함): https://github.com/CuriocityDevAi/storeport/pull/653#pullrequestreview-6429662496 (COMMENT · 첫 줄 `판정: APPROVE`)
- 같은 PR 에 R0-1220-A 의 APPROVE(blocker 0 · nit 4)가 먼저 있었다. 이 판정은 따로 돌려 본 결과다.
- Kyu 확인 항목: 화면 변화 없음.

## 1. 경우별로 통합 시험이 도나
진짜 paths-filter v3 + 이 PR 스크립트 + 얕은 clone 으로 로컬에서 돌렸다. 실행 기록만 가짜 `gh` 로 넣었다.

| # | 경우 | 고치기 전 | 이 PR |
|---|---|---|---|
| 1 | 서버 커밋 | 돈다 | 돈다 |
| 2 | 서버 커밋 둘 취소 · 건너뜀 → 문서 | **안 돈다** | 돈다 |
| 3 | 큰 초록 뒤 문서만 | 안 돈다 | 안 돈다 |
| 4 | 옛 초록뿐 · 문서 | 안 돈다 | 돈다(전부) |
| 5 | API 실패 · 문서 | 안 돈다 | 돈다(전부) |
| 6 | 연달아 머지(서버 둘 → 문서 → 쇼핑몰) | **안 돈다** | 돈다 |
| 7 | 초록 뒤 넣었다가 전부 되돌림(내용이 초록 때와 같음) | 돈다 | 안 돈다(맞음) |
| 8 | 초록에 든 서버 변경을 되돌림(취소) → 문서 | **안 돈다** | 돈다 |
| 9 | 빨강 → 문서 | **안 돈다** | 돈다 |
| 10 | 서버 파일 삭제(취소) → 문서 | **안 돈다** | 돈다 |
| 11 | 기준 커밋을 못 받음 · 문서 | 안 돈다 | 돈다(전부) |
| 12 | `medusa-config.ts` 하나만 | 안 돈다 | **안 돈다** (nit 2) |

오늘 사고 로그: #629 실행 50572727914 의 route = "PR heavy 10건 · 마지막 main heavy 초록 543분 전 (< 12시간)" → 건너뜀. 그 초록이 #622(9012583)의 4.2분짜리다. #639 실행 50583489934 도 같은 초록(668분 전)으로 건너뛰었다.

## 2. 시험
| 명령 | 종료 | 합계 |
|---|---|---|
| `bash .github/scripts/route-heavy.test.sh` (PR head) | 0 | 113/113 |
| 같은 것 (main 40e7f4c 과 합친 나무) | 0 | 113/113 |
| 같은 시험을 고치기 전 스크립트 · ci.yml 로 | 1 | 93/113 (실패가 맞음) |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 합계 줄은 안 읽음 |
| `light-fallback.test.sh` · `ci-summary.test.sh` · `heavy-split.test.sh` | 0 · 0 · 0 | 36/36 · 14/14 · 42/42 |
| `cd-runner.sh --test` | 통과 | 9/9 |
| actionlint 1.7.12 `-shellcheck "" .github/workflows/*.yml` (PR head · 합친 나무) | 0 · 0 | 오류 0 |
| 경우별 재현 12가지 | 0 | 기대대로 11/11 + 참고 1(12번) |

- 경우별 재현은 세 번째에 제대로 됐다. 앞의 두 번은 내 가짜 `gh` 잘못(경로 · 변수 이름 겹침)이라 버렸다.
- PR 의 GitHub CI: 필수 검사 초록(heavy-mac-pos 4분 10초 · heavy-mac-cd · actionlint · changes-filter). 새 단계는 PR 에서 skipped.
- 진짜 결제 · 진짜 메시지 호출 0. 바깥으로 나간 것은 GitHub 읽기, 공개 도구 2개(paths-filter · actionlint) 내려받기, 이 리뷰 1건뿐이다.

## 3. 다른 길과 부딪히나
- #640: `cd-runner.sh` 는 PR 일 때만 가벼운 러너로 보낸다. main 은 그대로 iMac.
- `HEAVY_FALLBACK_MBP`: main 은 그 판단 전에 끝나고, PR 갈래 코드는 안 바뀌었다.
- 열린 PR #627 · #650 · #651 과 합쳐도 글자 충돌 0.

## 4. 건드리는 파일과 머지 방법
`.github/workflows/ci.yml` · `.github/scripts/route-heavy.sh` · `.github/scripts/route-heavy.test.sh` → workflow 파일이 있으므로 **허브가 `gh pr merge` 해야 한다.**

## nit
1. 양보 규칙은 남는다. 진짜 큰 초록이 12시간 안이고 PR 줄이 있으면 서버 변경 머지도 미뤄진다. 초록으로 세지 않고 다음 heavy 가 모두 본다. 발부문 blocker 글귀와 닿지만, 전부터 있던 정책이고 문턱은 Kyu 몫이라 blocker 로 보지 않았다.
2. 전부터 있던 빈틈: 서버 파일 목록에 `medusa-config.ts` · `patches/**` · `jest.config.js` · `instrumentation.ts` 가 없다(12번). 최근 30일에 이 파일들을 고친 커밋 6개는 모두 목록 안의 파일도 같이 바꿔 실제로 빠진 것은 없다. 다음 일감으로 권한다.
3. 첫 새 초록 전까지 main 은 PR 에 양보하지 않고, 머지가 이어지면 서로 취소된다.

## 미검증
- Actions 러너 위 main 에서의 실제 동작. 머지 뒤 `gh run list -R CuriocityDevAi/storeport -w ci.yml -b main -L 5` → 첫 실행 요약에 "main heavy 기준 없음 … 전부 돌린다" · heavy-mac-pos 40~50분.
- 통합 시험 자체는 다시 돌리지 않았다(이 PR 은 서버 코드를 안 바꾼다).

## 이연 순증감
새로 미룬 것 1(nit 2) − 끝낸 미룬 것 0 = **+1**
