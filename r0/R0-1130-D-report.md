storeport#504 REQUEST_CHANGES · 최신 main 기준 CI 초록

## 판정: REQUEST_CHANGES (자신의 PR → COMMENT 형식으로 게시)

PR 제목·본문이 실제 구현과 불일치. `$HOME` 수정은 올바르나 머지 전 문서 정합성 수정 필요.

---

## CI 잡별 표 (최신 main 720a131 기준)

| Check | 결과 | 소요 | Run |
|-------|:----:|-----:|-----|
| route | pass | 19s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707538 |
| markers-and-forbidden | pass | 24s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707514 |
| changes-filter | pass | 23s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454707301 |
| check (feature-map) | pass | 28s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466045/job/141454580423 |
| actionlint | pass | 19s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466109/job/141454580664 |
| heavy-mac-pos | pass | 3m3s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454993502 |
| heavy-mac-cd | pass | 1m47s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207/job/141454993446 |
| mirror main → $HOME/... | pass | 39s | https://github.com/CuriocityDevAi/storeport/actions/runs/46297466156/job/141455028666 |
| heavy-cloud | skipping | — | — |

필수 5개(route · markers-and-forbidden · changes-filter · heavy-mac-pos · heavy-mac-cd) 포함 전체 초록.

---

## 원인 검증

### 실제 로그 확인

**run 46291454697** (main, 실패 · 최신):
- Runner: `Youngkyus-MacBook-Pro-M1 (MBP-M1)`, HOME=`/Users/kyu.lee`
- MIRROR_TARGET: `/Users/KyuLee/ci-mirror/storeport` ← 하드코딩 (old main)
- 실패: `mkdir: /Users/KyuLee: Permission denied`
- 증거: PR 본문 원인 설명(MBP에서 `/Users/KyuLee` mkdir 불가) 로그로 확인됨 ✅

**run 46288353635** (PR 브랜치, 성공):
- Runner: `Youngkyus-MacBook-Pro-M1 (MBP-M1)`, HOME=`/Users/kyu.lee`
- MIRROR_TARGET: `/Users/kyu.lee/ci-mirror/storeport` ← $HOME 수정 후 올바름 ✅

**fork run 46284243419** (태스크 명시 run):
- 상태: **cancelled** (실패 아님) — 더 높은 우선순위 run 으로 취소됨
- 실패 로그 없음 → 미러 미발견 단계 직접 미확인

### 핵심 불일치

| 항목 | PR 주장 | 실제 코드 |
|------|---------|----------|
| `runs-on` 변경 | "curiocity-mac-fork 고정" | `[self-hosted, curiocity-mac]` 그대로 |
| 주석 | (본문: fork 고정) | "기존 curiocity-mac **재사용**" |
| actionlint.yaml | curiocity-mac-fork 추가 | 실제 workflow 에서 미사용 |

**결론**: 제목·본문 수정 항목 1("runs-on: curiocity-mac-fork")은 미구현. $HOME 수정(항목 2)만 적용됨.

**잔존 위험**: `curiocity-mac` 에 iMac 이 살아 있으면 미러가 iMac 에 쌓여 MBP fork e2e 가 여전히 못 찾는 교차-머신 케이스 가능. 이 경우 fork#317 self-heal 이 커버.

---

## 부작용 표

| 항목 | 현재(curiocity-mac 유지) |
|------|---|
| 러너 오프라인 → 영구 대기 | 없음 (iMac·MBP 양쪽 수신) |
| 교차-머신 미러 미스 | 잔존 가능 (fork#317 로 커버) |
| GitHub 유료 러너 경로 | 없음 |
| 비밀값 노출 | 없음 |
| concurrency 1 충돌 | 없음 |

---

## 수정 요청 (PR 코멘트 전달 완료)

1. **필수**: 제목·본문을 실제 구현에 맞게 수정 (선택 A: runs-on 실제 변경 / 선택 B: 현행 접근 문서화 + fork#317 의존 명시)
2. **권고**: 선택 B 시 actionlint.yaml curiocity-mac-fork 제거

PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/504

---

## 직접 확인한 run 목록

| Run | 종류 | 결과 | 비고 |
|-----|------|------|------|
| [46291454697](https://github.com/CuriocityDevAi/storeport/actions/runs/46291454697) | main ci-mirror-main | 실패 | Permission denied 증거 |
| [46288800593](https://github.com/CuriocityDevAi/storeport/actions/runs/46288800593) | main ci-mirror-main | 실패 | 2번째 연속 실패 |
| [46288353635](https://github.com/CuriocityDevAi/storeport/actions/runs/46288353635) | PR 브랜치 ci-mirror-main | 성공 | $HOME 수정 효과 확인 |
| [46288076198](https://github.com/CuriocityDevAi/storeport/actions/runs/46288076198) | PR 브랜치 ci-mirror-main | 성공 | — |
| [46297466207](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466207) | PR CI (update 후) | 전체 통과 | heavy-mac-pos·cd 포함 |
| [46297466156](https://github.com/CuriocityDevAi/storeport/actions/runs/46297466156) | PR ci-mirror-main (update 후) | 성공 | — |
| [46284243419](https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/actions/runs/46284243419) | fork PR#314 e2e (태스크 명시) | cancelled | 실패 로그 없음 · 미검증 |

## 미검증 항목

- fork run 46284243419 실패 단계: cancelled 로 종료되어 직접 확인 불가
- iMac runner 현재 curiocity-mac 풀 소속 여부: GitHub Actions runner API 미접근으로 미확인
