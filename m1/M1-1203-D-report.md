#145 수정 커밋 e8b335647 · 5입력 ✓ · READY ✓ · 잔류 0 ✓

## git remote -v
```
origin	https://github.com/CuriocityDevAi/curiocity-relay.git (fetch)
origin	https://github.com/CuriocityDevAi/curiocity-relay.git (push)
```

## 수정 내용
- `scripts/sim-boot.sh` `_on_to_sigs()` 내 node 코드를 IIFE `(function(){...})()` 로 감싸 top-level `return` 제거 → Node 22 SyntaxError 해소
- 매핑 테이블 확장: SIGUSR1→USR1, SIGUSR2→USR2, SIGQUIT→QUIT 추가
- 미지 신호: `process.stderr.write(...)` 경고 1줄 후 버림 (이전: `s.replace(/^SIG/,'')` 로 그냥 통과)
- 입력 `String(s).toUpperCase()` 정규화 → 소문자 입력도 처리
- `2>/dev/null` 제거 → 경고가 stderr 로 전달됨

## 5가지 입력 테스트 (node v22.23.4 / /bin/bash 3.2.57)

| # | 입력 | stdout | warn | 판정 |
|---|------|--------|------|------|
| 1 | `""` | `INT TERM EXIT` | - | ✓ |
| 2 | `[]` | `INT TERM EXIT` | - | ✓ |
| 3 | `["SIGUSR1","SIGFOO"]` | `USR1` | `sim-boot: 알 수 없는 teardown.on 신호 무시: SIGFOO` | ✓ |
| 4 | `["sigint","sigterm"]` | `INT TERM` | - | ✓ |
| 5 | `["SIGINT","SIGTERM","EXIT"]` | `INT TERM EXIT` | - | ✓ |

## sample-toy 검증
- READY 신호(`READY 8099`) : 1초 이내 출력 ✓
- SIGTERM 후 잔류: process exited, port 8099 free ✓

## sim-schema-check.sh
```
[sim-schema-check] ④ B2 위반: 0 건 (스키마 검증 실패)
EXIT:0
```
exit 0 ✓

## 커밋
- SHA: `e8b335647`
- branch: `feat/sim-p3-boot`
- push: `git push origin HEAD:feat/sim-p3-boot` → OK
