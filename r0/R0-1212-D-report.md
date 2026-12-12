R0-1212-D · PR #250 · REQUEST_CHANGES · 차단 1

판정은 PR 코멘트로 게시: https://github.com/CuriocityDevAi/curiocity-relay/pull/250#issuecomment-7640159892
(대조표 · 폭 112/130/160 캡처 · 측정값 전부 코멘트에 있음. 코드 수정·push 없음. 리뷰 worktree: ~/projects/curiocity-relay-wts/R0-1212-D, 로컬 브랜치 R0-1212-D 는 미push.)

## 차단 1
- `scripts/watch/archive.mjs:53` — 보관함 닫힘 판정이 `완료`·`대체됨`·`실기` 만이라 #249 로 허용된 `폐기`·`동결` 이 빠짐.
- 시나리오: origin/main reqs.jsonl(폐기 9 · 동결 2) 로 `buildArchive({reqs, audit: new Map(), plan, nowMs})` → 보관함 52건에 폐기·동결 11건(R001 R007 R008 R010 R012 R058 R060 R063 R068 R069 R070)이 "감사 전" 으로 노출. 지금 화면에서 안 보이는 건 감사 판정이 우연히 걸러서. 감사 뒤 새로 폐기된 요구나 감사 "살아 있음" 인 채 폐기된 요구는 새어 나옴.
- 수정안: 53행 조건에 `폐기`·`동결` 추가 + 감사 없이도 안 나오는 테스트 1건. (`reqs-view.mjs:97`·`:684` 도 후속 점검 권장.)

## 대조표 요약 (결정 1~7 + 정렬)
1 머리·기준 ✅ · 2 Kyu 할 일 ✅ · 3 허브 큐(└지금/[ ]/◌ · ⟵ · ! · 경과/예상 색 · 오케 직접·미배정 · 평균대기 · 60초 빨강 · +N · +/↓/↑) ✅ · 4 바뀐 순서 ✅ · 5 CI 큐 ✅ · 6 보관함 ⚠(폐기·동결 누락 = 차단) · 7 키·삭제 ✅ · 정렬 112/130/160 ✅.

## 러너 (REQ 2)
- v8.11.9: `parseExpectedMin` + started claim note 3경로 `expected_min=N` + all.json `expected_min` + busy.set. 큐 투입·claim·self-update 코드 무변경.
- 링크 변경 코드 없음. `~/.hub-runner/bin/hub-runner.mjs` → curiocity-relay/scripts/hub-runner-v8.11.mjs 실행 전후 동일.
- 임시 HOME 으로 `node --check` + preflight 목록 32개 + selfupdate-* 7개 = selftest 39/39 통과. tower-v4 테스트 33/33.

## 정렬 (REQ 3)
폭 112/130/160 모두 폭 초과 줄 0 · 실행줄 `경과/예상분`·모델 열 · CI 열 · 바뀐 순서 열 · Kyu 상세 열 줄마다 같은 위치 (한글 2칸 · ●◆★◌… 2칸 가정 = text-width.mjs 설계).

## GitHub 호출 (REQ 5)
refreshGhTruth 호출부·gh-truth.mjs 무변경 · 기동 1회 + `r` 만 · 신규 IO 는 로컬 git show/파일 읽기뿐 ✅.

## 비차단
1. 브랜치가 main 보다 19커밋 뒤(#249 미포함) — rebase 후 위 수정 검증 권장.
2. R023 이 Kyu 할 일(◆결정)과 보관함 ★2 에 동시 표시 — 결정 7 과 어긋날 수 있음(plan.json 의도면 무시).
3. ●◆◌… 를 1칸으로 그리는 터미널에선 줄마다 1칸 어긋남(기존 tower 와 같은 가정).
