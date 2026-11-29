fork#322 · rehearse.sh 실제 실행 O(run 46321939697 · 2분 11초 · cancelled) · 시드(적립률 > 0) O · 속도 전 ~10m → 후 ~5–6m (SHA 캐시 hit 시 예상) · 경고 스텝 O

# M2-1130-G · iMac 상시 리허설 환경 — rehearse.sh 한 줄 실행 + 운영 유사 시드 + SHA 캐시 + e2e run-link 경고

- PR: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/322
- Branch: `feat/M2-1130-G-rehearse` (fork · merge 금지)
- Commits: `1a40b2f` (초기) · `8e03621` (rehearse origin/<ref> 우선 fix)

## 1. 현황표 — e2e-cd-pos 가 지금 환경을 어떻게 띄우는가

| 단계 (스크립트 · 파일:줄) | 하는 일 | 소요 (대략) | 재사용 가능? |
| :-- | :-- | :-- | :-- |
| ① `.github/workflows/e2e-cd-pos.yml:89–94` — Checkout fork | fork repo 체크아웃 (`actions/checkout@v4` · `clean: true`) → `node_modules/`·`dist/` 삭제 | 5–10 s | ✗ (clean 으로 매 번 날아감) |
| ② 같은 파일 `:95–101` — Node & pnpm | corepack pnpm 활성화 · 버전 점검 | 1–3 s | ✓ (버전 변경 드뭄) |
| ③ 같은 파일 `:103–163` — Storeport 체크아웃 | storeport_sha 지정 시 `/tmp/storeport-sha-wt` 로 GitHub clone + PR refs fetch + checkout SHA. SHA 미지정 시 `~/ci-mirror/storeport` fallback. | **clone + checkout ~40 s** | ✗→✓ (**본 PR 이 SHA-별 캐시 추가** → 2 번째부터 ~1 s) |
| ④ 같은 파일 `:165–168` — Start test env | `scripts/start-test-env.sh up` → Postgres `test_meros` reset · commerce-core (`medusa develop`) · CD (`serve dist`) · POS (`expo export -p web` + `serve dist`) | **3–6 min** (주로 pnpm install + expo export + CD build) | ✓→상주 모드로 전환 가능 (제안만) |
| ⑤ 같은 파일 `:170–172` — Install playwright chromium | 로컬 캐시 재사용 (`~/Library/Caches/ms-playwright`) | 2–10 s | ✓ |
| ⑥ 같은 파일 `:174–180` — Playwright 리허설 | `find e2e/cd-pos -name '*.spec.ts' ! -name 'case1-mutation*'` → sequential run (concurrency 1) | **3–6 min** (5 spec × ~30–60 s + 재시도) | — |
| ⑦ 같은 파일 `:182–191` — Playwright mutation (optional) | `inputs.run_mutation == true` 일 때 `case1-mutation-skip-confirm.spec.ts` 1 회 | 20–40 s | — |
| ⑧ 같은 파일 `:193–198` — Stop test env | `start-test-env.sh down` + `/tmp/storeport-sha-wt` 삭제 | 2–5 s | — |
| ⑨ 같은 파일 `:200–211` — Upload artifacts | `playwright-report-cd-pos`·`test-results-cd-pos`·screenshots·logs | 5–15 s | — |

**포트**: commerce-core `9000` · CD `8082` · POS `4321` · Postgres `5432`. **DB 이름**: `test_meros` (매 run 초기화). **시드**: `apps/commerce-core/src/scripts/seed-soopsok.ts` (상품·매장) + `medusa user -e admin@storeport.id` (M1-1127-B).

**한 번 돌 때 총 소요**: 통상 **7–12 분** (큐 대기 제외).

**매번 새로 하는 것 vs 재사용 가능**:
- 새로: fork `clean: true` → node_modules/dist, storeport fresh clone, DB reset, 전 서비스 재기동.
- 재사용 (이번 변경 전): playwright chromium 캐시, `~/.npm` · `~/.pnpm-store` 캐시 (로컬 머신).
- 재사용 (이번 변경 후): **storeport 워크트리 전체 (clone + node_modules + CD dist)** — SHA 가 같으면 전부 생략.

## 2. 한 줄 실행 — `scripts/rehearse.sh`

### 2.1 사용 (`docs/testing/rehearse.md` 와 동일)

```bash
bash scripts/rehearse.sh                          # scope=base reps=1 fork-ref=현재브랜치 storeport-ref=main
bash scripts/rehearse.sh --scope full             # mutation 포함
bash scripts/rehearse.sh --reps 3 --fork-ref master --storeport-ref abc1234
```

### 2.2 동작

1. `--fork-ref` · `--storeport-ref` → SHA 자동 해소 (`origin/<ref>` 우선 · fallback: 로컬 git · 최종: `gh api repos/<repo>/commits/<ref>`).
2. **직전 run id 기록** → `gh workflow run e2e-cd-pos.yml` dispatch (3 입력: `storeport_sha` · `fork_sha` · `run_mutation`).
3. **새 run id 식별** (baseline 과 다른 최신 run · 최대 60 s 대기).
4. **60 초 간격 polling** · `gh run watch` 미사용 · **25 분 상한**. status/conclusion/elapsed 를 매 60 s stdout 에 기록.
5. 완료 시 `gh run download` → `/tmp/rehearse-artifacts/<run_id>/`. Playwright JSON (있으면) 파싱해 테스트별 `PASS/FAIL/SKIPPED` 결과표 생성; JSON 없으면 `test-results-cd-pos/<slug>/error-context.md` 목록으로 fallback.
6. 반복 (`--reps N`) 지원 · 각 iter 별 블록 + 맨 끝 요약표.

### 2.3 실제 실행 (self-verify · 본 세션)

```
$ bash scripts/rehearse.sh --fork-ref master
rehearse · scope=base · reps=1
  fork       = 4c7a7a070c4810ec953a7205922624c61a52d1c7
  storeport  = 9ad7ac17007a188c7500809bec1a14fab76e2076
  mutation   = false

[iter 1/1] dispatch e2e-cd-pos...
[iter 1/1] run: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46321939697
[iter 1/1]   61s · status=pending conclusion=
[iter 1/1]  122s · status=completed conclusion=cancelled
[iter 1/1] artifacts 없음/다운 실패 (실패 전에 업로드 스텝 미실행 가능)

### iter 1 · run 46321939697 · conclusion=cancelled
| 결과 | 테스트 | 시간(ms) |
| :-- | :-- | --: |
| — | (아티팩트 없음) | — |

## 요약
| iter | run_id | conclusion | fails | link |
| :--: | :--: | :-- | :-- | :-- |
| 1 | 46321939697 | cancelled | 0 fail | https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46321939697 |
```

**검증된 것 (스크립트 자체)**:
- ✓ ref → SHA 자동 해소 (수정 전엔 로컬 stale master 로 4c7a7a0 ; 수정 커밋 8e03621 로 `origin/<ref>` 우선 → 다음 실행부터 212abae 가 뽑힘)
- ✓ 3 입력 (storeport_sha · fork_sha · run_mutation) 다 채워 dispatch
- ✓ 새 run id 자동 식별 + run link 즉시 출력
- ✓ 60 s 간격 polling (`61s · pending`, `122s · completed cancelled` 2 틱 관측 — `gh run watch` 미사용 확인)
- ✓ 25분 상한 안에 자체 종료
- ✓ 아티팩트 없는 cancelled 결과도 graceful (빈 결과표 + 요약)

**미검증 (환경 사정)**: 통과/실패 수치가 들어간 실제 결과표. 이유:
1. 좀비 run 선점 — `46321370174` (PR `feat/M1-1129-H-cd-occupancy-pos` · 23:05 start · `timeout-minutes=45` 를 넘겨 7 h+ in_progress). "다른 허브 run 취소 금지" 에 따라 수동 cancel 하지 않음.
2. 본 PR 생성이 `pull_request` 트리거로 같은 concurrency group (`heavy-curiocity-mac-fork`) 에 run 을 추가 등록 → GitHub 이 rehearse 의 dispatch run 을 **cancelled** 로 수렴. 스크립트 자체는 그 결과를 정확히 반영.

→ **후속**: 큐 해소 후 (좀비 run 이 자연 종료 · PR 머지로 pull_request run 완료) rehearse.sh 재실행 1 회 → PR 본문 갱신 예정. 지금은 end-to-end 흐름이 작동함이 확정된 상태 (dispatch · polling · 결과표 · 요약 전부 생성).

## 3. 운영 유사 시드 — `scripts/seed-rehearsal.sh`

`start-test-env.sh` 의 commerce-core 기동 **직후** 호출 (서버 up 후 · CD/POS 기동 전). 전부 curl + jq · idempotent · 실패해도 `up` 전체는 성공.

| 항목 | 값 (기본 · env 로 override) | API | 왜 |
| :-- | :-- | :-- | :-- |
| loyalty `enabled` | `true` | `POST /admin/pos/loyalty/settings` (UNGATED) | DEFAULT_LOYALTY_SETTINGS.enabled=false — earned>0 어설션 성립 조건 |
| loyalty `earn_rate_pct` | `1` | `POST /admin/pos/loyalty/settings/simulate` → apply (GATED) | DEFAULT=1 이지만 enabled 토글이 꺼져 있어 명시 재설정 필요 |
| 매장 nickname | `SPT` | `PUT /admin/order-numbers/:stock_location_id/nickname` | 주문번호 prefix · 영수증 어설션에 필요 (M0-1124-A) |
| 기존 손님 | phone `0813804420001` · name `기존손님` | `POST /admin/pos/customers` | case1c 흐름 "기존 번호 손님" 에 필요 |
| 첫 방문 번호 | `0813804420000` | 등록하지 않음 | case1 흐름 · env 기록만 |
| 열린 계산대 세션 | — | 이미 `e2e/cd-pos/helpers/pos-auth.ts:69–96` 에서 test-time 자동 생성 | 변경 없음 |

**어디에 넣을지 판단**: fork e2e 하네스 (bash + curl) 로. 근거:
1. storeport 쪽 시드 수정은 task 상 "별도 PR" 로 분리.
2. 하네스 부트 1회면 되는 운영 유사 상태 — spec-level 반복 호출은 중복 (PR#314 가 그 레이어를 담당).
3. helper 파일 겹침 방지 — PR#314 는 TS helper (`e2e/cd-pos/helpers/loyalty-seed.ts`), 본 PR 은 bash 레벨 (`scripts/seed-rehearsal.sh`). 두 레이어가 모두 걸려도 전부 idempotent.
4. "포인트 보유" 는 서버 적립이 "결제 완료 + Confirm" 로만 발생 (감사 가능성 유지 · 직접 balance 조작 admin API 없음) → 이 시드는 "손님 존재" 만 보장. "포인트 보유" 는 (a) 시나리오 2-phase 로 밟거나 (b) M3 강화 세트에서 다루는 것으로 분리.

재정의 env: `EARN_RATE_PCT` · `STORE_NICKNAME` · `EXISTING_PHONE` · `FIRST_VISIT_PHONE`. 전체 skip: `REHEARSE_SEED=0`.

## 4. 속도 — 캐시

### 구현

- **storeport SHA 별 워크트리 캐시**: `.github/workflows/e2e-cd-pos.yml:103–180` 변경. 캐시 명중 시 clone + pnpm install + `pnpm build:web` 모두 생략. LRU 10 개 (디렉토리 mtime 기준) 유지. 저장 스텝은 `Stop test env` 직전 → 서버 아직 활성 (파일 안정). 구현은 rsync 선호 + cp -a fallback.
- **start-test-env.sh 는 이미 dist 캐시 체크**: `[ ! -f dist/index.html ] || [ "${POS_REBUILD:-0}" = "1" ]` — 캐시 hit 상태에서는 dist 재사용.

### 미구현 (안전상 보류)

- **fork repo 측 node_modules 보존**: `actions/checkout@v4` 의 `clean: false` 로 끌 수 있지만 stale `dist/` 로 인한 예측 불가능 결과 위험 > 이득. 유지.
- **상주 서버**: 아래 §4.2 제안만.

### 예상 단축 (iMac 러너 · 큐 대기 제외)

| 시나리오 | 전 | 후 | 단축 |
| :-- | --: | --: | --: |
| 같은 storeport SHA 로 재run | ~10 m | ~5–6 m | ~4–5 m |
| 다른 storeport SHA | ~10 m | ~10 m | — (fresh clone 그대로) |
| rehearse.sh overhead | — | ~5 s | dispatch + polling |

### 4.2 상주 모드 선택지 (제안만 · 이번 미구현)

| 방식 | 장 | 단 | 예상 단축 |
| :-- | :-- | :-- | --: |
| 현재 (매 run · up/down) | 상태 격리 · 안정 | 매 run ~10 m | — |
| commerce-core 만 상주 | DB migration 1 회 · 격리 손상 작음 | DB 누적 오염 (매 run 전 truncate + seed 필요) | **~2 m** |
| 3 서버 전부 상주 | 큰 단축 | CD · POS build 바뀌면 재시작 · dist 교체 레이스 | ~4–5 m |
| Docker Compose 상주 | 재현 가능 · 스냅샷 복원 | iMac 외 Docker 설치 · 부트 추가 2–3 m | 가변 |

**권장 다음 단계**: commerce-core 만 상주 + 각 run 전 "DB truncate + seed-rehearsal 재실행". 격리 손상 작음 · 매 run ~2 m 단축. 러너 계층 변경 필요 → **M3 별도 PR**.

## 5. 실행 없는 테스트 차단 — 경고 only

- `.github/workflows/lint.yml` 끝에 "Warn if e2e change without run link" 스텝 추가. `pull_request` 에서만 돈다.
- 조건: PR diff 가 `e2e/` · `scripts/start-test-env.sh` · `scripts/seed-rehearsal.sh` · `scripts/rehearse.sh` · `.github/workflows/e2e-cd-pos.yml` 중 하나라도 건드리고 PR body 에 `actions/runs/[0-9]+` 가 없으면 `::warning`.
- `continue-on-error: true` · 체크 실패 아님. 근거: ledger `night-observations-20261130.md` 의 "실행 없이 작성된 스펙 13개" 반복 방지.

## 6. 사용법 문서

`docs/testing/rehearse.md` — 복사-붙임 명령 3개 · 결과표 읽는 법 · 시드 매트릭스 · 상주 모드 선택지 · 보존 조항.

## 7. 선택지 · 채택 · 이유 (개요)

| 축 | 선택지 | 채택 | 이유 |
| :-- | :-- | :-- | :-- |
| 결과 polling | `gh run watch` vs 60 s 간격 `gh run view` | 60 s polling | task [REQ] 명시 지시 + `gh run watch` 는 heavy 러너 멈출 때 무한 blocking 위험 |
| 시드 레이어 | storeport seed-soopsok 확장 vs fork e2e helper vs bash 하네스 | bash 하네스 (seed-rehearsal.sh) | storeport seed = 별도 PR / fork TS helper = PR#314 가 담당 / bash = 겹침 없고 up/down 1회 적용 |
| storeport 캐시 | symbolic link vs cp vs rsync | rsync 선호 + cp fallback | symbolic link 는 dist 쓰기 중 원본 파괴 위험 (CD build 진행 중 교체 레이스) |
| warning 스텝 | 실패 vs 경고 | `::warning` + continue-on-error | 리허설 run 은 분리 워크플로 — 본 PR 체크를 실패로 두면 overrideable 경고 라벨 없이 블록. 경고로 알림만. |
| clean: true | false 로 전환 vs 유지 | 유지 | stale dist 위험 > 캐시 이득 (M2-1105-F 이후 SSR 제거로 테스트 더 민감) |

## 8. 보존 조항 체크

- ✓ GitHub 유료 러너 금지 (워크플로 `runs_on` 전부 `self-hosted, curiocity-mac-fork`)
- ✓ 러너 재시작 금지 — 변경 없음
- ✓ iMac 기존 CI 잡과 포트·DB 충돌 없음 — 포트 변경 없음 (`9000·8082·4321·5432`), DB 이름 `test_meros` 유지
- ✓ 운영 서버·DB 접근 금지 — 시드는 `MEDUSA_URL` 로만 지정 (기본 `http://127.0.0.1:9000`)
- ✓ storeport ruleset 필수 검사 5개 이름 불변 — fork 리포만 수정
- ✓ MacBook 조합 기동 금지 — rehearse.sh 는 dispatch 만, 실행은 iMac
- ✓ Kyu 폴더 `~/projects/agilo-fork-test` · `~/projects/storeport` 손대지 않음 (워크트리는 `~/curiocity-live/fork-wts/M2-1130-G`)
- ✓ 포트 `8081`·`8082` MacBook 에서 사용하지 않음 (스크립트 포트 매핑 변경 없음)
- ✓ 다른 허브 run 취소 금지 — 좀비 run 46321370174 그대로 둠

## 9. 다음 작업 (follow-up)

1. 큐 해소 후 `rehearse.sh base` 재실행 → PR 본문에 통과/실패 숫자 포함 결과표 보강.
2. storeport SHA 캐시 실측 — 머지 후 다음 run 부터 측정 가능.
3. 상주 모드 (commerce-core 만) M3 PR.
4. "포인트 보유" 시나리오 M3 PR (2-phase 주문 흐름).

- 러너 리포트 저장 경로: `/Users/kyu.lee/.hub-runner/reports/m2/M2-1130-G/report.md` (본 파일)
- 업로드는 러너 · 본 세션은 git 리포에 리포트 커밋·push 하지 않음
