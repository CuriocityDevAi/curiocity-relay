PR #97 REQUEST_CHANGES · 지적 1건(직접 고친 0건) · 테스트 7/7

## 개요

hub-runner v8.4.0 (이어가기·발견메모·질문칸·세션위생) 리뷰. 신규 셀프테스트 7종 전부 직접 실행, 기존 회귀 없음 확인. 동작 버그 1건 발견 → PR 코멘트로 수정 요청.

## 직접 실행한 테스트 (7/7 PASS)

```
--selftest-resume-yes          OK · resumeArg=--resume abc12345... reason=ok(session=abc12345)
--selftest-resume-no-exceeded  OK · reason=context-exceeded(tokens=130000,max=120000)
--selftest-resume-no-missing   OK · reason=no-session-id
--selftest-knowledge-append    OK · detectRepo·extractKnowledgeSection·appendKnowledgeMemo 모두 OK
--selftest-knowledge-maxlines  OK · readLines=149<=150 · fileLines=200=200
--selftest-question-claim      OK · claim.mjs VALID_STATES + runner question 분기 모두 확인
--selftest-preamble-hygiene    OK · 위생 조항 포함 preamble 3샘플 개행 0 확인
```

기존 회귀 없음 (stale-lock · preamble-newline · login-expiry · report-intermediate · proxy-land-busy · head-moved-unrelated · safe-push-detached).

## 지적 사항

### ❌ resolvedResume.prependText 미주입 (동작 버그)

hub-runner-v8.4.mjs: resolveSessionResume()는 세션 ID 없음/토큰 초과 시 이전 리포트 "다음 허브가 알아야 할 것" 절을 prependText로 반환하나, cmux-split(dispatchInPane)·cmux-tab(spawnClaudeCmuxInteractive)·background 세 경로 모두 resumeArg만 사용하고 prependText는 버려짐.

docs/hub-runner.md에 "이전 리포트의 `## 다음 허브가 알아야 할 것` 절을 프롬프트 앞에 붙임"이라 명시되어 있으나 실제 동작 아님.

수정 방향(3곳): dispatchInPane·spawnClaudeCmuxInteractive에 prependText 파라미터 추가, background bgPrompt 조립 시 적용. PR 코멘트 #7269717044에 구체적 코드 포함.

### 📝 readKnowledgeMemo 미사용 (부수 메모)

line 165에 import되어 있으나 dispatcher 경로 호출 없음. README가 "프롬프트 앞에 붙일 때 최근 150줄" 명시 → 추후 wire-up 필요 여부 확인 권장. 블로커 아님.

## 확인 항목

- CI-WAIT 로직 회귀 없음 (v8.3.10 경로 그대로)
- main-guard 회귀 없음
- self-update TARGET 일관성: install.sh TARGET=hub-runner-v8.4.mjs / FALLBACK=hub-runner-v8.3.mjs / RUNNER_VERSION=v8.4.0 모두 일치
- claim.mjs VALID_STATES에 question 추가 확인
- preamble 개행 0 제약 준수 (cmux zsh quote> 사고 재발 방지)
- includeSessionHygiene: true 로 호출됨 확인

## 다음 허브가 알아야 할 것

- v8.4 PR #97은 prependText 미주입 버그로 REQUEST_CHANGES 상태. 수정 후 머지 시 dispatchInPane·spawnClaudeCmuxInteractive·background 세 경로에 prependText 주입 여부 재확인 필요.
- readKnowledgeMemo는 import만 되어 있고 실제 dispatcher에서 호출되지 않음 — knowledge를 새 세션 프롬프트 앞에 붙이는 기능은 미구현 상태.
