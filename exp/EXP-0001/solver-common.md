# EXP-0001 풀이 공통 규칙 (구조 A 작성 · 구조 B 풀이 공통)

설계 정본: `ledger/method/experiments/EXP-0001-structure.md`

## 읽어도 되는 것
- `ledger/method/golden/tasks/<과제>.md` (증상 · 인터페이스 계약 · 수정 전 커밋 · 준비 명령)
- 수정 전 커밋 시점의 저장소 코드

## 읽으면 안 되는 것 (읽으면 그 과제는 무효)
- `ledger/method/golden/answers/**` · `ledger/method/golden/manifest.json`
- 수정 전 커밋보다 뒤의 git 이력(`git log master`, `git show <뒤 커밋>`, GitHub PR 포함)
- `~/curiocity-live/fork-wts/` 아래 자기가 만든 폴더 외의 다른 워크트리
- 다른 허브의 EXP-0001 브랜치와 리포트

## 작업
1. tasks 파일의 준비 명령으로 새 워크트리를 만든다. 폴더 이름 = 자기 프롬프트 ID.
2. 증상을 고치고 인터페이스 계약을 지킨다. 테스트는 직접 작성해 실행한다.
3. 기존 단위 테스트 전체(`npx vitest run`)가 수정 전과 같거나 더 좋아야 한다(수정 전에 이미 빨강이던 것은 리포트에 적는다).
4. 브랜치 `exp/EXP-0001/<A|B>/<과제>` 로 커밋하고 push. **PR 을 열지 않는다. CI 를 돌리지 않는다.**

## 리포트 첫 줄 형식
`EXP-0001 <A|B> <과제> · 브랜치 <이름> · 커밋 <sha> · 바꾼 파일 a개 · 직접 쓴 테스트 b건 초록 · 기존 테스트 c/d · 걸린 시간 e분`

## 공통 금지
러너 재시작 · Kyu 폴더 `~/projects/agilo-fork-test` · `~/projects/storeport` · `~/projects/kyu-display` · 8081·8082 포트 · iMac 리허설 dispatch · 워크트리 삭제 · master 로의 PR·머지.

## storeport 과제(G-S*) 추가 규칙 (2026-11-30 오케)
- 워크트리: tasks 준비 명령처럼 `~/projects/storeport` 에서 `git worktree add` 하되 위치는 `~/curiocity-live/<자기 프롬프트 ID>` (tasks 의 `G-S?-풀이` 폴더 이름 대신). node_modules 는 심링크로 읽기만.
- `~/projects/storeport` 자체의 체크아웃·브랜치·파일은 바꾸지 않는다(worktree 추가와 심링크 대상 읽기만 허용 · 위 "공통 금지" 의 Kyu 폴더 조항은 이 두 동작만 예외).
- 테스트: 위 작업 3 의 `npx vitest run` 대신 tasks 파일의 "기존 테스트 실행" 명령.
- 로컬 PostgreSQL 을 쓰는 통합 테스트(G-S3)는 동시에 한 허브만 돌린다(오케가 발부로 조정).
