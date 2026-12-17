M1-1217-R · 착지 · storeport PR #606 head 016da34 · 기능 지도 2줄 등록 · CI 초록(끝난 6개 · feature-map-check 포함) · heavy-cloud 진행 중(미검증)

**쉬운 말 결론**
1. 리뷰가 빨강이라고 한 CI 검사(feature-map-check)는 이제 초록입니다. 새 파일 2개를 기능 지도에 두 줄로 적었습니다.
2. 가지를 main 최신에 맞췄고(충돌 없음), 새로 설치해도 POS 타입 검사가 0건이고 hoist 시험이 5개 모두 통과합니다. 시험이 이제 commerce-core 도 봅니다.
3. 가장 긴 CI 검사(heavy-cloud, 지난번 48분)는 리포트를 쓸 때 아직 돌고 있었습니다. 머지 전에 `gh pr checks 606` 로 끝났는지 다시 봐야 합니다.

## 무엇을 했나
- 리포 storeport · 가지 `M1-1217-P` · PR #606. 시작할 때 head = `88a843f437bc93b51bcee7cf25e99c2d22a86ca7` 확인(발부와 같음). 새 PR 은 열지 않았고 머지도 하지 않았습니다.
- 작업 폴더: 가지가 이미 체크아웃된 워크트리 `~/curiocity-live/storeport-wts/M1-1217-P`
- 커밋:
  - `51ca037` merge origin/main(65434d9) → M1-1217-P (nit 4 · 충돌 없음)
  - `016da34` `docs/feature-map.yaml` 의 `workspace-root` 노드 `files` 에 `.npmrc` · `scripts/react-types-hoist.test.mjs` 2줄(blocker 1) + `scripts/react-types-hoist.test.mjs` 의 expected 표에 `["commerce-core", "18"]` 1줄(nit 2)
- 다른 노드, 앱 코드, 앱 버전 범위, `.github/**`, Dockerfile 은 건드리지 않았습니다. 실제 POS, 개발 서버, Railway 도 건드리지 않았습니다.
- PR #606 본문 끝에 "리뷰 고침(M1-1217-R)" 칸을 더했습니다(쉬운 말 2줄 · 실측 표 · precheck 요약 · 확인 항목 = 개발 도구만, Kyu 실기 없음 · 이연).

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 코드 · 합계 |
|---|---|
| `git merge --no-edit origin/main` | 0 · 충돌 없음 |
| `node scripts/feature-map-check.mjs --diff .npmrc package.json pnpm-lock.yaml scripts/react-types-hoist.test.mjs docs/feature-map.yaml` | 0 · scanned 5 · matched 5 · unmatched 0 |
| `pnpm install --frozen-lockfile` | 0 · `node_modules/.pnpm/node_modules/@types/react` 없음 |
| `pnpm --filter anchor typecheck` | 0 · error TS 0 |
| `node --test scripts/react-types-hoist.test.mjs` | 0 · tests 5 · pass 5 · fail 0 |
| `pnpm run check:pr` | 0 · PASS 5 · FAIL 0 |
| `git push origin HEAD:M1-1217-P` (pre-push 훅 포함) | 0 · origin/M1-1217-P = 016da34 |
| `gh pr checks 606` (push 후 약 40분) | pass: check(feature-map-check) 28s · changes-filter · docker-build-commerce-core · markers-and-forbidden · route / **pending: heavy-cloud** |

- heavy-mac-pos · heavy-mac-cd 는 아직 목록에 없습니다. `gh run view 49974517358` 기준으로 ci 실행 안에서 heavy-cloud 가 진행 중이었습니다. 이 두 검사는 heavy-cloud 다음에 도는 것으로 보입니다 → **미검증**.
- 로그(세션이 끝나면 지워질 수 있음): `/private/tmp/claude-501/s/780880458909/scratchpad/` 아래 `fmc.log` · `install.log` · `tc.log` · `hoist.log` · `checkpr.log` · `body.md`

## 선택지 / 채택 / 이유
- 선택지: A) main 에 merge · B) rebase 후 force-push
- 채택: A
- 이유: 이미 리뷰된 커밋 88a843f 를 그대로 두고, force-push 없이 되돌릴 수 있습니다.

## 이연
- 범위 밖으로 미룬 것(CI workflow · Dockerfile 주인 아님): nit 1(새 시험을 CI 에 묶기) · nit 3(cd-builder Docker 에 `.npmrc` 복사) · nit 5(precheck 가 feature-map-check 를 안 돌림)
- 끝낸 것: blocker 1 · nit 2 · nit 4
- 이연 순증감: 새로 미룬 것 3 − 끝낸 미룬 것 0 = **+3**. nit 1·3·5 는 리뷰에서 원장에 넣지 않은 관찰이었고, 이번에 이연으로 처음 적었습니다.
- 남은 확인: heavy-cloud · heavy-mac-pos · heavy-mac-cd 가 초록인지 머지 전에 `gh pr checks 606` 로 봅니다.
