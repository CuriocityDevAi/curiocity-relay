M2-1213-AB · 착지 · PR #275 · head b089d96b696af9b02e27d3e5d0f784dbcf4c7f57

**쉬운 말 결론**
1. tower 단축키가 한글 자판 상태에서도 같은 자리 키로 먹게 했고 PR 을 올렸습니다(아직 머지 전).
2. 가상 터미널에 한글 글자를 넣어 새로 고침 · 상세 · 종료를 확인했고, 검색칸에는 한글이 그대로 입력됩니다.
3. 🔴 실제 한글 자판과 MacBook Pro → Air(ssh) 는 확인 못 했습니다. 터미널이 첫 누름을 붙잡아 ㄱ 을 한 번 더 눌러야 반응할 수 있으니, 머지 뒤 한 번 눌러 봐 주세요.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/275
- #274(`M2-1213-AA`)가 아직 열려 있어 **그 브랜치 위에** 쌓았습니다(base = `M2-1213-AA`). #274 머지 뒤 base 를 main 으로 바꿔야 합니다.

## 단축키 목록 (영문 · 한글)

| 영문 | 한글 | 동작 |
|---|---|---|
| r · R | ㄱ · ㄲ | 새로 고침 |
| q · Q | ㅂ · ㅃ | 종료 (상세 화면에서는 뒤로) |
| f · F | ㄹ · ㄹ | 상세 열기 |
| j · k | ㅓ · ㅏ | 아래 · 위 |
| p · P | ㅔ · ㅖ | 보관함: 먼저 꺼내기 |
| x · X | ㅌ · ㅌ | 보관함: 닫기 제안 |

- `/` · 숫자 · 화살표 · Enter · Tab · Esc · Ctrl+C 는 그대로. 도움말 줄도 그대로(영문만).
- 변환 표는 두벌식 26자 + Shift 7자, 한 곳: `scripts/watch/hangul-keys.mjs`. 완성형 글자(가)는 초성(ㄱ=r)으로 읽습니다.
- 적용은 `scripts/tower.mjs` 입력 진입점 1곳, 검색 입력 칸은 제외.
- 선택지: A 키 처리마다 자모 추가 / B 진입점에서 한 번 변환 → **B 채택**. 단축키가 늘어도 손댈 곳이 없습니다.

## 시험 결과
- `node --test scripts/__tests__/hangul-keys.test.mjs` → 6/6 통과 (26자 · Shift · 완성형 초성 · 모르는 글자 무시 · 동작 연결 · 검색칸 예외. 검색칸 예외는 소스 문자열 확인 방식).
- 전체: `node --test scripts/__tests__/*.test.mjs scripts/__tests__/test-*.mjs scripts/test/*.test.mjs`
  - 이 브랜치: 1447건 · 통과 1434 · 실패 13 (exit 1)
  - base(`M2-1213-AA`): 1441건 · 통과 1428 · 실패 13
  - 실패 이름 목록이 양쪽 동일 → 이번 변경으로 생긴 실패 없음. 기존 13건은 고치지 않았습니다.
  - 전체 시험을 돌리면 `sim/apps/meros-pos-cd/build/action-map.json` 이 바뀝니다. 되돌렸고 커밋에 넣지 않았습니다.
- 실제 tower 를 pty 로 실행 (HOME 은 임시 폴더, 실제 UTF-8 바이트 입력):
  - ㄹ → 상세 열림 · Esc → 복귀 · 검색칸 ㅂ → `> ㅂ_` 그대로 · ㅂ → 프로세스 종료
  - ㄱ → 데이터 나이 98초 → 20초 뒤 15초 (새로 고침 반영. 자동 갱신과 완전히 분리한 측정은 아님)
  - 3바이트 글자(가)를 쪼개 보내도 오류 없음 (동작은 단위 시험으로 확인)
- 로그: `/private/tmp/claude-501/s/131249254643/scratchpad/all.log` · `/private/tmp/claude-501/s/131249254643/scratchpad/base.log` (임시 폴더라 재부팅 시 사라짐)

## 설계심 화면(sim/ 웹) 단축키 조사 — 고치지 않음
모두 `event.key` 를 씁니다. `event.code` 사용은 검색에서 나오지 않았습니다.

| 파일:줄 | 키 | 한글 상태 |
|---|---|---|
| `sim/core/shell/app.js:1597` | C (말풍선 입력칸 열기) | **안 먹을 것으로 판단** (`e.key` 가 c 가 아니게 됨) |
| `sim/core/shell/app.js:1589` | ⌘/Ctrl+O | 미확인 (브라우저 · OS 에 따라 다름) |
| `sim/core/shell/app.js:1590` | ⌘/Ctrl+A | 미확인 (같은 이유) |
| `sim/core/shell/app.js:1611` | 0~3 | 영향 없음 |
| `sim/core/shell/app.js:1541,1554,1568,1583,1605` | Esc · Enter · ⌘Enter · Alt+↑↓ | 영향 없음 |

브라우저에서 직접 눌러 보지는 않았습니다. 고친다면 `e.code === 'KeyC'` 방식이 후보입니다.

## 미검증
- 실제 한글 IME 입력. 터미널은 조합 중인 글자를 다음 키를 누를 때까지 보내지 않을 수 있습니다. 그렇다면 tower 쪽에서는 고칠 수 없습니다.
- ssh -t 너머: `ssh localhost` 시험을 시도했으나 `Permission denied (publickey,password,keyboard-interactive)`. MacBook Pro → Air 는 돌려 보지 못했습니다.
- PR CI 결과는 확인하지 않았습니다.

## 이연 순증감
+1 (설계심 화면 C 키의 한글 상태 대응) − 0 = **+1**
