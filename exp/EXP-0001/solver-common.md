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
