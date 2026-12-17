M1-1217-J · 착지 · storeport PR #599 · anchor 시험 CI 편입 · 8초

쉬운 말 결론
1. POS 화면 금액 계산 시험 12개가 이제 모든 PR 의 가벼운 검사(markers-and-forbidden)에서 돈다. 금액 계산을 망가뜨리면 PR 이 빨강이 된다.
2. CI 에서 8초 걸렸다(iMac 가벼운 러너의 Node 가 20 이라 Node 22 를 받아서 돈다). 로컬 Node 26 은 0.2초.
3. 일부러 `roundToMinorUnit` 을 깨 보니 4개가 실패해 잡는 것을 확인했다(커밋 안 함 · 바로 되돌림). 머지는 안 했다.

## 무엇을
- 리포 storeport · 가지 M1-1217-J (origin/main 35a2bc0 에서) · 워크트리 ~/curiocity-live/storeport-wts/M1-1217-J
- 파일: `.github/workflows/ci.yml` — `markers-and-forbidden` 잡에 스텝 1개 ("Anchor unit tests"). 루트 package.json · heavy-mac-* · 라우팅 스크립트 · apps/** 무변경. #597 파일과 겹침 없음.
- 커밋 1개 · PR https://github.com/CuriocityDevAi/storeport/pull/599

## 지시서와 다른 점 (선택지 · 채택 · 이유)
- ci.yml 에는 `check` 라는 잡이 없다(`check` 는 feature-map-check.yml). → ci.yml 의 가벼운 · 무조건 잡 `markers-and-forbidden` 에 넣음(iMac 가벼운 러너 · 꺼지면 #594 로 클라우드 = 지시서가 말한 성격과 같음).
- `node --test apps/anchor/tests`(폴더) 는 Node 22 에서 시험 파일을 못 찾고 실패 → glob `'apps/anchor/tests/**/*.test.ts'` 로 넘김(22·26 둘 다 12/12).
- iMac 가벼운 러너 Node = 20.19.6 (타입 지우기 없음) → Node < 22.6 이면 `npx -y node@22 --experimental-strip-types` 갈래. setup-node 스텝을 더하는 안은 "스텝 1개" 범위를 넘어 버림.
- 늘 돈다(A) vs anchor 변경 때만(B) → A 채택: 설치 없이 수 초, B 는 changes-filter/needs 를 고쳐야 해 범위가 넓어지고 놓칠 위험.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 | 합계 |
|---|---|---|
| `node --test apps/anchor/tests` (Node 26.15, 수정 전) | 0 | 12 pass / 0 fail · 0.16s |
| `npx -y node@22 --experimental-strip-types --test apps/anchor/tests` (폴더 인자) | 1 | MODULE_NOT_FOUND — Node 22 는 폴더 못 받음 |
| `node --experimental-strip-types --test 'apps/anchor/tests/**/*.test.ts'` (Node 26) | 0 | 12/0 · real 0.17s |
| `npx -y node@22 --experimental-strip-types --test '…/**/*.test.ts'` (Node 22.24) | 0 | 12/0 · real 0.45s |
| roundToMinorUnit 깨기(로컬 · 커밋 안 함) 후 같은 명령 | 1 | 8 pass / 4 fail · `git checkout --` 로 되돌림 |
| `actionlint .github/workflows/ci.yml` (1.7.12 · 스크래치에 받음) | 0 | 문제 0 (shellcheck 미설치 → 셸 검사 미검증) |
| `pnpm run check:pr` | 0 | PASS=5 FAIL=0 |
| PR CI `markers-and-forbidden` (run 49931133679 · job 153894669023 · ci-box-storeport-light-imac) | success | runner node = 20.19.6 · # tests 12 · # pass 12 · # fail 0 · 스텝 8초 |

- 같은 PR 의 actionlint · check 잡도 pass. heavy-mac-* 등 나머지 잡은 리포트 시점에 아직 진행 중(이 변경과 무관 · 미확인).

## 이연 순증감
- 끝낸 미룬 것 1 (R0-1217-F nit 3 "apps/anchor/tests 가 CI 에서 안 돎")
- 새로 미룬 것 1 (iMac 가벼운 러너 Node 20 → 매 실행 npx node@22 사용. 러너 Node 를 22+ 로 올리면 0.2초 · 러너 설정은 이번 범위 밖)
- 순증감 = 0
