R0-1219-AF · storeport #640 APPROVE · blocker 0 nit 3 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 007b1844231acb11513dc9ba905539b3b2dd7af2

**쉬운 말 결론**
1. **정말 되나**: 된다. 이 PR 의 짧은 검사(heavy-mac-cd)가 긴 줄에 서지 않고 가벼운 러너에서 85초에 끝났다.
2. **전과 똑같은가/안전한가**: 그렇다. 무거운 러너에서 돌 때와 같은 단계가 돌고 같은 시험 111개가 통과했다. 손님 화면 · 적립 관리 화면을 바꾼 PR 은 전처럼 무거운 러너로 간다. 돈 드는 길은 안 건드렸다.
3. **머지해도 되나**: 된다. 단, 아직 줄에서 기다리는 `heavy-mac-pos` 가 초록이 된 뒤에 한다(06:21 WIB 기준 대기 중).

Kyu 확인 항목: 화면 변화 없음.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/640#pullrequestreview-6426987790
- `storeport/pull/640` 맞음(올리기 전과 올린 뒤 확인) · 같은 계정이라 COMMENT 리뷰 · 첫 줄 `판정: APPROVE`

## 1. 어디로 가나 (경로 15가지 · 새는 경우 0)
이 head 의 `ci.yml` 필터와 `cd-runner.sh` 에 경로를 넣어 로컬에서 확인했다.

| 바뀐 파일 | 러너 |
|---|---|
| `apps/customer-display/` 의 `src/App.tsx` · `.env.example` · `package.json` | 무거운 |
| 문서 + `apps/customer-display/src/x.ts` | 무거운 |
| 적립 관리 화면 `pos-settings/loyalty/page.tsx` · `admin/lib/loyalty-api.ts` · `e2e/admin/loyalty.spec.ts` | 무거운 |
| `packages/receipt-view-model/src/index.ts` | 무거운 |
| `commerce-core/src/api/pos/route.ts` · `pos-settings/pickup/page.tsx` | 가벼운 |
| `apps/care-agent/src/index.ts` | 가벼운 |
| `ci.yml` · `heavy-steps/action.yml` · `pnpm-lock.yaml` · `scripts/spec-guard-cd-audit.mjs` | 가벼운 |

러너를 고르는 값과 화면 시험을 켜는 값이 같은 필터 결과다. 그래서 가벼운 러너로 간 PR 은 무거운 러너에서도 화면 시험을 돌지 않는다. push · 손 실행 · 빈 값은 무거운 러너.

## 2. 하는 일이 같은가
| | 가벼운 러너 | 무거운 러너 |
|---|---|---|
| 잡 | 155978030495 (#640) | 155943820263 (가지 M3-1219-P) |
| 시간 | 85초 | 98초 |
| 도구 | Node 20.20.2 · pnpm 9.15.0 | 같음 |
| 시험 | 111 통과 | 111 통과 |

실행된 단계의 차이는 새로 넣은 "전용 홈 폴더" 단계 하나뿐이다. 새로 건너뛴 단계 0.

## 3. 이름 · 돈 · lint
- 필수 검사 이름 5개(`route` · `markers-and-forbidden` · `changes-filter` · `heavy-mac-pos` · `heavy-mac-cd`)를 저장소 규칙에서 읽어 대조: 그대로.
- `quota` · `HEAVY_FALLBACK_MBP` · `route-heavy.sh` · `light-fallback.sh` 변경 0. 줄 세기는 가벼운 러너 잡을 빼므로 클라우드 배차가 늘지 않는다.
- CI `actionlint` 초록. 비밀값 커밋 0(바뀐 줄에서 검색).

## nit 3 (머지 막지 않음)
1. `runner-watch.yml` 의 멈춤 감지가 대기 중인 `heavy-mac-cd` 를 러너 구분 없이 센다. 무거운 러너가 쉬고 cd 만 가벼운 러너를 기다리면 "무거운 러너 멈춤" 으로 잘못 알릴 수 있다.
2. 가벼운 러너만 꺼지면 15분 뒤 넘김 기능이 그 PR 실행을 취소하고 클라우드로 띄울 수 있다. 돌던 pos 도 버려진다. 하루 한도는 그대로다.
3. 커밋 메시지의 `processes:` 가 비어 있다. squash 머지할 때 PR 본문 값 `infra.ci-workflows` 를 쓰면 된다.

## 친 명령과 결과
| 명령 | 종료 코드 | 결과 |
|---|---|---|
| `cd-runner.sh --test` | 0 | 9/9 |
| `light-fallback.test.sh` | 0 | 36/36 |
| `route-heavy.test.sh` | 0 | 92/92 |
| `heavy-split.test.sh` | 0 | 41/41 |
| `ci-summary.test.sh` | 0 | 14/14 |
| actionlint 1.7.12 (`.github/workflows/*.yml`) | 0 | 지적 0 |
| 빈 홈에서 `pnpm install` (care-agent · careagent-contracts) | 0 | 통과 |
| 빈 홈에서 `wrangler deploy --dry-run` | 0 | 통과 · 배포 없음 |
| 빈 홈에서 careagent-contracts 시험 | 0 | 111/111 |

시험 합계: 스크립트 192 + 약속 시험 111 = 303 통과 · 실패 0. `cd-runner.sh --test` 의 첫 실행은 내 따옴표 실수로 127 이 났고, 고쳐 치니 0 이었다.

## 미검증
- 화면을 바꾼 PR 이 무거운 러너로 가는 실제 실행. 판단만 로컬로 확인했다.
- 상담봇을 바꾼 PR 의 `wrangler-check` 가 가벼운 러너에서 도는 실제 실행. 이 컴퓨터(Node 26)에서만 확인했다.
- 이 PR 의 `heavy-mac-pos` 결과(대기 중).

## 범용 5항
설계심 PR 용 점검표라 CI 설정 PR 에는 5항 모두 해당 없음.

## 알아둘 것
- 확인용 워크트리에서 `pnpm install` 을 돌릴 때 husky 가 storeport 공용 `.git/config` 를 다시 썼다. 지금 `core.hooksPath` 는 `.husky/_` 다. 바뀌기 전 값은 적어 두지 않아 같은 값이었는지는 확인하지 못했다.
- 코드 수정 · push 0. 진짜 결제 · 메시지 · LLM 호출 0. 바깥 접속은 GitHub 와 npm 내려받기뿐.

## 이연 순증감
새로 미룬 것 0 − 끝낸 것 0 = **0**
