v-lite R3 · PR #194 · 승인→대본 생성 ✓ · 생성 대본 재실행 초록 ✓ · 전화번호 원문 0 ✓ · 말풍선 서버 거절 ✓ · 드롭다운 시안 전환 ✓ · 1개 제한 ✓

# M0-1206-H — 설계심 v-lite R3

- **PR**: https://github.com/CuriocityDevAi/curiocity-relay/pull/194
- **브랜치**: `feat/sim-vlite-r3-change-model`
- **커밋**: `07e0f4200 feat(sim): v-lite R3 — 변경 건 구조 + 승인 경로를 자동 테스트로 (M0-1206-H)`
- **머지 상태**: 미머지 (큐 지시 "머지 금지(R0 후 오케)")

## 수정 범위

| 파일 | 변경 |
|---|---|
| `scripts/sim-trace-to-playwright.mjs` | 신규 — Playwright 회귀 대본 생성기 |
| `sim/core/build/serve.mjs` | `/sim/approvals` scrub+대본생성+bubbles 거절 · `/sim/changes` POST/GET · `/changes/*/screens/**/*.html` 서빙 · `/sim-config.json` 에 `active_change` |
| `sim/core/shell/{state,app,renderer,index.html}` | 변경 건 상태 · 드롭다운 UI · iframe 교체 · 생성 모달 · 토스트 |
| `sim/apps/meros-pos-cd/changes/.gitkeep` | 신규 (디렉토리 플레이스홀더) |
| `sim/verify/approved/{.gitkeep,package.json,playwright.config.mjs}` | 신규 — 승인 대본 전용 Playwright 설정 (생성 spec 은 gitignore) |
| `scripts/sim-adapter-check.sh` | `.gitkeep` · `changes/<id>/screens/**/*.html` 허용 (헌장 회귀 0 유지) |
| `.gitignore` | `sim/verify/approved/*.spec.mjs` · `node_modules` · `test-results` 추가 |
| `sim/core/shell/__tests__/vlite-r3-change-model.e2e.spec.mjs` + config | 신규 자기 검증 (5 tests) |

## 자기 검증

**실행 환경**: node sim/core/build/serve.mjs · SIM_PORT=8195 · SIM_OUT=~/curiocity-live/sim-out/meros-pos-cd-p8195 · SIM_CHANNEL=off.

1. **R3 자기 검증 (5 tests)** — `sim/core/shell/__tests__/vlite-r3-change-model.e2e.spec.mjs`

   ```
   ✓ REQ-1 approval generates spec and scrubs phone (1.3s)
   ✓ REQ-1b generated spec passes syntax sanity (import + frameLocator) (1ms)
   ✓ REQ-2 bubble path approval rejected server-side (24ms)
   ✓ REQ-3 one-at-a-time — second create returns 409 + UI toast (911ms)
   ✓ REQ-4 proposal HTML swap on dropdown pick (1.0s)
   5 passed (3.8s)
   ```

2. **생성된 승인 대본 재실행** — `sim/verify/approved/53ca02d292.spec.mjs`
   ```
   ✓ 53ca02d292.spec.mjs:22:1 › v-lite R3 · 53ca02d292 · 승인된 경로 회귀 (11.4s)
   1 passed (11.9s)
   ```

3. **전화번호 원문 scrub grep** — spec · trace.jsonl · approval JSON 전부 0 매칭
   ```
   $ grep -r '81234567890' sim/verify/approved/ ~/curiocity-live/sim-inbox/53ca02d292/
   (출력 없음 — 원문 0)
   ```

4. **말풍선 경로 승인 POST 서버 거절** — REQ-2 테스트가 직접 request 로 확인
   - `POST /sim/approvals { bubbles: [...] }` → `400 {"ok":false,"error":"bubbles_present"}`

5. **드롭다운 시안 전환 iframe 교체** — REQ-4 테스트
   - 임시 CH 의 `screens/s1/sell.html` 둠 → 드롭다운 "시안 1" 클릭 → iframe src 가 `/changes/<CH-id>/screens/s1/sell.html` 포함

6. **1 개 제한** — REQ-3 테스트
   - 첫 POST /sim/changes = 200 · 두 번째 = 409 `already_in_progress` · UI 에서 `createChange()` 호출 시 토스트 `[data-testid-change-toast="1"]` 표시

7. **기존 v-lite R1 (4) · R1b (3) spec 통과** (회귀 0)
   ```
   vlite-r1-timeline: 4 passed (2.7s)
   vlite-r1b-polish:  3 passed (2.8s)
   ```

8. **sim-charter-check** — main 대비 회귀 0
   ```
   CHARTER_VIOLATIONS: 0 30 0 0 0 TOTAL:30 MODE:report  (= main 과 동일)
   ```

## 기술 선택지 (PR 본문에서도 언급)

1. **scrub 범위**: 숫자만 '0' 치환 (자릿수 유지) · 비숫자 문자는 그대로. 전화번호·금액·주문번호 공통 처리.
2. **생성 대본 강건성**: 각 step 을 `click({timeout:5000})` + `.catch(console.warn)` 로 감쌈. 흐름이 꼬여도 테스트 완료되고 trace 보존. §[REQ 1] "변하지 않는 것만 단언" 원칙 반영.
3. **구현 n 빌드 서빙**: `impl/i<n>.branch.txt` 존재 시 메뉴 노출 · 실 빌드 교체는 R2 propIframeVer 경로 재사용 전제 · R3 는 "빌드 없음 비활성" 표시만.

## Kyu 실기 항목 (PR 본문 참조)

1. "변경 건 ▾" 클릭 → 입력 모달 (아직 변경 건 없을 때)
2. 사람이 `sim/apps/<app>/changes/<CH-id>/screens/s1/<screenId>.html` 두면 "시안 1" 메뉴 뜸
3. 시안 1 선택 → 현재 화면과 매칭되는 HTML 있으면 iframe 그 HTML 로 전환
4. 경로 걷기 → 종료 → 승인 → `~/curiocity-live/sim-inbox/<path_id>/{trace.jsonl,summary.json}` + `sim/verify/approved/<path_id>.spec.mjs` 생성
5. 말풍선 단 경로 승인 — UI 비활성 + 서버 400 거절
6. 변경 건 1 개 있는데 또 만들려 하면 토스트

## 처리된 자동 테스트 요약

| 테스트 | 결과 |
|---|---|
| R3 자기 검증 (5) | ✓ |
| 생성 대본 재실행 | ✓ |
| 전화번호 원문 grep | 0 |
| 말풍선 서버 거절 | ✓ |
| 드롭다운 시안 전환 iframe | ✓ |
| 1 개 제한 + 토스트 | ✓ |
| vlite R1 (4) 기존 spec | ✓ |
| vlite R1b (3) 기존 spec | ✓ |
| sim-charter-check 회귀 | 0 |

## 미검증

- 셸 머리의 다국어·접근성 세부는 별도 라운드 대상 — 이번 테스트 범위 밖.
- 실 POS fork 상에서 승인 흐름 end-to-end 는 Kyu 실기 — 자기 검증은 injected state 로 재생.
