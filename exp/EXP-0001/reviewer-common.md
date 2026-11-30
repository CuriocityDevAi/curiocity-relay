# EXP-0001 리뷰·판정 공통 규칙

설계 정본: `ledger/method/experiments/EXP-0001-structure.md`

## 읽어도 되는 것
- `ledger/method/golden/tasks/<과제>.md`
- 대상 브랜치의 diff(수정 전 커밋 대비)와 그 브랜치의 코드
- 작성자가 남긴 relay `exp/EXP-0001/<과제>-A-author.md` 또는 `<과제>-B-selfcheck.md` 와 그 허브 리포트

## 읽으면 안 되는 것 (읽으면 그 과제는 무효)
- `ledger/method/golden/answers/**` · `manifest.json`
- 수정 전 커밋보다 뒤의 master 이력·PR
- 같은 과제의 다른 구조 브랜치(`exp/EXP-0001/A/...` 를 보는 중이면 `B/...` 금지, 반대도 같음)와 그 리포트
- `~/curiocity-live/fork-wts/` 의 다른 세션 워크트리(대상 브랜치는 새 워크트리로 checkout · 폴더 이름 = 자기 프롬프트 ID)

## 구조 A 코드 리뷰 (평소 R0 리뷰와 같게)
1. diff 를 처음 보는 눈으로 읽고, 증상이 고쳐졌는지 · 인터페이스 계약을 지켰는지 · 경계값 · 기존 호출부 영향 · 무관한 변경을 본다.
2. 테스트를 직접 실행한다. 필요하면 확인용 테스트를 더 써서 돌려 본다.
3. 사소한 문제는 직접 커밋(R4). 동작을 바꾸는 문제는 수정 요청.
4. relay `exp/EXP-0001/<과제>-A-review.md` 첫 줄 = `APPROVE` 또는 `REQUEST_CHANGES` + 지적 목록(파일:줄 · 재현 방법).

## 구조 B 판정 (1회 · 수정 없음)
1. selfcheck 표와 diff 를 읽고 테스트를 1회 실행한다.
2. 고치지 않는다. 수정 요청도 하지 않는다. 추가 테스트 작성도 하지 않는다.
3. relay `exp/EXP-0001/<과제>-B-verdict.md` 첫 줄 = `APPROVE` 또는 `REJECT` + 이유 3줄 이내.

## 리포트 첫 줄 형식
`EXP-0001 <A-review|B-verdict> <과제> · <APPROVE|REQUEST_CHANGES|REJECT> · 지적 a건(직접 고친 b건) · 테스트 c/d · 걸린 시간 e분`

## 공통 금지
러너 재시작 · Kyu 폴더 `~/projects/agilo-fork-test` · `~/projects/storeport` · `~/projects/kyu-display` · 8081·8082 포트 · iMac 리허설 dispatch · 워크트리 삭제 · PR 생성 · master 머지.
