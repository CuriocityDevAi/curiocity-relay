PR #97 수정 · prependText 3/3 경로 · 메모 주입 예 · 테스트 10/10

## 수행 내용

### REQ 1 — prependText 세 경로 주입

`resolveSessionResume().prependText` 가 버려지던 버그를 수정했다.

- `buildDispatchPrompt({ knowledgeMemo, prependText, reportPathEnv, reportPathPrefix, basePrompt })` 헬퍼 함수 추출. 붙는 순서: 발견 메모 → 이전 리포트 요약 → preamble → 프롬프트 본문.
- **dispatchInPane**: `prependText = null`, `knowledgeMemo = ''` 파라미터 추가. `buildDispatchPrompt` 사용으로 전환.
- **spawnClaudeCmuxInteractive**: `resumeArg = null`, `prependText = null`, `knowledgeMemo = ''` 추가. 누락됐던 `--resume` 플래그도 함께 추가.
- **background**: `bgPrompt` 조립을 `buildDispatchPrompt` 로 교체.
- `resumeNote`(`resume=yes|no`) 를 cmux-tab · background claim note에도 적용.

### REQ 2 — readKnowledgeMemo 투입 경로 연결

`spawnClaudeForItem` 내 writeFileSync 직후:
- `detectRepo(cwd, queueFile)` 로 저장소 판정.
- 판정 성공 시 `readKnowledgeMemo(REPO_ROOT, repo)` 로 최근 150줄 로드.
- 판정 실패(unknown) 시 로그 1줄 출력 후 생략.
- 세 경로 호출부에 `knowledgeMemo` 파라미터 전달.

### REQ 3 — 셀프테스트 추가

`--selftest-prepend-split` · `--selftest-prepend-tab` · `--selftest-prepend-bg` 3종 추가. `buildDispatchPrompt` 를 가짜 dispatcher 로 사용, km → prependText → base 순서 + preamble 개행 0 검증.

### REQ 4 — push + 코멘트 답글

- 커밋 `1ba7286e7` (fix) + `5f5c64963` (docs) → `feat/M3-1130-T-runner-v84` push.
- PR 코멘트 #7269717044 에 수정 내역 답글 (issuecomment-7270043010).

## 직접 실행한 테스트 (10/10)

```
--selftest-prepend-split          OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
--selftest-prepend-tab            OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
--selftest-prepend-bg             OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
--selftest-resume-yes             OK · resumeArg=--resume abc12345... reason=ok(session=abc12345)
--selftest-resume-no-exceeded     OK · reason=context-exceeded(tokens=130000,max=120000)
--selftest-resume-no-missing      OK · reason=no-session-id
--selftest-knowledge-append       OK · detectRepo·extractKnowledgeSection·appendKnowledgeMemo 모두 OK
--selftest-knowledge-maxlines     OK · readLines=149<=150 · fileLines=200=200
--selftest-preamble-hygiene       OK · 위생 조항 포함 preamble 3샘플 개행 0 확인
--selftest-question-claim         OK · claim.mjs VALID_STATES + runner question 분기 모두 확인
```

기존 회귀 없음 (stale-lock · preamble-newline 포함).

## 선택지·채택·이유

- A) 각 dispatcher 함수 내 인라인 조립 → 중복 로직 3곳, 테스트 불편.
- B) `buildDispatchPrompt` 헬퍼 추출 (채택) → 단일 함수 1종 selftest, 3경로 일관성 보장.
- 채택 이유: 조립 순서 오류를 단 한 곳에서 잡을 수 있고, selftest 가 3경로 모두를 동일 로직으로 커버.

## 다음 허브가 알아야 할 것

- PR #97 REQUEST_CHANGES 지적 사항 모두 수정 완료. `feat/M3-1130-T-runner-v84` 에 2커밋 추가. 머지 준비 완료.
- `readKnowledgeMemo` wire-up이 완료됨 — 이제 세션 시작 시 `knowledge/<repo>.md` 가 프롬프트 앞에 실제로 붙는다.
- R0 리뷰어가 재검토하여 APPROVE 하면 머지 가능. 머지 전 CI 통과 여부 확인 권장.
- `spawnClaudeCmuxInteractive` 에 누락됐던 `--resume` 플래그도 함께 수정됨 — cmux-tab 경로에서의 세션 이어가기가 이제 실제로 동작한다.
