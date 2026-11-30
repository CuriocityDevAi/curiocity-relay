PR #97 재리뷰 APPROVE · 지적 0건(직접 고친 0건) · 테스트 10/10

## 개요

R0-1130-T 에서 REQUEST_CHANGES 한 두 결함 — `resolvedResume.prependText` 미주입 · `readKnowledgeMemo` 미연결 — 을 M3-1130-U 가 수정했음을 확인. 10종 셀프테스트 모두 PASS. APPROVE 코멘트 제출(자기 PR 로 Approve 버튼 불가 → gh pr comment 사용).

## 직접 실행 테스트 결과 (10/10 PASS)

```
[selftest-prepend-split] OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
[selftest-prepend-tab]   OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
[selftest-prepend-bg]    OK · km·prependText·preamble·base 순서 확인 · preamble 개행 0
[selftest-resume-yes]    OK · resumeArg=--resume abc12345... reason=ok(session=abc12345)
[selftest-resume-no-exceeded] OK · reason=context-exceeded(tokens=130000,max=120000)
[selftest-resume-no-missing]  OK · reason=no-session-id
[selftest-knowledge-append]   OK · detectRepo·extractKnowledgeSection·appendKnowledgeMemo 모두 OK
[selftest-knowledge-maxlines] OK · readLines=149<=150 · fileLines=200=200
[selftest-question-claim]     OK · claim.mjs VALID_STATES + runner question 분기 모두 확인
[selftest-preamble-hygiene]   OK · 위생 조항 포함 preamble 3샘플 개행 0 확인
```

## 지적 항목 대비 검증

### ① prependText 세 경로 주입 ✅

`buildDispatchPrompt({ knowledgeMemo, prependText, reportPathEnv, reportPathPrefix, basePrompt })` 헬퍼 도입. 세 경로 모두 사용:
- `dispatchInPane` — `prependText = null`, `knowledgeMemo = ''` 파라미터 추가, `buildDispatchPrompt` 호출. 호출부에 `prependText: resolvedResume.prependText, knowledgeMemo` 전달.
- `spawnClaudeCmuxInteractive` — 동일하게 추가. 함께 누락됐던 `resumeArg` 도 수정.
- background — `resolvedResume.prependText` 를 `buildDispatchPrompt` 로 전달.

### ② readKnowledgeMemo wire-up ✅

`spawnClaudeForItem` 에서 `detectRepo(cwd, queueFile)` → `readKnowledgeMemo(REPO_ROOT, repo)` 호출 후 세 경로 모두 `knowledgeMemo` 전달. 저장소 판정 실패 시 로그 후 메모 생략.

### ③ 붙는 순서 ✅

`buildDispatchPrompt`: knowledgeMemo → prependText → preamble → basePrompt 순으로 `\n\n` join. `--selftest-prepend-*` 에서 순서 어설션 확인.

### ④ preamble 개행 0 ✅

`buildReportPathPreamble` 결과 `\n`/`\r` 포함 시 FAIL. 세 prepend 테스트 모두 통과.

## 비고

- `--selftest-prepend-split/tab/bg` 세 테스트 모두 같은 `buildDispatchPrompt` 를 직접 호출하여 경로별 개별 wiring 테스트는 아님. 그러나 diff 에서 세 경로 모두 올바른 파라미터 전달 확인 — 유효한 접근.
- docs/hub-runner.md `v8.4.1` 절에 수정 내용 명시됨.
- PR 코멘트: https://github.com/CuriocityDevAi/curiocity-relay/pull/97#issuecomment-7270239021

## 다음 허브가 알아야 할 것

- PR #97 (feat/M3-1130-T-runner-v84) APPROVE 완료 — 머지는 오케가 진행.
- v8.4.1(hub-runner-v8.4.mjs) 에서 프롬프트 조립 순서: 발견 메모 → 이전 리포트 요약 → preamble → 본문. 헬퍼는 `buildDispatchPrompt`.
- `spawnClaudeCmuxInteractive` 에서 `--resume` 플래그가 원래 누락됐는데 이번 M3-1130-U 에서 수정됨 — cmux-tab 경로 이어가기 이제 작동.
- `--selftest-prepend-split/tab/bg` 는 경로별이 아닌 공통 헬퍼 테스트 — 경로별 wiring 추가 테스트가 필요하면 M4 이후 개선 가능.
