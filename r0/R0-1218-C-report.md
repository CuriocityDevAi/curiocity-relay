R0-1218-C · relay #354 CHANGES · blocker 3 nit 3 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 7efbf9999f1c1ef5c1273b2e068916cc4c4748a9

쉬운 말 결론
- 정말 되나: 지난번 구멍 3개 중 안내 근거 · 토큰 기록은 정말 막혔고, 지난번 속임수 4개도 이제 빨강이다. 그런데 비밀 파일 찾기 명령이 너무 얕게(깊이 5) 찾아서 이 Air 에 실제로 있는 `.env` 하나를 놓친다. 점검기도 새 속임수 6개 중 5개(줄 바꾼 if · 따옴표 잡 이름 · 한 줄 잡 · 앵커+대문자 라벨 · 바깥 재사용 워크플로 · 대문자 SECRETS)에 또 속는다.
- 전과 똑같은가/안전한가: 지금은 꺼 둔 채라 아무것도 안 돈다. 잠금 명령은 허브 · 상시 설계심 · 감시 장치를 멈추게 하지 않는다(모두 kyu.lee 로 돎 · 확인). 점검기 속임수는 모두 워크플로 파일을 고쳐야 해서 쓰기 권한자나 "승인된" 포크만 가능하다 — 바깥 사람이 혼자 뚫는 길은 아니다.
- 머지해도 되나: 아직 아니다(CHANGES · 두 번째). 찾기 깊이를 고치고, 점검기를 "모르는 모양이면 빨강"으로 바꾸면 된다. 다음이 세 번째 판정이다 — 세 번째도 CHANGES 면 오케가 Kyu 에게 보고. 오케 · Kyu 가 "점검기는 같은 저장소 오타 방지까지만"으로 범위를 줄이기로 하면 C2 · C3 는 nit 로 내려갈 수 있다(R0 몫 아닌 결정).

## PR 리뷰
- 리포/PR 두 번 확인: `CuriocityDevAi/curiocity-relay` #354 · 가지 M3-1217-X · head 7efbf9999f1c1ef5c1273b2e068916cc4c4748a9 (시작할 때 · 올리기 직전 같음)
- 같은 계정이라 COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`
- 리뷰 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/354#pullrequestreview-6402014921 (`curiocity-relay/pull/354` 확인 · state COMMENTED · commit_id = 본 head)

## 지난 지적 대조
- B1 안내 근거 · 순서 · Approve 금지 · 켜기 직전 재확인 — 풀림(docs/sim-e2e-runner.md:10-15, 40, 54, 62-79, 152) · 단 찾기 깊이 → C1
- B2 속임수 4개 · 다른 워크플로 — 풀림(guard-check.mjs:103-118, 151-165, 190 · 시험 16/16) · 새 속임수 → C2 · C3
- B3 토큰 기록 — 풀림(docs:100-107, 184-191 · install.sh:94,123-124 · uninstall.sh:59-61)
- nit1 ps 노출 풀림(docs:109) · nit2 SIM_E2E_APP 안 풀림(M3 이연) · nit3 재부팅 풀림(docs:140) · nit4 Postgres 역할 풀림(docs:132 · 미검증 명시) · nit5 사본 만들기 풀림(docs:111-127)

## blocker
1. C1 `docs/sim-e2e-runner.md:69,75,79` — `find ~ -maxdepth 5` 가 깊이 6 의 o+r `.env`(`~/curiocity-live/storeport-wts/<허브 worktree>/apps/commerce-core/.env` · 경로 · 권한만 봄)를 놓침 → 안내대로 해도 simci 가 읽음. 고칠 것: maxdepth 빼기 또는 `~/curiocity-live` 같은 최상위 폴더 chmod 700.
2. C2 `scripts/sim-e2e-guard-check.mjs:48-58,177` — if 이어 쓰기(plain scalar) · 따옴표 잡 이름 · 한 줄(flow) 잡 → 5/5 초록.
3. C3 `scripts/sim-e2e-guard-check.mjs:148,160-161,183,190` — 다른 파일 앵커+대문자 라벨 · 다른 파일 pull_request_target + 바깥 재사용 워크플로 · `toJSON(SECRETS)` → 5/5 초록. (matrix runs-on 은 빨강 · 옳음)
- 권장 고침: 앵커/별칭/병합 키 빨강 · jobs 아래 모르는 줄 빨강 · if 이어지는 줄 빨강 · 낱말 찾기 대소문자 무시 + 모든 워크플로 파일 · `./` 아닌 잡 `uses:` 빨강 · 위 6개를 빨강 시험으로.

## nit
- n1 simci 가 kyu.lee 소유 저장소를 clone/fetch 할 때 git `safe.directory`(dubious ownership)에 걸릴 수 있음 — 미검증 한 줄 권장.
- n2 찾기의 `.env*` 가 폴더도 chmod(`-type f` 없음) — 무해 · 명시 권장.
- n3 워크플로 `SIM_E2E_APP: meros-pos-cd` — M3 이연 그대로.

## 범용 5항
1~4 해당 없음(intake · 화면 · whereOf · 단계 사진 안 건드림) · 5 통과(charter main f264e7277 TOTAL 36 = head 36 · scripts/sim-e2e-* 앱 이름 0 · 워크플로 env 는 n3).

## 실제로 친 명령 · 종료 코드 · 합계 (worktree ~/projects/curiocity-relay-wts/R0-1218-C · detach @ 7efbf9999 · 코드 수정 0)
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/__tests__/sim-e2e-guard-check.test.mjs` | 0 | tests 16 · pass 16 · fail 0 |
| `node scripts/sim-e2e-guard-check.mjs` | 0 | 가드 점검 5/5 |
| `bash -n` install / uninstall | 0 / 0 | |
| install `--dry-run` (kyu.lee) | 2 | 본 계정 · 관리자 · hosts.yml 멈춤(옳음) |
| `SIM_E2E_DRYRUN_AS_USER=simci SIM_E2E_DRYRUN_ADMIN=no` install `--dry-run` | 0 | 막힘 없음 · 토큰 안 찍음 |
| uninstall `--dry-run` | 0 | 폴더 없음 |
| 새 속임수 7개(scratch 사본 · 점검기에 넣음) | 0×6 · 1×1 | 6개 초록으로 속음 · matrix 1개 빨강 |
| ruby `YAML.safe_load` 로 속임수 실제 값 확인 | 0 | if = `dispatch \|\| pull_request` · evil 잡 if 없음 · 라벨 SELF-HOSTED/SIM-E2E |
| 안내 ③-1 과 같은 조건 깊이 8 찾기 | 0 | 깊이 6 o+r `.env` 1개 · 깊이 ≤5 는 1개(이미 지적된 것) |
| `ps` · `~/Library/LaunchAgents` | 0 | 허브 · sim-always-on · 감시 · postgres 모두 kyu.lee → 잠금으로 안 멈춤 |
| `bash scripts/sim-charter-check.sh --mode report` main / head | 0 / 0 | 36 / 36 |
| CI(head) | — | charter ✓ · dup-gate ✓ · sim-unit ✓ · sim-e2e skipped(꺼 둠 · 의도) |

미검증: 실제 러너 등록 · simci 103개 · 속임수의 GitHub 실제 실행(YAML 해석까지만) · simci git safe.directory.

## Kyu 확인 항목
- 러너 등록 단계(K-1218-01)는 머지 뒤 오케가 쉬운 말로 다시 안내한다.

## 기술 선택지
- (A) 속임수마다 하나씩 잡는 고침 권고 (B) "모르는 모양이면 빨강" 권고 (C) 점검기 범위를 줄여 nit 처리 → B 권고. 이유: A 는 세 번째 판정에서도 새 속임수가 나올 수 있는 숨바꼭질이고, C 는 오케 · Kyu 결정이라 리뷰 본문에 다른 길로만 적음.

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0** (C1~C3 은 M3 수정 몫 · n3 은 M3 의 기존 이연 +1 그대로)

## 정리
- 리뷰용 worktree ~/projects/curiocity-relay-wts/R0-1218-C 는 detach · 변경 0. main 비교용 scratch worktree · 속임수 사본은 지움. 러너 폴더(~/projects/curiocity-relay)에서는 fetch · 읽기만. 커밋 · push · 머지 0. 실채널 · 8094/8095 · 실제 등록 · chmod · 설정 변경 0.
