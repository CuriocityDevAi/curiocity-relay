#145 REQUEST_CHANGES · READY ✓ · 신호 2종 잔류 0 ✓ · bash3.2 ✓ · 하드코드 0 ✓

## 환경
- macOS arm64 · Node.js v22.23.4 · bash 3.2.57 · 포트 8099
- worktree: ~/projects/curiocity-relay-wts/R0-1203-D (FETCH_HEAD = 0b569def, feat/sim-p3-boot)
- remote: origin https://github.com/CuriocityDevAi/curiocity-relay.git

## REQ 1 — 부트 실행 · 신호 테스트

| 항목 | 결과 |
|------|------|
| READY 신호 ("READY 8099") | ✓ 서버 로그 첫 줄 확인 |
| 레인 표시 | ✓ all=ca,la · 선택=ca,la · 꺼짐=(없음) |
| SIGTERM → 포트 잔류 | ✓ port 8099 잔류 0 · exit 0 |
| SIGINT → 포트 잔류 | ✓ port 8099 잔류 0 · sigint_exit=0 |

## REQ 2 — `_on_to_sigs` / teardown.on 변환

**버그 발견**: `scripts/sim-boot.sh` L87-96 `_on_to_sigs()` 함수 내 `node -e` 최상위 `return` 문이 Node.js v22에서 `SyntaxError: Illegal return statement` 를 일으킵니다.

```
$ node -e "if (!x) { return; }" "arg"
SyntaxError: Illegal return statement   # Node.js v22.23.4
```

결과: **모든 입력에서 node exit 1 → bash fallback `|| echo "INT TERM EXIT"` 항상 실행**.

| 입력 | 기대 | 실제 |
|------|------|------|
| `""` (빈 문자열) | INT TERM EXIT | INT TERM EXIT (fallback) |
| `[]` (빈 배열) | "" (트랩 없음) | INT TERM EXIT (fallback) |
| `["SIGUSR1","SIGFOO"]` | USR1 FOO | INT TERM EXIT (fallback) |
| `["sigint","sigterm"]` (소문자) | sigint sigterm | INT TERM EXIT (fallback) |
| `["SIGINT","SIGTERM","EXIT"]` | INT TERM EXIT | INT TERM EXIT (우연 일치) |

현재 sample-toy manifest 의 `teardown.on: ["SIGINT","SIGTERM","EXIT"]` 는 우연히 올바른 결과를 내나, 다른 값에서는 의도 불이행.

trap 기본 신호 손실: TRAP_SIGS 항상 "INT TERM EXIT"이므로 `trap - $TRAP_SIGS` 도 올바르게 INT TERM EXIT 를 해제함. 신호 손실은 없음.

**수정 방법**: IIFE로 감싸기
```javascript
(function(){
  var raw = process.argv[1];
  if (!raw || !raw.trim()) { process.stdout.write('INT TERM EXIT'); return; }
  try { ... } catch(e) { ... }
})();
```

## REQ 3 — bash 3.2 빈 배열 set -u 경계

```
/bin/bash (GNU bash, version 3.2.57) 실행:
set -uo pipefail
RESOLVE_ARGS=()
result="${RESOLVE_ARGS+"${RESOLVE_ARGS[@]}"}"  → result=|| (empty, 오류 없음) ✓
RESOLVE_ARGS=(--lanes "ca,la")
result="${RESOLVE_ARGS+"${RESOLVE_ARGS[@]}"}"  → result=|--lanes ca,la| ✓
```

bash 3.2 호환 `${arr+"${arr[@]}"}` 패턴 정상 동작. ✓

## REQ 4 — 하드코드 / export 순서

- 하드코드: sim-boot.sh · sim-try.sh 함수 코드 내 meros/storeport/grownest 0건. 주석 2건(설명용) 제외. ✓
- sim-try.sh L2: `${1:-sample-toy}` — try 래퍼 기본값 (허용 범위)
- SIM_DATA_SELECT_RULE/SIM_APP_FIXTURES: L189-190 export → L193 boot.cmd 실행 순서 보장. ✓

## REQ 5 — sim-schema-check.sh

```
[sim-schema-check] ④ B2 위반: 0 건 (스키마 검증 실패)
exit 0
```
✓

## REQ 6 — PR 코멘트

자기 PR로 REQUEST_CHANGES API 불가 → COMMENT 이벤트로 동일 내용 제출 완료.
PR #145 URL: https://github.com/CuriocityDevAi/curiocity-relay/pull/145

## 판정: REQUEST_CHANGES

`_on_to_sigs()` top-level return SyntaxError (Node.js v22) 수정 후 재검토 필요.
수정·머지 금지.
