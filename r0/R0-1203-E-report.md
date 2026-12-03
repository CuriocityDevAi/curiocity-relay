#145 APPROVE · 5입력 ✓ · READY ✓ · 잔류 0 ✓

## 판정
APPROVE (자신의 PR 자기승인 불가로 GitHub COMMENT 대체 — 판정 동일)

## _on_to_sigs 5입력 검증 (/bin/bash 3.2 · e8b335647)

| 입력 | 기대 | 실제 | |
|------|------|------|-|
| `""` | `INT TERM EXIT` | `INT TERM EXIT` | ✓ |
| `[]` | `INT TERM EXIT` | `INT TERM EXIT` | ✓ |
| `["SIGUSR1","SIGFOO"]` | `USR1` + stderr 경고 | `USR1` + 경고 출력 | ✓ |
| `["sigint","sigterm"]` | `INT TERM` | `INT TERM` | ✓ |
| `["SIGINT","SIGTERM","EXIT"]` | `INT TERM EXIT` | `INT TERM EXIT` | ✓ |

## sample-toy --port 8099 --no-shell

- READY: `READY 8099` 확인 (1초 경과) ✓
- SIGTERM 잔류 0: 포트 8099 해제·node 프로세스 소멸 ✓
- sim-schema-check exit 0: 위반 0건 ✓

## 근거
R0-1203-D 에서 지적한 세 항목(IIFE 미감싸기 / toUpperCase 미적용 / 미지 신호 경고 누락) 모두 e8b335647에서 수정 확인.
