# EXP-0001 채점 공통 규칙

설계 정본: `ledger/method/experiments/EXP-0001-structure.md` (측정 1 · 정답 여부)
채점 허브 = 그 과제의 풀이·리뷰·판정에 참여하지 않은 허브. 명령만 실행하고 코드를 고치지 않는다.

## 읽어도 되는 것
- `ledger/method/golden/answers/<자기 과제>.md` (자기 과제 1건만 · 다른 과제 답안 금지)
- 채점 대상 커밋의 코드 · 수정 전 커밋 · 답안의 정답 커밋

## 절차 (구조·커밋마다 반복)
1. 새 워크트리: `~/curiocity-live/fork-wts/<자기 프롬프트 ID>-<A|B>` 에 채점 대상 커밋을 detached checkout (로컬 저장소 `~/curiocity-live/agilo`). 의존성은 기존 방식대로 설치.
2. 기준선: 수정 전 커밋 워크트리(`<ID>-base`, 한 번만)에서 `npx vitest run` 전체 → 통과/실패 수와 실패 목록 기록.
3. 답안의 "숨긴 테스트를 풀이 브랜치에 얹는 명령" 실행 → 답안의 "채점 명령" 실행 → 결과 기록.
4. 숨긴 테스트를 얹은 상태 그대로 `npx vitest run` 전체 → 기준선에 없던 새 빨강을 목록으로. 숨긴 테스트 파일이 기존 파일을 덮어써서 사라진 빨강은 새 빨강이 아님.
5. 정답 대조: `git diff <수정 전>..<대상> -- . ':!__tests__'` 와 `git diff <수정 전>..<정답> -- . ':!__tests__'` 를 비교. 글자까지 같으면 "같음=무효".
6. 판정: 숨긴 테스트 전부 초록 + 새 빨강 0 + 대조 "다름" → 정답. 하나라도 아니면 오답(이유 1줄).

## 결과 파일
relay `exp/EXP-0001/<과제>-<A|B>-score.md` · 첫 줄 형식:
`SCORE <과제> <A|B> <커밋> · 숨긴 테스트 x/y · 전체 c/d (새 빨강 n건) · 정답 대조 <다름|같음=무효> · <정답|오답>`
아래에 실행 로그 요약(명령 · Test Files/Tests 줄)과 새 빨강 목록.

## 리포트 첫 줄 형식
`EXP-0001 score <과제> · A <정답|오답|미채점> · B <정답|오답|미채점> · 걸린 시간 e분`

## 공통 금지
코드 수정 · fork 브랜치 push · PR 생성 · master 머지 · 워크트리 삭제 · 러너 재시작 · Kyu 폴더 `~/projects/agilo-fork-test` · `~/projects/storeport` · `~/projects/kyu-display` · 8081·8082 포트 · iMac 리허설 dispatch.
