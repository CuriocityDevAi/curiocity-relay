M2-1217-B · 막힘 · PR 없음 · upstream 4곳 중 narisolutions-medusa-pos 에 따라갈 버그 수정이 있어 그곳 날짜를 못 올림 → pre-push 훅이 여전히 1건 STALE 로 막아 가지 push·PR 불가

**쉬운 말 결론**
1. push 막힘은 **아직 안 풀렸다**. 4곳 중 3곳은 "따라갈 것 없음"으로 날짜를 올렸지만(로컬 커밋), POS 원본(narisolutions/medusa-pos) 1곳이 남아 훅이 계속 막는다. 이번 가지조차 push 못 해 PR 을 못 열었다.
2. upstream 에 **따라갈 것이 있었다**: POS 원본의 "퍼센트 할인 가격을 원 단위로 반올림" 수정 — 우리 anchor 의 가격 계산 코드가 수정 전 원본과 글자 그대로 같다(15% 할인 12,345 → 10,493.25 라는 소수 원 단가가 나옴). 그 밖에 "결제 기록 이중 탭" 방지도 같은 모양.
3. 오케가 할 일: (A 권장) 이 2개 커밋을 anchor 에 따라가는 코드 티켓을 하나 발부 → 그 PR 에서 narisolutions-medusa-pos 의 last_rebase 를 함께 올리면 막힘이 풀린다. 그 PR 자체도 push 가 막히므로 **Kyu 가 "확인 완료·후속 티켓 발부"로 날짜를 먼저 올리는 것을 승인**하거나(B), 따라가기 작업을 이 가지 위에서 함께 하도록 묶어야 한다(C). 로컬 커밋 `fc42d61`(가지 `M2-1217-B`, hub-m2 워크트리)에 3곳 갱신이 준비돼 있다.

**막힌 것 · 누가 풀 수 있나**: 훅(정책) 변경·`--no-verify` 금지 + 따라갈 것이 있으면 날짜 갱신 금지(발부 [REQ] 3-나) → 둘이 겹쳐 storeport 전 허브 push 가 계속 막힘. 풀 수 있는 사람 = Kyu(B 승인) 또는 오케(A/C 발부).

## 1. 훅 판정식 (scripts/upstream-tracking-check.sh 코드 확인)
- 읽는 곳: `external-refs/*/README.md` 각각의 `^last_rebase:` 첫 줄 (YYYY-MM-DD). 파일 **4개** (todoboss 폴더는 README 없어 대상 아님). → 발부의 "파일 하나만"은 실제로 4개라, 훅이 읽는 이 4개 README 만 건드림.
- 판정: `age_days = (date +%s − date -j -f %Y-%m-%d last_rebase +%s) / 86400` (정수 내림), `age_days > 42` 이면 STALE, 1건이라도 있으면 exit 1.
- 기준 시각·타임존: now = 실행 순간 epoch, last = 로컬 타임존(WIB) 그날 **현재 시각**(BSD `date -j -f` 는 시·분·초를 현재 시각으로 채움) → 사실상 달력 날짜 차이. 2026-11-04 → 2026-12-17 = 43일 > 42 → STALE.
- 호출처: `.husky/pre-push` 에서 `bash scripts/upstream-tracking-check.sh || exit 1` (CI 도 편입이라 주석).

## 2. 4곳 upstream 변경 요약 (2026-11-04 이후 · `gh api repos/<r>/commits?since=2026-11-04` / releases / security-advisories)

| 곳 | upstream | 우리 기준 | 이후 변경 | 보안 | 우리 쓰는 부분 버그 | 깨짐 | 판정 |
|---|---|---|---|---|---|---|---|
| agilo-medusa-pos-starter | github.com/Agilo/medusa-pos-starter | 참조 아카이브(sha 미기록) | 커밋 0 · 릴리스 0 (마지막 push 2026-01-28) | 없음 | 없음 | 없음 | 갱신 |
| medusa-dtc-starter | github.com/medusajs/dtc-starter | 참조 아카이브(sha 미기록) | 커밋 19: @medusajs/* 2.22.3→2.24.2 bump 다수, Next 16.5.1/React 19.3.1 (bfc13602), storefront middleware region/404 수정 6 (1a052efa 등, PR #114) | 공지 0 | 없음 (Wing 은 scratch Path B · middleware/region routing 미차용 — apps/wing 에 middleware 없음 확인) | Next 16 은 참조물이라 무영향 | 갱신 |
| narisolutions-medusa-plugin-pos | github.com/narisolutions/medusa-plugins | 미설치(package.json 의존성 없음 확인) | 커밋 0 · 릴리스 0 (마지막 push 2026-10-19) | 없음 | 해당 없음 | 없음 | 갱신 |
| narisolutions-medusa-pos | github.com/narisolutions/medusa-pos | snapshot ef5d3c3f (2026-07-10) · 이후 diverge | 커밋 44 · 릴리스 v0.9.0(11-09) v0.10.0(11-20) v0.10.1(12-03) | 공지 0 (v0.9.0 CSP 강화는 Tauri 앱용) | **있음** — 50654110, 0160aee4 (아래) | Medusa SDK 2.22→2.23.1 (우리는 2.17.2 pin · 무관) | **미갱신** |

narisolutions-medusa-pos 세부 (upstream 공개 커밋):
- **50654110 fix(pricing): exact cash pays for a percentage discount** — `src/utils/pos/pricing/index.ts` 의 `discountPerUnit`/`applyDiscountToUnitPrice` 를 최소 단위로 반올림. 우리 anchor 같은 경로의 두 함수가 수정 전 원본과 동일하고 cart items/metadata slice·order summary·variant dialog 가 사용 중. `node -e` 계산: 12,345 에 15% → 10493.25 (소수 단가). 현금 "정확히" 결제가 안 맞는 증상 자체는 **미검증**(UI 미실기).
- **0160aee4 fix(orders): a double tap on Record payment takes one payment** — 우리 `record-payment-dialog/hooks.ts` 도 state 만으로 막고 ref 가드 없음(수정 전과 같은 모양). React 18 동기 flush 로 실제 이중 결제가 나는지는 **미검증** · 작고 안전한 방어라 같이 따라가기 권장.
- 5bee55ae (결제 중 스캔 거부): 우리 anchor 는 `useBarcodePaste` 훅이 어디서도 호출되지 않아 스캔 경로가 다름 → 직접 해당 낮음(카탈로그 탭 경로는 **미검증**).
- 3d4a2bb8 (교대 마감 최신 매출 대기): 우리 close-register 는 자체 구현(매니저 PIN 등)으로 갈라져 직접 대응 불가 · 같은 위험이 있는지 **미검증**.
- 나머지(고객 디스플레이·A4 인보이스·Georgian PDF·Tauri/deps): 우리와 무관하거나 우리 자체 구현이 있음.

**권장(따라가기)**: 별 코드 티켓 1건 — 50654110 의 pricing 변경(+그 테스트)과 0160aee4 ref 가드를 anchor 에 수작업 cherry-pick, IDR 소수 단가 시험 추가. 그 PR 에서 narisolutions-medusa-pos last_rebase 를 그날로 올리고 재베이스라인 표에 행 추가. rebase 는 하지 않음(이번 발부 금지).

## 3. 한 일 (storeport · 가지 M2-1217-B · 로컬 커밋 fc42d61 · push 안 됨)
건드린 파일 4개 (모두 훅이 읽는 README):
- external-refs/agilo-medusa-pos-starter/README.md — last_rebase 2026-12-17 + 확인 로그 1줄
- external-refs/medusa-dtc-starter/README.md — 동일
- external-refs/narisolutions-medusa-plugin-pos/README.md — 동일
- external-refs/narisolutions-medusa-pos/README.md — last_rebase **유지**, 재베이스라인 표에 "2026-12-17 확인 · 따라갈 것 있음 · 미갱신" 행 1개

선택지/채택/이유 (칸 이름 "last_rebase" vs "확인만 함"):
- 선택지: (1) last_rebase 를 확인일로 갱신 + 로그에 "확인 갱신 · 코드 반영 없음" 명기 (2) 새 칸 추가 → 훅 수정 필요(금지).
- 채택 (1). 이유: 11-04 의 직전 갱신(bfea746)도 코드 반영 없는 확인 갱신이라 같은 뜻으로 쓰여 왔고, 로그 줄로 "확인"과 "실제 rebase"를 사람 눈으로 구분 가능.

## 4. 실측 명령 · 종료 코드
- `bash scripts/upstream-tracking-check.sh` (갱신 전) → 4건 STALE (43일) · exit 1
- `gh api repos/{narisolutions/medusa-pos,narisolutions/medusa-plugins,Agilo/medusa-pos-starter,medusajs/dtc-starter}` + `/commits?since=2026-11-04T00:00:00Z` (paginate) + `/releases` + `/security-advisories` → 각 0 종료, 위 표 숫자
- `gh api repos/narisolutions/medusa-pos/commits/<sha>` (5bee55ae 50654110 0160aee4 3d4a2bb8 74cb85f5 65cdf208) → 파일·patch 확인
- `bash scripts/upstream-tracking-check.sh` (갱신 후) → 3 fresh · 1 STALE · exit 1
- `git commit` (pre-commit: naming-check PASS · lint-staged prettier) → exit 0 · fc42d61
- `git push -u origin M2-1217-B` → `husky - pre-push script failed (code 1)` · **exit 1** · 원격 가지 없음(`git ls-remote` 0줄)
- `pnpm typecheck`/`pnpm test`: docs-only 라 안 돌림 · **미검증**
- 어설션 파일: 기계 판정은 기존 훅 자체가 하므로 추가 안 함 (훅 수정 금지 범위)

## 5. 정책 의견 (변경 없음 · 의견만)
- 42일 임계 자체는 6주 재베이스라인 주기로 적당. 다만 **"참조 아카이브(adopt 아님)"와 "fork 한 코드(anchor)"를 같은 임계로 push 를 막는 것은 과함** — agilo(1년 가까이 무변경)·plugin-pos(미설치)까지 매 6주 전 허브 push 를 멈춘다. 참조물은 경고만, fork 대상만 차단이 맞아 보임.
- "확인했으나 따라갈 것 없음"과 "실제 rebase"는 구분하는 게 좋다 (예: `last_checked` 로 훅 판정, `last_rebase` 는 기록용). 지금은 날짜만 올리는 확인 갱신이 rebase 처럼 보인다.
- 더 근본적으로 pre-push(모든 push) 대신 CI 경고 + 주간 티켓 자동 발부가 낫다: 날짜 한 칸 때문에 무관한 버그 수정 push 가 전부 멈추는 지금 구조는 Kyu 12-01 "기존에 되던 게 안 되면 안 됨"과 부딪힌다.

## 6. 이연 순증감
- 새로 미룬 것 1 (narisolutions-medusa-pos 의 50654110 + 0160aee4 따라가기 티켓 발부 대기) − 끝낸 미룬 것 0 = **+1**
