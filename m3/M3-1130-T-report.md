러너 v8.4.0 · PR #97 · 테스트 9/9 · 이어가기·메모·질문·위생 4/4

## 작업 요약

relay PR #97 — feat(runner): v8.4 — 이어가기·발견메모·질문칸·세션위생 (M3-1130-T)
브랜치: feat/M3-1130-T-runner-v84
PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/97

## 구현 내역

### REQ1 — 이어가기 (session-resume.mjs)
- 큐 파일 `이어가기: <ID>` 파싱 → 이전 세션 ID를 `.log.jsonl`의 `{"type":"system","subtype":"init","session_id":"..."}` 에서 추출
- 토큰 < `resume.max_context_tokens`(기본 120000)이면 `claude --resume <id>` 플래그 추가
- 초과 또는 세션 ID 없을 때는 이전 리포트 `## 다음 허브가 알아야 할 것` 절을 프롬프트 앞에 붙여 새 세션 시작
- started claim note에 `resume=yes(<id_prefix>)|no(<이유>)` 포함
- 같은 허브 세션만 이어가기 (ID 접두사로 허브 판정)

### REQ2 — 발견 메모 (knowledge-memo.mjs)
- 세션 종료 후 리포트 `## 다음 허브가 알아야 할 것` 절 추출 → `knowledge/<저장소>.md`에 덧붙임
- 저장소 판정: cwd/큐 경로에서 agilo-medusa-pos-fork / storeport / curiocity-relay 선택
- 중복(같은 ID) 제외 · 150줄 상한 (파일은 보존, 투입 시 최근 150줄만 붙임)
- `knowledge/README.md` 생성

### REQ3 — 질문 칸
- 리포트 첫 줄 `QUESTION:` 감지 → `done` 대신 `question` claim state 발행
- `scripts/claim.mjs` VALID_STATES에 `'question'` 추가

### REQ4 — 세션 위생 (preamble 한 줄)
- `hub-preamble.mjs` DEFAULT_SESSION_HYGIENE_RULE 추가:
  "테스트·빌드·로그 출력은 전체를 대화에 들이지 말고 요약(| tail -40, 실패 목록, 숫자 줄)만 읽는다. 큰 파일은 필요한 부분만 범위를 지정해 읽는다."
- `buildHubPreamble`에 `includeSessionHygiene = true` 옵션 추가 (기본 true)
- 개행 0 어설션 유지 (새 조항도 단일 줄)

## 셀프테스트 결과 (9/9 통과)

| 셀프테스트 | 결과 |
|-----------|------|
| --selftest-resume-yes | PASS |
| --selftest-resume-no-exceeded | PASS |
| --selftest-resume-no-missing | PASS |
| --selftest-knowledge-append | PASS |
| --selftest-knowledge-maxlines | PASS |
| --selftest-question-claim | PASS |
| --selftest-preamble-hygiene | PASS |
| --selftest-preamble-newline (기존) | PASS |
| --selftest-stale-lock (기존) | PASS |

## 수정 파일 목록

| 파일 | 변경 |
|------|------|
| scripts/hub-runner-v8.4.mjs | 신규 (v8.3 복사 + 4기능 + 7셀프테스트 · RUNNER_VERSION=v8.4.0) |
| scripts/lib/session-resume.mjs | 신규 (REQ1 이어가기 판정 모듈) |
| scripts/lib/knowledge-memo.mjs | 신규 (REQ2 발견메모 관리 모듈) |
| scripts/lib/hub-preamble.mjs | REQ4 위생 조항 추가 |
| scripts/claim.mjs | REQ3 'question' state 추가 |
| scripts/hub-runner-install.sh | TARGET=hub-runner-v8.4.mjs |
| status/runner-config.json | resume 블록 + knowledge 블록 추가 |
| docs/hub-runner.md | 이어가기·발견메모·질문칸·세션위생 사용법 추가 |
| knowledge/README.md | 발견메모 폴더 안내 (신규) |

## 선택지 · 채택 · 이유

- **이어가기 플래그**: `claude --resume <session_id>` 채택 (claude CLI가 제공하는 공식 플래그 사용, 가장 안전하고 단순)
- **컨텍스트 토큰 추출**: JSONL `result.usage` 필드에서 추출 채택 (별도 메트릭 없이 기존 로그에서 직접 읽음)
- **셀프테스트 형식**: 기존 `--selftest-*` argv 패턴 그대로 runner 내장 채택 (별도 test/ 파일 대신, 기존 패턴 일관성 유지)

## 다음 허브가 알아야 할 것

- PR #97 머지 후 `hub-runner-install.sh` TARGET이 v8.4.mjs로 갱신되어 self-update 경로로 배포됨
- `이어가기: <ID>` 는 큐 파일 세 번째 줄 이하에만 위치해야 파싱됨 (첫째=ID, 둘째=모델 줄)
- `knowledge/<저장소>.md` 파일은 오케가 직접 정리할 때까지 무한 누적됨 (150줄 상한은 투입 시 적용만)
- question claim 답변 프롬프트는 기존 `이어가기: <ID>` 큐 파일로 오케가 직접 작성해 발부해야 함
- token-meter 모듈(M2-1130-M 리뷰 중)은 건드리지 않았음 — 이어가기 토큰 추출은 별도 JSONL 파싱으로 구현
