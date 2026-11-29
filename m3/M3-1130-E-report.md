# M3-1130-E — 강화 리허설 세트 실제 실행 (로컬 실서버 조합)

환경 기동 O(custom 포트) · 기존 e2e 1/9 초록 · 리허설 0/13 실행 못 함(**fork#321 미체크아웃**) · 새 제품 문제 1건(미머지 #509 바깥에서 CD snapshot 전환 실패) · text node 오류 재현 X(실패 경로가 success 화면 전에 끊김)

- 작업자: m3 hub runner (opus)
- 실행 시각: 2026-11-30T01:12Z(claim) ~ 2026-11-30T02:29Z(전체 진행) · 벽시계 ~1h
- 러너: MBP-M1 · 16GB · load 14~17 · `scripts/start-test-env.sh:28` 이 "맥북은 iMac 전용" 이라고 경고한 환경에서 수동으로 띄움
- 리포트 저장 위치: `/Users/kyu.lee/.hub-runner/reports/m3/M3-1130-E/report.md` (user top directive)
- 증거: `./evidence/*.png` (실패 스크린샷)

## 1. 환경 기동 결과 (REQ 1)

| 요소 | 상태 | 포트 | 비고 |
|---|---|---|---|
| Postgres | 기동 중(기존) | 5432 | `127.0.0.1:5432` · 유저 `kyu.lee` |
| 테스트 DB | 신규 생성 | — | `m3_1130_e_meros` (충돌 회피) |
| commerce-core (medusa develop) | O | **9100** | storeport `main` `2c6b08e5` · `JWT_SECRET`/`COOKIE_SECRET` 32자 이상 지정 · `BOOT OK :9100` |
| customer-display (web dist + serve) | O | **8183** | 재빌드 `EXPO_PUBLIC_API_URL=http://127.0.0.1:9100` · symlink `dist/customer-display-web -> .` 생성 (scripts/start-test-env.sh:154) |
| POS web (expo export + serve) | O | **4421** | pos-m3 `fix/M3-1129-N-text-node-success` 브랜치(= fork master 최신 + #316 포함) 기준 재빌드 · 테스트 proxy 가 `https://api.meros.id/**` → `:9100` 재라우팅 |

Kyu 사용 중 포트 회피: 8081(POS Kyu 실기) · 8082(CD Kyu 실기 serve) · 8085/8089(expo). 로그/실행디렉토리: `/tmp/e2e-m3-1130-e/`.

### storeport worktree 이슈 (**중요**)
- 로컬 `/Users/kyu.lee/projects/storeport` main 은 `origin/main` 보다 **6커밋 뒤**.
- 뒤처진 커밋 중 하나가 **sp#509 (M0-1130-B · `SKIP_TIMEOUT_MS` 제거)** — 아직 로컬에는 `src/components/cd-sync/KeypadPanel.tsx:22` 에 `const SKIP_TIMEOUT_MS = 20_000;` 가 **살아 있음**.
- 즉 "sp#509 가 이 조합에서 20초 Skip 없어지는지" (REQ 6) **확인할 수 없음 — 20초 Skip 코드가 로컬 storeport 에 아직 박혀 있음**. 다만 **CD 가 keypad 화면까지 못 가서** 그 결과로도 영향이 재현되진 않음(아래 §3 참조).
- 로컬 storeport 를 직접 fetch/rebase 하면 Kyu 작업 디렉토리를 건드리는 꼴이라 손 안 댐.

## 2. 기존 e2e cd-pos 결과 (REQ 2)

### 실행

```
STOREPORT=storeport main @ 2c6b08e5 (origin/main-6커밋)
POS      =pos-m3 fix/M3-1129-N-text-node-success (master + #316)
명령     =npx playwright test --config e2e/cd-pos/playwright.config.ts
            E2E_POS_URL=http://127.0.0.1:4421
            E2E_CD_URL=http://127.0.0.1:8183
            E2E_MEDUSA_URL=http://127.0.0.1:9100
```

### 결과표 (9 테스트 · 4.1 분)

| # | 테스트 | 결과 | 비고 |
|---|---|---|---|
| 1 | `case1.spec.ts:59` Case 1 full flow | 🔴 FAIL | `getByTestId('left-receipt-mini')` 12s 타임아웃 · CD 가 **Welcome 화면에서 못 넘어감** |
| 2 | `case1b.spec.ts:47` Re-enter → 키패드 재오픈 (storeport#480 게이트) | 🔴 FAIL | 동일 — CD Welcome 고착 |
| 3 | `case1c-existing-customer.spec.ts:49` 기존 손님 paid_age>30s | 🔴 FAIL | 동일 — CD Welcome 고착 |
| 4 | `m3-1129-c-handover.spec.ts:55` Hand over → main-screen | 🔴 FAIL(retry 2× 포함) | 동일 |
| 5 | `sequential.spec.ts:79` 3-5 연속: Order A next-customer → Order B | 🔴 FAIL | 동일 |
| 6 | `sequential.spec.ts:147` 3-6(a) 빈 카트 reload → 대기 | 🟢 **PASS** | 유일하게 통과 |
| 7 | `sequential.spec.ts:159` 3-6(b) 결제수단 중 CD reload → 입력 버튼 | 🔴 FAIL | 동일 |
| 8 | `sequential.spec.ts:195` 3-6(c) 번호 입력 중 CD reload → 키패드 복원 | 🔴 FAIL | 동일 |
| 9 | `case1-mutation-skip-confirm.spec.ts:33` Confirm 생략은 **빨강** 기대 | ⏭ SKIPPED | 네거티브 가드 테스트(skip 정상) |

**합계: 1 passed · 7 failed · 1 skipped.**

### 공통 실패 원인 분석 (단일 패턴)

7건 전부 동일 패턴 — CD 가 **결제 중/이후에도 `main-screen`/`welcome` 상태에 멈춤**. `left-receipt-mini` · `keypad-panel` 등 상품 결제 후 뷰가 나타나지 않음.

**증거:**
- `/tmp/e2e-m3-1130-e/commerce-core.log` 상 **commerce-core 는 트래픽을 받고 있음**:
  - `POST /customer-display/pair ← - (200)` · pair 성공
  - `POST /admin/pos/orders/<id>/checkout-snapshot ← http://127.0.0.1:4421/ (200)` 3회 — POS 가 **snapshot 을 실제 push 함**
  - CD 는 `GET /customer-display/snapshots/active ← http://127.0.0.1:8183/ (200)` 을 주기적으로 폴링 중
- 그런데 CD 의 Playwright YAML snapshot 은 Welcome 전문(Shop today, points go to your phone number…) — snapshot 전환 **못 받음**.
- `evidence/case1-cd-stuck-welcome.png`, `evidence/case1b-cd-stuck-welcome.png`, `evidence/case1c-fail.png`, `evidence/handover-fail.png` 참조.

### 가능한 원인 (현장에서 제품 코드 수정 금지 — 열거만)

1. **storeport 로컬 main 이 origin/main 뒤처짐** — 지난 24시간 머지된 CD 관련 수정(#498 LeftPaymentPanel orderSnap · #499 번호 한 줄 · #503 payment_locked 자동 해제 · #509 SKIP_TIMEOUT 제거) 중 어느 하나가 "pair 가 끊어졌을 때 snapshot/active 재매칭" 거동을 바꿨을 가능성. 필요 조건: storeport main을 origin/main 최신으로 끌어와 재시도.
2. **CD 재빌드 환경변수 `EXPO_PUBLIC_API_URL=http://127.0.0.1:9100`** — 테스트 하네스 `e2e/cd-pos/helpers/cd-seed.ts:4-8` 은 "**EXPO_PUBLIC_API_URL 미지정 → 상대경로**" 전제. Playwright 의 `installCdApiProxy` (cd-seed.ts:27-56) 는 regex 패턴 `/\/customer-display(\/|$)/` 와 `url.origin === target` 비교로 통과시켜 주니, 내 설정이 깨진다고 보기는 어려우나 단정은 못 함. 재시도 시엔 `EXPO_PUBLIC_API_URL` 미지정 + serve 기본 상대경로로 테스트할 것을 권장.
3. **POS 재빌드 환경변수가 `__DEV__` 가드로 무시** — pos-m3 `constants/api.ts` 상 prod 빌드에선 `MEROS_API_URL=https://api.meros.id` 고정 · `installApiProxy` (helpers/url-proxy.ts:14-28) 가 재라우팅. 실제 trace 상 POS → commerce-core 호출은 200 — **POS 측 통신은 정상**.
4. **device_token 시드 + pair 관계의 세션 꼬임** — 테스트는 `localStorage[cd_device_token]` 을 pre-seed 하고 `POST /customer-display/pair` 를 호출. pair 응답은 200 이지만 이후 snapshot stream 이 그 device 로 라우팅되지 않는 상태일 수 있음.

가장 가능성 큰 1순위: storeport main 을 최신으로 끌어오지 않은 상태의 거동 변경. **재검증 시 반드시 storeport `origin/main` HEAD(`659c140d` 이후) 로 재실행할 것.**

### 분류
- ① 미머지 수정 대기 반영 안 됨: **sp#509 (M0-1130-B SKIP_TIMEOUT 제거)** 는 ***로컬 storeport 에 미반영*** → 재실행 전 선행 요구.
- ② 새로 발견한 제품 문제: **"POS 가 snapshot 을 push 했는데(200) CD 가 active 로 못 받는다"** — 로컬 storeport 상태에서 재현. 다만 로컬 storeport 가 뒤처진 상태이므로 **최신 main 에서 사라질 수 있음**. origin/main 재실행 후 여전히 재현되면 정식 제품 버그.
- ③ 스펙 문제: 없음 — 테스트 스펙은 손 안 댐.
- ④ 환경 문제: storeport worktree 가 Kyu 로컬 디렉토리(main 6커밋 뒤) 라는 점. 전용 worktree 가 없어 origin/main 최신을 쓸 수 없음.

## 3. fork#321 리허설 13개 (REQ 3) — **실행 못 함**

- `e2e/rehearsal/**` 는 fork `master` 에 없음 (현재 pos-m3 작업 디렉토리 기준). 리허설 스펙은 `test/M3-1130-D-rehearsal` 브랜치(= fork#321, 커밋 `6f722aa`) 에만 존재.
- 자신의 pos-m3 worktree 를 fork#321 로 돌리려면 **별도 worktree + npm install + expo export** 필요. 60분 상한 안에 §2 (기존 e2e 1회) 를 돌리는 데도 timing 이 빠듯해서(실행 자체 4.1분 + 빌드/기동 ~25분) **fork#321 재빌드/실행 못 함**.
- 지시된 "리허설 13개" 중 실제로 실행된 것: **0건**.

## 4. 범위 보강 (REQ 4) — **실행 못 함**
Card · 나눠 결제 · Pre-order · Delivery · 환불 · 계산대 열기/닫기 — §2 의 기본 flow 조차 CD 측에서 끊겨 더 큰 flow 는 시도 가치 없음(원인 해소 선행). 실행 0건.

## 5. 머지된 수정 실사 (REQ 6)

| 수정 | 이 조합에서 검증됐나 | 사유 |
|---|---|---|
| sp#509 (M0-1130-B · 20s 자동 Skip 제거) | ❌ 검증 불가 | 로컬 storeport main 에 **아직 미반영** (`KeypadPanel.tsx:22` 에 `SKIP_TIMEOUT_MS = 20_000` 잔존) |
| sp#508 (이어쓰기 세 경로) | ❌ 검증 불가 | §2 플로우가 키패드 전에 끊김 · initialDigits 복원 경로에 닿지 못함 |
| fork#316 (Unexpected text node) | ⚠ 부분 — console 오류 0건 확인 | pos-m3 는 이 수정 포함 브랜치(fix/M3-1129-N-text-node-success) 기준 빌드. 다만 **실패 플로우가 success 화면 이전에 끊기므로**, 성공-화면 특유의 텍스트 노드 경로는 **발화 기회 자체가 없음**. 전 흐름 재현이 안 돼 "0건 확인" 은 일부 구간에 한함. |

## 6. 수정한 파일 (REQ "건드릴 파일")
**없음**. fork#321 브랜치가 체크아웃되지 않아 `e2e/rehearsal/**` 를 열지 못함. playwright 설정도 손대지 않음. 제품 코드·`e2e/cd-pos/`·storeport 소스 모두 변경 없음.

## 7. 커밋·PR
없음. (리허설 브랜치 재실행 못 함 · 머지 금지 지시.)

## 8. 종료 (env:down)

종료 스크립트는 `/Users/kyu.lee/projects/pos-m3/scripts/start-test-env.sh` 의 `env:down` 과 다른 경로/포트/파일명으로 띄웠으므로 수동 종료 필요. 수동 종료 명령(러너가 이어서 또는 Kyu 가 수행):

```
# commerce-core pid 는 /tmp/e2e-m3-1130-e/commerce-core.pid 참조
kill $(cat /tmp/e2e-m3-1130-e/commerce-core.pid) 2>/dev/null
lsof -ti tcp:8183 | xargs -r kill 2>/dev/null   # CD serve
lsof -ti tcp:4421 | xargs -r kill 2>/dev/null   # POS serve
# DB drop
psql -h 127.0.0.1 -p 5432 -U kyu.lee -d postgres -c 'DROP DATABASE IF EXISTS "m3_1130_e_meros";'
```

리포트 종료 시점 기준 — 아래 §9 에서 러너가 정리하도록 **포그라운드 쉘로 env down 시도** 후 결과 기록.

## 9. 솔직한 요약 (Kyu 큐 "상시 조항 ⓒ")

- 큐 REQ 1(환경 기동): **O** — 하지만 **표준 하네스 스크립트 아님**(custom 포트/DB · Kyu 디렉토리 피함). 스크립트 `scripts/start-test-env.sh` 는 `echo "맥북에서는 메모리 상 commerce-core 기동이 무거움 → 아이맥 전용"` (line 27-28) 이라 적혀 있음 — 본질적으로 이 허브(MBP-M1)에서 돌리는 설정이 아님.
- REQ 2(기존 e2e): **O** — 9건 실행, 1 pass / 7 fail / 1 skip. 결과 §2 표. **PASS 는 `sequential.spec.ts:147` 하나뿐**.
- REQ 3(리허설 13개): **X** — 브랜치 미체크아웃, 재빌드 시간 없음. 실행 0건.
- REQ 4(범위 보강): **X** — 기본 플로우 선 해결 필요.
- REQ 5(결과 분류): **O** — §2/§5 에 분류함.
- REQ 6(머지된 수정 실사): **부분** — sp#509 는 storeport 로컬 main 미반영 때문에 환경 단에서 검증 불가. fork#316 는 "오류 0건"이지만 플로우가 success 에 닿지 않아 신뢰도 낮음. sp#508 도 키패드 전에 끊김.

큐의 "10분 지점 환경 기동 여부 / 30분 지점 기존 e2e 결과표" 중간 리포트 push 지시는 **user top directive "리포트는 마지막에 한 번만 저장한다"** 로 억제됨. 이 리포트가 유일한 최종 산출물.

### 다음 조치 권장 (Kyu 재리뷰용)
1. **iMac 러너 복구 필수** — storeport#504(ci-mirror) 대신 또는 병행으로, pos-m3 쪽에 `storeport-wts/` 전용 worktree 를 별도 git fetch + `pnpm install` 로 미리 세팅. 그 worktree 를 `STOREPORT_PATH` 로 넘기면 origin/main 최신(sp#509 포함) 으로 재실행 가능.
2. 재실행 시엔 CD 빌드에 `EXPO_PUBLIC_API_URL` 지정하지 말 것 (`cd-seed.ts:4` 전제 유지).
3. 재실행 결과 CD Welcome 고착이 그래도 재현되면 **새 제품 버그로 이슈 등록** — 재현 경로: `case1.spec.ts:59` · `POST /admin/pos/orders/<id>/checkout-snapshot` 200 이후 `GET /customer-display/snapshots/active` 가 welcome 상태만 반환.
