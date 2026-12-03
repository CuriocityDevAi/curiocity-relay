# M1-1203-G Report

PR storeport#535 · fork#336 · heavy 기본=iMac ✓ · MBP 넘김 ✓ · 클라우드 규칙 유지 ✓ · Kyu 장치 명령 4줄

---

## 1. 현재 구조 조사

### storeport 러너 (`CuriocityDevAi/storeport`)

| id | 이름 | 현재 라벨 | 머신 | 상태 |
|----|------|-----------|------|------|
| 23 | ci-box-storeport-heavy-imac | `curiocity-mac` | iMac | online |
| 24 | ci-box-storeport-light-imac | `curiocity-mac-light` | iMac | online |
| 21 | Youngkyus-MacBook-Pro-M1 | `curiocity-mac`, `macOS`, `ARM64` | MBP | online |
| 22 | curiocity-mac-light | `curiocity-mac-light`, `macOS`, `ARM64` | MBP | online |

### fork 러너 (`CuriocityDevAi/agilo-medusa-pos-fork`)

| id | 이름 | 현재 라벨 | 머신 | 상태 |
|----|------|-----------|------|------|
| 23 | ci-box-fork-heavy-imac | `curiocity-mac-fork` | iMac | online |
| 24 | ci-box-fork-light-imac | `curiocity-mac-fork-light` | iMac | online |
| 21 | curiocity-mac-fork | `curiocity-mac-fork`, `macOS`, `ARM64` | MBP | online |
| 22 | curiocity-mac-fork-light | `curiocity-mac-fork-light`, `macOS`, `ARM64` | MBP | online |

### heavy 잡 runs-on (변경 전)

| 리포 | 잡 이름 | runs-on (변경 전) | 파일:줄 |
|------|---------|-------------------|---------|
| storeport | heavy-mac | `[self-hosted, curiocity-mac]` (고정) | ci.yml:159 |
| storeport | route | bash `.github/scripts/route-heavy.sh` | ci.yml:151 |
| fork | playwright | `fromJSON(route.outputs.runs_on)` | ci.yml:196 |
| fork | route | bash `.github/scripts/route-fork.sh` | ci.yml:43 |

**문제**: `curiocity-mac` / `curiocity-mac-fork` 라벨이 iMac·MBP 양쪽에 붙어 있어 GitHub가 무작위 배정 → iMac 우선 불가.

---

## 2. 채택 방식

**전용 라벨 분리 + route 스크립트 단계 판정**

- iMac heavy 러너: `curiocity-mac-imac` / `curiocity-mac-fork-imac` 추가 (신규)
- MBP heavy 러너: `curiocity-mac-mbp` / `curiocity-mac-fork-mbp` 추가 (신규)
- route 스크립트가 runners API → iMac idle? → `curiocity-mac-imac` / iMac busy → MBP idle? → `curiocity-mac-mbp` / 둘 다 busy → cloud
- heavy 잡 `runs-on` 를 `fromJSON(route.outputs.runs_on)` 으로 동적화

---

## 3. 변경 파일

### storeport#535

| 파일 | 주요 변경 |
|------|-----------|
| `.github/scripts/route-heavy.sh` | iMac→MBP→cloud 3단계 판정 · runners API busy 체크 · cloud quota 복원 · 단위 테스트 9/9 |
| `.github/workflows/ci.yml` | `heavy-mac` runs-on 동적화 · route 권한(actions:read·pull-requests:write)+env 추가 · `heavy-cloud` ubuntu-latest+postgres:16 복원 |

### fork#336

| 파일 | 주요 변경 |
|------|-----------|
| `.github/scripts/route-fork.sh` | iMac→MBP→cloud 3단계 판정 · 단위 테스트 5/5 |
| `.github/workflows/ci.yml` | route 권한+env 추가 · `heavy-cloud` ubuntu-latest + Playwright 클라우드 실행 복원 |

---

## 4. 클라우드 규칙 유지 확인

- 하루 5건 상한: storeport + fork(PARTNER_REPO) 합산 카운트 (`_cloud_today`)
- 6건째: `ci-cloud-quota-exceeded` PR 라벨 → hub-runner 감시 틱이 Kyu 문의
- extra quota: relay `ci/cloud-quota/<YYYY-MM-DD>.json` .extra 로 추가 가능
- API 실패 시 기본값 = iMac 대기 (클라우드로 새지 않음)

---

## 5. Kyu 장치 명령 (러너 라벨 등록)

PR 머지 전 또는 후에 아래 명령으로 라벨을 등록해야 route 스크립트가 올바른 머신을 선택할 수 있음.

**iMac 에서 실행 (2줄):**
```bash
gh api -X POST repos/CuriocityDevAi/storeport/actions/runners/23/labels --input - <<'EOF'
{"labels":["curiocity-mac-imac"]}
EOF

gh api -X POST repos/CuriocityDevAi/agilo-medusa-pos-fork/actions/runners/23/labels --input - <<'EOF'
{"labels":["curiocity-mac-fork-imac"]}
EOF
```

**MBP 에서 실행 (2줄):**
```bash
gh api -X POST repos/CuriocityDevAi/storeport/actions/runners/21/labels --input - <<'EOF'
{"labels":["curiocity-mac-mbp"]}
EOF

gh api -X POST repos/CuriocityDevAi/agilo-medusa-pos-fork/actions/runners/21/labels --input - <<'EOF'
{"labels":["curiocity-mac-fork-mbp"]}
EOF
```

> 라벨 등록 전에는 route 스크립트가 `curiocity-mac-imac` 러너를 찾지 못해 fallback 경로(MBP → cloud)로 흐름. 라벨 등록 후 정상 iMac 우선 동작.

---

## 6. 검증 계획

- 라벨 등록 후 PR CI 실행 → route 잡 로그에서 `imac_busy=false → iMac (idle)` 확인
- iMac busy 시뮬레이션(다른 heavy PR 동시 실행) → `imac_busy=true · mbp_busy=false → MBP (iMac busy)` 확인
- 단위 테스트: `bash .github/scripts/route-heavy.sh --test` (9/9) · `bash .github/scripts/route-fork.sh --test` (5/5) ✅
