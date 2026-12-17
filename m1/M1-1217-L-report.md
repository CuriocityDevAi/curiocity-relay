M1-1217-L · 착지 · storeport PR #599 새 head 80996ca · 시험 0개면 빨강 · CI 초록

쉬운 말 결론
1. POS 화면 금액 시험을 CI 에 넣는 PR(#599)이, 시험 파일을 하나도 못 찾으면 "0개 실행 · 초록"으로 지나가던 구멍을 막았다. 이제 0개면 빨강이다.
2. 정상일 때는 그대로 통과한다(로컬 28/28 · PR CI 의 이 스텝 초록).
3. 리뷰 nit 3개 중 2개(스텝 이름 · "1초 미만" 주석) 고침, 1개(node@22 판 고정)는 이미 메이저 고정이라 그대로 두고 PR 본문에 적었다. 머지는 안 했다.

## 한 일
- 가지 `M1-1217-J` 를 origin/main(238e8ec · #597 #598 #600 포함) 위로 rebase(충돌 없음) → 커밋 1개 `80996ca` 추가 → `git push --force-with-lease`(rebase 때문에 강제 push · 자기 가지).
- 파일: `.github/workflows/ci.yml` 의 #599 anchor 시험 스텝 안만 (+9/−2). 다른 스텝 · heavy-mac-* · route · 스크립트 · apps/anchor 무변경.
- 고침: node 호출 전 `find apps/anchor/tests -name '*.test.ts' | wc -l` 이 0 이면 `::error::` 1줄 + `exit 1`. 스텝 이름을 glob 으로, 주석을 실측 약 8초로.
- PR #599 본문에 "리뷰 고침 (M1-1217-L)" 절(바뀐 것 · 종료 코드 표 · nit · 선택지) 추가.

## 실측 (명령 · 종료 코드 · 합계)
스텝 `run:` 본문을 awk 로 떠서 scratch 에 `git archive HEAD apps/anchor` 3벌(ok · nodir · notests) 위에서 `bash step.sh` · Node 26.15
| 상황 | 고치기 전 | 고친 뒤 |
|---|---|---|
| 그대로 (파일 3개) | EXIT=0 · tests 28 / pass 28 | EXIT=0 · 28/28 · 0.24s |
| 그대로 · node@22 갈래 강제(sed) | — | EXIT=0 · 28/28 (TAP) |
| tests 폴더 없음 | EXIT=0 · tests 0 | EXIT=1 · ::error:: |
| 폴더만 · *.test.ts 없음 | EXIT=0 · tests 0 | EXIT=1 (26 · node@22 갈래 둘 다) |
(#597 머지로 시험 12 → 28개.)

PR CI (head 80996ca · run 49944762178)
- markers-and-forbidden pass (job 153941596152 · 러너 ci-box-storeport-light-imac) · 스텝 "Anchor unit tests (node --test 'apps/anchor/tests/**/*.test.ts')" success 00:49:56→00:49:57
- actionlint pass · check pass · route pass · changes-filter 는 보고 시점 pending
- 스텝 로그 본문(`# tests N`)은 `gh run view --job … --log` 가 비어 와서 못 읽음 → 스텝 내 합계는 CI 쪽 미검증(스텝 성공 여부만 확인)

## 선택지 · 채택 · 이유
- (A) find 로 파일 수 먼저 세기 / (B) TAP `# tests N` 파싱 → A. 리뷰 권장안 · node 부르기 전에 끝나 Node 판 · 리포터 형식에 안 기댐.

## 미검증 · 남긴 것
- actionlint 로컬 미설치 → 로컬 미검증(PR CI actionlint 체크 pass 로 대신).
- N3: `npx -y node@22` 는 이미 메이저 고정 → 그대로. 러너 Node 22.6+ 이연 건에서 정리.
- 어설션 파일(시험) 미추가: 파일 주인 범위가 ci.yml 스텝 안만이라 넣을 곳 없음. 위 종료 코드 표가 증거.

## 이연 순증감
- 새로 미룸 2 (N3 판 고정 · 스텝 어설션 파일) − 끝낸 미룸 0 = **+2**
