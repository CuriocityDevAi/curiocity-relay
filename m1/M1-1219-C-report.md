M1-1219-C · relay #366 · head 5992c01424df1f53b4a0b88b246985605a70d391 · 권고 나 · 연습 됨(방화벽이 실제로 막는지만 미검증) · 상시 DB 안 건드림

쉬운 말 결론
- 시험 사용자(`simci`)는 자기 DB 를 따로 쓰고, 허브 DB 에는 못 들어가게 벽을 세우는 것을 권한다. 허브와 설계심은 고칠 것이 없다.
- 임시 DB 로 연습했다: 허브 방식 접속은 다 됐고, 화면 시험 103개도 따로 띄운 DB 에서 모두 통과했다. 벽의 한 겹(방화벽)은 관리자 암호가 필요해 문법만 봤다.
- 실제로 세울 때는 스크립트가 끝에 직접 붙어 보고, 하나라도 어긋나면 스스로 되돌린다. `끝 · 벽이 섰다` 가 나오기 전에는 러너를 등록하지 않는다.

막힘: 없음.

## [REQ] 별 결과
1. **DB 를 쓰는 것** (지금 접속 허용 범위 = 넓음)

| 누가 | 주소 | 역할 | 어디서 정하나 |
| --- | --- | --- | --- |
| 상시 설계심 · 화면 시험 | localhost:5432 | `postgres` | `scripts/sim-boot-storeport.sh` 기본값(`DB_*`) |
| commerce-core 통합 시험 | localhost:5432 | `postgres` | storeport `scripts/it.sh` 기본값 |
| commerce-core 개발 | localhost:5432 | `postgres` | 각 폴더 `.env` |
| 허브 POS 시험 | 127.0.0.1:5432 | macOS 사용자 이름 | pos `scripts/start-test-env.sh` |
| 상태 점검 · 손으로 여는 psql | localhost · 소켓 | 둘 다 | `scripts/ci-box/health.sh` 등 |

2. **비교** — 채택 (나). 이유: 허브가 안 끊김 · 되돌리기 한 줄 · 103개 통과.
   - (가) 전용 역할 + 암호 접속: 위 다섯 곳을 같이 고쳐야 하고, 하나 빠지면 그 허브가 멈춘다.
   - (나) 따로 띄운 Postgres(5433 · simci 소유) + 5432 앞의 벽. DB 만 따로 띄우면 5432 문은 그대로라 벽이 꼭 같이 있어야 한다.
   - (다) 가상 머신 안의 러너: 가장 세게 갈리지만 준비와 메모리가 크다. 안 해 봄.
3. **연습** — 임시 폴더 · 다른 포트. 끝나고 지웠다.
   - 본 계정 접속 6가지 됨 · 붙어 있던 접속 안 끊김 · 두 번 해도 같음 · 되돌리면 파일이 원래와 똑같음.
   - 바깥 macOS 사용자의 소켓 접속 막힘(안쪽 사용자를 다른 이름으로 두고 지금 사용자를 바깥 사람으로 시험).
   - 확인이 어긋나면 스스로 되돌림.
   - 네트워크 접속 쪽(방화벽)은 문법만 확인.
4. **실행 순서**
   - Kyu(본 계정): ② `simci` 만들기 → ③ → ③-나 `bash scripts/sim-e2e-db-wall.sh wall` 로 미리 보기 → `wall --apply`(관리자 암호 한 번)
   - Kyu(`simci`): ⑤-3 러너 설치 → ⑤-5 `own-pg --apply` → ⑥ 켜기
   - 되돌리기: `bash scripts/sim-e2e-db-wall.sh undo --apply`
   - 실행 뒤 확인: `bash scripts/sim-e2e-db-wall.sh check`
5. **안내** — ③-나 새로 넣음 · ⑤-5 의 틀린 문장 고침 · ⑥ ⑦ · 지우기 순서도 맞춤.

## 실측
| 명령 | 종료/결과 |
| --- | --- |
| `node --test scripts/__tests__/sim-e2e-db-wall.test.mjs` | 7/7 |
| `npx playwright test -c scripts/__tests__/sim-flow` (`own-pg` 로 만든 임시 Postgres · 포트 15433) | 0 · `103 passed (14.2m)` |
| 위 시험이 도는 중 5432 에서 그 시험의 DB 이름 찾기 | 0개 |
| `node scripts/sim-e2e-guard-check.mjs` · 그 시험 | 5/5 · 36/36 |
| `wall` dry-run (Air) | 0 · 상시 설정 파일 앞뒤 같음 |
| PR CI | dup-gate · charter · sim-unit 통과 · sim-e2e 건너뜀(러너 꺼짐) |

화면 시험 로그(임시 · 지워질 수 있음): `/private/tmp/claude-501/s/481874515150/scratchpad/flow.log`

## 미검증
- 방화벽 규칙이 실제로 `simci` 를 막는지 · 재부팅 뒤 남는지. `simci` 와 관리자 암호가 있어야 한다.
- `simci` 로그인 때 전용 Postgres 가 켜지는지. 103개는 본 계정에서 돌린 것이다.

## 알아 둘 것
- 벽은 DB(5432)만 막는다. 이 Mac 의 다른 로컬 서버는 이번 범위 밖이다.
- 새 시험 7개는 CI 에 안 걸려 있다. 워크플로 파일이 건드릴 파일에 없었다.
- 자세한 설정값은 공개될 수 있어 이 리포트에도, 다른 파일에도 적지 않았다.

## Kyu 확인 항목
PR 머지 뒤 ② → ③ → ③-나 순서(오케가 쉬운 말로 안내).

## 이연 순증감
새로 미룬 것 1(새 시험을 CI 에 걸기) − 끝낸 것 0(DB 좁히기는 준비만 끝남 · 실제 실행이 남음) = **+1**

## 안 한 것
상시 Postgres 설정 · 역할 · 암호 변경 · 머지 · 실채널 쓰기 · 진짜 LLM/WhatsApp/결제 호출 0.
