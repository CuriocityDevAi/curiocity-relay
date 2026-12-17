M3-1217-J · storeport #606 CHANGES blocker 1 nit 5 · 본 head 88a843f437bc93b51bcee7cf25e99c2d22a86ca7

**쉬운 말 결론**
1. 새로 설치해도 늘 초록인가: 네. 두 번 새로 설치했고, 두 번 다 숨은 자리에 React 타입이 없었습니다. 네 앱의 타입 검사와 빌드도 모두 0이었습니다. 다만 이 PR 때문에 CI 검사 1개(feature-map-check)가 빨강이 됐습니다. 새 파일 2개를 기능 지도에 등록하지 않아서입니다. 그래서 CHANGES 입니다.
2. 앱마다 맞는 React 타입을 보나: 네. anchor 와 commerce-core 는 18.3.31 을, customer-display 는 19.3.0 을, wing 은 19.2.17 을 봅니다.
3. 배포 설치가 안 깨지나: 네. Railway Dockerfile 의 두 설치 단계를 같은 명령으로 흉내 냈고 둘 다 0이었습니다. CI 의 docker-build-commerce-core 도 pass 입니다.

막힌 것: blocker 1 을 고치려면 `docs/feature-map.yaml` 을 고쳐야 하는데, 이 파일은 M1-1217-P 의 파일 주인 범위 밖입니다. 오케가 범위를 넓혀 M1(또는 고침 허브)에 주어야 합니다. 고칠 내용은 `workspace-root` 노드 `files` 에 `.npmrc` 와 `scripts/react-types-hoist.test.mjs` 두 줄을 더하는 것입니다.

## 무엇을 봤나
- 리포 `CuriocityDevAi/storeport` · PR #606 · 가지 `M1-1217-P` · head `88a843f437bc93b51bcee7cf25e99c2d22a86ca7` (발부 head 와 같고, 리뷰 올리기 직전에도 바뀌지 않음)
- 먼저 읽은 것: PR #606 본문 · `r0/R0-1217-AA-report.md` nit 2 · `queue/m1/M1-1217-P.md`
- 리뷰 주소: https://github.com/CuriocityDevAi/storeport/pull/606#pullrequestreview-6384895509 (COMMENTED · commit 88a843f · 본문 첫 줄 `판정: CHANGES`)
  - `--request-changes` 는 "Can not request changes on your own pull request" 로 막혀서 COMMENT 리뷰로 올렸습니다.
  - 올리기 전에 리포 이름과 PR 번호를 두 번 확인했습니다(`gh pr view 606 -R CuriocityDevAi/storeport` · `gh repo view`).
  - 올린 뒤 주소가 `storeport/pull/606` 인 것을 확인했습니다.
- 시험한 곳: 새 워크트리 `~/projects/storeport-sim-wts/M3-1217-J-review` (`git worktree add --detach … 88a843f`, node_modules 없이 시작). 끝난 뒤 지웠습니다. 실제 POS, 개발 서버, Railway 는 건드리지 않았습니다. 코드는 고치지 않았습니다.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 1회차 | 2회차(모든 node_modules 지움) | main 65434d9 합친 트리(로컬만 · push 안 함) |
|---|---|---|---|
| `pnpm install --frozen-lockfile` (pnpm 9.15.0) | 0 | 0 | 0 |
| `readlink node_modules/.pnpm/node_modules/@types/react` (react-dom 도) | 없음 | 없음 | 없음 |
| 앱이 보는 @types/react (anchor / cd / wing / commerce-core) | 18.3.31 / 19.3.0 / 19.2.17 / 18.3.31 | 같음 | 같음 |
| `pnpm --filter anchor typecheck` | 0 · error TS 0 | 0 · 0 | 0 · 0 |
| `pnpm --filter anchor build` | 0 | 0 | 0 |
| `pnpm --filter customer-display typecheck` | 0 | 0 | 0 |
| `pnpm --filter wing typecheck` | 0 | 0 | 0 |
| `pnpm --filter commerce-core typecheck` | 0 | 0 | 0 |
| `pnpm --filter commerce-core build` | 0 | 0 | 0 |
| `node --test scripts/react-types-hoist.test.mjs` | 0 · 4/4 | 0 · 4/4 | 0 · 4/4 |
| `node --test 'apps/anchor/tests/**/*.test.ts'` | 0 · 36/36 | 0 · 36/36 | 0 · 36/36 |

| 그 밖의 확인 | 결과 |
|---|---|
| lockfile `packages:` 이름@버전 목록 (main ↔ head) | 2360 ↔ 2360 · diff 0 |
| lockfile `snapshots:` 이름@버전 집합 | 2360 ↔ 2360 · diff 0. 바뀐 것은 peer 접미사뿐입니다. 짝도 맞습니다: react 18.3.1 ↔ @types/react 18.3.31, react 19.1.0(wing) ↔ 19.2.17, cd ↔ 19.3.0 |
| eslint-import-resolver-typescript / eslint-plugin-import / eslint-module-utils | 버전은 같고 peer 표기만 풀어서 다시 쓰였습니다 · 무해 |
| `pnpm.packageExtensions` | 20개 라이브러리 · 모두 `@types/react: "*"` optional peer |
| 바뀐 파일 | `.npmrc`(새로) · 루트 `package.json`(pnpm 칸만) · `pnpm-lock.yaml` · `scripts/react-types-hoist.test.mjs`(새로). 앱 코드, 앱 버전 범위, CI workflow 는 바뀌지 않았습니다 |
| 망가뜨리기: `.npmrc` 를 빼고 새로 설치 → hoist 시험 (scratch · 커밋 안 함 · 되돌림) | 설치 0 · 숨은 자리에 18.3.31 이 생김 · 시험 **exit 1 (pass 1 · fail 3)**: 빨강을 잘 잡습니다. 같은 상태에서 anchor typecheck 는 0 |
| Railway 흉내: cd-builder `pnpm install --filter "customer-display..." --frozen-lockfile` → `build:web` | 0 → 0 |
| Railway 흉내: commerce-core `pnpm install --frozen-lockfile --ignore-workspace` (Dockerfile 과 같이 package.json, 자기 lock, 자기 .npmrc 만 복사) | 0 |
| `pnpm run check:pr` (head 그대로) | 1 · PASS 4 · FAIL 1 (origin/main 2커밋 뒤처짐) |
| `pnpm run check:pr` (main 합친 트리) | 0 · PASS 5 · FAIL 0 |
| `git merge-tree --write-tree origin/main HEAD` (main=65434d9) | 0 · 충돌 없음 |
| `gh pr checks 606` | **check(feature-map-check) fail** · 나머지 7개 pass: changes-filter, docker-build-commerce-core, heavy-cloud 48m31s, heavy-mac-cd, heavy-mac-pos, markers-and-forbidden, route |
| feature-map-check 를 직전 PR #600~#605 에서 | 6개 모두 SUCCESS. 늘 빨강이던 검사가 아니고, 이 PR 탓입니다 |
| 로컬 `node scripts/feature-map-check.mjs --diff <4파일>` | 1 · unmatched `.npmrc`, `scripts/react-types-hoist.test.mjs` |

로그는 scratchpad(`/private/tmp/claude-501/s/138619183266/scratchpad/` 아래 `r1/`, `r2/`, `merged/`, `rail-*.log`, `break-test.log`, `checkpr-*.log`)에 있습니다. 세션이 끝나면 지워질 수 있습니다.

## blocker
1. CI `check`(feature-map-check) FAIL: https://github.com/CuriocityDevAi/storeport/actions/runs/49964022192/job/154005915730. 새 파일 2개가 `docs/feature-map.yaml` 에 등록되어 있지 않습니다. 이 검사는 ruleset 필수 검사는 아닙니다(필수는 route, markers-and-forbidden, changes-filter, heavy-mac-pos, heavy-mac-cd). 그래도 발부의 blocker 정의가 "CI 빨강"이라서 blocker 로 셌습니다.

## nit
1. 새 시험 `scripts/react-types-hoist.test.mjs` 가 CI 에 묶여 있지 않습니다. 손으로만 돌립니다.
2. hoist 시험이 commerce-core(18) 는 보지 않습니다. 손으로 `tsc --listFiles` 를 돌려 보니 18.3.31 만 읽었습니다.
3. Railway cd-builder 단계는 루트 `.npmrc` 를 COPY 하지 않습니다. 그래서 Docker 안에서는 숨은 자리에 @types/react 19.3.0 이 그대로 생깁니다. `build:web`(expo export) 은 tsc 를 돌리지 않으므로 지금은 무해합니다(흉내 빌드 0).
4. 가지가 main 보다 2커밋 뒤입니다. 충돌은 없고 합친 트리도 초록이므로 머지 전에 update-branch 하면 됩니다. 머지하면 `railway.json` watchPatterns(루트 `package.json`, `pnpm-lock.yaml`)에 걸려 commerce-core 가 다시 빌드·배포됩니다. commerce-core 는 자기 lock 으로 설치하므로 내용은 바뀌지 않습니다.
5. 로컬 `check:pr`(precheck) 는 feature-map-check 를 돌리지 않습니다. 그래서 PR 본문의 precheck 는 PASS 5 였지만 CI 는 빨강입니다. PR 범위 밖의 도구 빈틈입니다.

## 선택지 / 채택 / 이유
- 선택지: A) feature-map-check 는 필수 검사가 아니므로 APPROVE + nit · B) "CI 빨강"을 blocker 로 보고 CHANGES · C) 리뷰어가 직접 feature-map 을 고침
- 채택: B
- 이유: 발부의 blocker 정의가 "CI 빨강"이고, 직전 PR 6개는 모두 초록이었으므로 이 PR 이 만든 빨강입니다. C 는 "코드 수정 금지"에 걸립니다. 설치 쪽 고침 자체는 실측으로 맞았고, 남은 일은 두 줄 등록뿐입니다.

## 이연 순증감
- 새로 미룬 것 0 − 끝낸 미룬 것 0 = **0**
- nit 1, 2, 5 는 원장에 넣지 않은 관찰입니다. 오케가 판단합니다.
- 어설션 파일: 리뷰만 하는 일이라 더하지 않았습니다(코드 수정 금지).
