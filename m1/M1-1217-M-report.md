M1-1217-M · 착지 · relay PR #316 · 오케 기록 덮어쓰기 막기 + 이행 스크립트 리포로 · dry-run 바로 넘어감 2

쉬운 말 결론
1. 오케가 "무엇을 기다리나"를 바꾸고 끝 조건을 안 바꾸면 이제 검사가 오류로 잡고, 기계는 그 항목을 건드리지 않는다(리뷰가 찾은 #596 덮어쓰기 재현 시험: 고치기 전 빨강 → 고친 뒤 초록).
2. 이행 스크립트를 리포(`scripts/ledger-migrate.mjs`)에 넣었고, 최신 main 으로 다시 이행해 plan.json 충돌을 풀었다(빠진 제목 0 · 기존 칸 변경 0 · 검사 오류 0).
3. 머지 직후 첫 회차에 기계가 바로 넘기는 항목은 2개(H-1217-03 tower · H-1217-17 #595 후속, 둘 다 앞 일감 claim done → "오케 확인" 단계로)이고 닫힘 · 지워지는 단계는 0. PR CI 4개 모두 초록.

## 무엇을 했나
- 가지: `M1-1217-C`(PR #316) 에 이어서 커밋 · push (워크트리 ~/projects/curiocity-relay-wts/M1-1217-M · 로컬 가지 이름 M1-1217-M · `git push origin HEAD:M1-1217-C`) · 새 PR 없음 · 머지 안 함
- 커밋: 37e859658 (fix: 검사 · sync · migrate · 시험 · 문서) · fa2ccaabf (merge origin/main db17711a7 + plan.json 다시 이행)
- PR #316 본문에 "R0-1217-Q 고침" 절 추가(바뀐 것 3줄 · 빨강→초록 표 · dry-run 표 · 넘어가는 2건 이유 · 선택지/채택/이유)
- `docs/ledger-plan.md`: "기다림을 바꾸면 resolves_when 도 바꾼다 — 안 바꾸면 검사가 잡는다" 줄 + 검사 표 2줄 + 이행 명령 줄

## 실제로 친 명령 · 종료 코드 · 합계
- 빨강: `node --test scripts/__tests__/ledger-sync.test.mjs`(새 시험 2개 + 61b7332 코드) → exit 1 · tests 19 · pass 17 · fail 2
- 초록: `node --test scripts/__tests__/ledger-{check,sync,migrate}.test.mjs scripts/__tests__/tower-export-waits.test.mjs` → exit 0 · tests 53 · pass 53 · fail 0
- 망가뜨리기(scratch 사본 · held 번호 검사 줄 끔 · 커밋 없음) → exit 1 · tests 42 · fail 3 (R0-1217-Q 재현 2개가 잡음 + 1개는 사본에 ledger/ 없음)
- `node scripts/ledger-migrate.mjs <main db17711a7 plan 사본> --out ledger/plan.json` → exit 0 · kyu_todo 17 · held 17 · 빠진 제목 0 · 규칙 낡음 0 · 이행 뒤 검사 오류 0 · (별도 비교) 기존 칸 변경 0
- `node scripts/ledger-check.mjs --mode pr` → 오류 0 · 경고 0
- `git merge-tree --write-tree origin/main HEAD` → exit 0
- `node scripts/ledger-sync.mjs --dry-run --remote <scratch bare 사본> --state-dir <scratch>` → exit 0 · 다음 단계 2 (H-1217-03 · H-1217-17) · 닫힘 0 · 지움 0
- 직접 dry-run(syncPlan + realFacts · 채널 없음) → 닫힘 0 · 다음 단계로 2 · 지워지는 held 단계 0 · bad 0
- PR CI(fa2ccaa): charter · dup-gate · ledger-check · sim-unit 모두 pass
- 로그: /private/tmp/claude-501/s/388670654970/scratchpad/{red.log, green.log, mut.log, mig-table.md, dry.log, dry-cli.log, state/last.json}

## 선택지 · 채택 · 이유
- A 조건 번호가 after · waiting_for 에 없으면 검사 오류 / B sync 가 옛 글을 기억해 바뀌면 건너뜀 / C then 쓰지 않음
- 채택 A(리뷰 권장안): plan.json 에 새 칸 없이 PR CI 빨강 + main 경고 파일로 보이고, 이행 스크립트도 같은 함수(staleConds)로 낡은 규칙을 걸러 같은 구멍이 다시 안 생긴다.

## 지킨 것 · 미검증
- ledger-sync 설치 · launchctl 없음 · relay main 의 plan.json 쓰기 없음 · --no-verify 없음 · 러너 폴더는 fetch 만
- 채널 조건(K-1217-03 proposal-picked)은 직접 dry-run 에서 null 로만 확인(닫지 않음) · CLI dry-run 의 채널 clone 결과는 따로 보지 않음 — 미검증

## 이연 순증감
- 새로 미룸 1(`.github/workflows/ledger-check.yml` 이 ledger-migrate.test.mjs 를 아직 안 돌림 · 파일 주인 범위 밖) − 끝낸 미룬 것 0(리뷰 blocker 1 · nit 3 은 이번 일감 본 범위) = **+1**
