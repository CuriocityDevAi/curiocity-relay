R0-1219-N · relay #355 CHANGES · blocker 1 nit 4 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 7f307beb179bb78d0c78e26e13b6fbb781ce9fd4

쉬운 말 결론
- 정말 되나: 지난번에 뚫렸던 네 자리는 모두 막혔다. 그런데 앱 설정 파일을 특이하게 두거나 가리키면 장치가 그 파일을 못 알아보고, 진짜 모양 값이 아직 앱에 닿는다.
- 전과 똑같은가/안전한가: 전보다 안전하다. 새로 찾은 길은 모두 드문 모양이고, 지금 CareAgent 설정에는 없으며 아직 어떤 앱에도 연결되지 않아 지금 새는 것은 없다.
- 머지해도 되나: 발부서 기준으로는 아직 안 된다. 방식은 그대로 두고 `isolate.mjs` 의 설정 알아보기와 인자 검사만 고치면 된다.

Kyu 확인 항목: 없음(아직 어떤 앱에도 연결하지 않음).

## 오케가 정할 것
- (가) 고치고 머지 — 권장. 고칠 곳이 한 파일이고, 리뷰에 제안 4가지를 적었다.
- (나) "못 막는 것" 표에 적고 머지 — 지금 새는 것은 없지만, 앱을 붙일 때 사람이 그 줄을 봐야 한다.

## PR 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6424894986
- `curiocity-relay/pull/355` 맞음 · 올리기 직전 리포 · 번호 · head 다시 확인 · COMMENT 리뷰(첫 줄 `판정: CHANGES`)

## 실제로 친 명령 · 종료 코드
- `node atk.mjs <wrangler 3.114.17>` 40가지 → 0 (그중 `n_names` 는 제 설정이 틀려 안 떠서 고쳐 다시 → 0)
- `node atk.mjs <wrangler 4.176.0>` 11가지(지난 네 길 + 새 길 7) → 0 · 0
- `node --test sim/core/fakes/__tests__/…` ×5 → 0 ×5 · 75/75 ×5. 한 번에 다 돌리지 않고 wrangler 시험 12개와 나머지 63개를 두 묶음으로 나란히 돌림
- `cd sim && npm run test:unit` 1회 → 0 · 파일 56개 · 695/695 · 문제 0건
- `bash scripts/sim-charter-check.sh --mode report` → head 36 · main 36
- `git merge-tree --write-tree origin/main HEAD` → 충돌 0
- 로그: /private/tmp/claude-501/s/208520200650/scratchpad 안 a3.log · b1.log · b2.log · b3.log · wr1~5.log · rest1~5.log · unit.log
- 리뷰용 worktree 지움(커밋 없음) · 남은 임시 폴더 0 · 실채널 · 상시 서버 쓰기 0 · 진짜 LLM · WhatsApp · 결제 호출 0

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)

## 리뷰 전문

판정: CHANGES

R0-1219-N · 새 방식 두 번째 판정 · 본 head `7f307beb179bb78d0c78e26e13b6fbb781ce9fd4` · blocker 1 · nit 4

지난번 네 길은 모두 막혔고 남길 칸 목록 방식도 맞다. 다만 **설정을 목록에 태우기 전 단계**(어느 파일이 wrangler 설정인지 알아보기 · 인자 읽기)에서 빠지는 길이 남아, `launch` 로 띄워도 진짜 모양 값이 닿는다. "못 막는 것" 표에도 없다.

## blocker 1 — 설정으로 알아보지 못한 파일은 원본 그대로 복사되어 값이 닿는다
진짜 `wrangler dev` 로 재현(지어낸 값 · `.invalid` · 워커가 받은 값을 스스로 보고).

| 길 (모두 리포 안 설정) | 3.114.17 | 4.176.0 | 원인 |
|---|---|---|---|
| `--cwd conf --config my.toml` · 설정에 `[[hyperdrive]] localConnectionString` 만 있고 `vars` · `compatibility_date` 글자가 없음(날짜는 인자로) | **닿음** | **닿음** | `nameConfigs` 가 `--config` 를 `--cwd` 기준으로 풀지 않아 파일을 못 찾고 지나간다 + `isWorkerConfig` 가 내용으로 못 알아본다 |
| 같은 설정을 `npm run dev`(`wrangler dev --config conf/my.toml`)로 | **닿음** | **닿음** | `isWorkerConfig` 가 못 알아본다 |
| `--cwd node_modules/cfg --config app.json` 의 `vars` | **닿음** | **닿음** | 첫 줄과 같음 + 패키지 안 `.json` 은 이름으로만 본다 |
| 같은 설정을 `npm run dev`(`--config node_modules/cfg/app.json`)로 | **닿음** | **닿음** | 패키지 안 `.json` 은 이름으로만 본다 |
| `--config conf/prod-toml` 의 `[vars]` | **닿음** (`TOY_WA_TOKEN` 이 진짜 모양) | 설정으로 안 읽음 | wrangler 3 은 점 없이 `endsWith("toml")` 로 보는데 `CONFIG_EXT` 는 `.toml` 만 본다 |

- 첫 줄의 설정도 `--cwd` 없이 `--config conf/my.toml` 로 바로 지목하면 잘 멈춘다. 빠지는 것은 위의 모양들이다.
- `vars` 가 닿은 세 줄은 wrangler 로그에도 그 값이 찍힌다.
- 표의 `package.json` 줄은 `--var 이름:값` 과 **리포 밖** 설정만 말한다. 위는 리포 안 설정이라 본문의 "이름이 `wrangler.*` 가 아니어도 내용으로 알아본다"와 다르다.

같은 검사에서 빠지는 인자도 두 가지 있다(3.114.17 · 4.176.0 둘 다 닿음).
- `--persist-to /리포 밖/state`: 그 안의 로컬 KV 값이 앱에 닿는다. 리포 밖 폴더인데 멈추지 않는다.
- `sh -c "wrangler dev … --var 이름:값"`: 값 인자 검사가 `sh -c` 글 안을 보지 않는다(`--config` 검사는 본다).

**정도**: 모두 드문 모양이다. 지금 CareAgent 설정에는 하나도 없고 아직 어떤 앱에도 연결되지 않아 지금 새는 것은 없다. 발부서 기준 "새 길로 닿는 경우를 찾음(표에 적힌 한계 밖)"에 해당해 blocker 로 둔다.

**제안**(돌려 보지는 않음):
1. `--config` 는 `--cwd` 가 있으면 그 폴더 기준으로도 푼다. 지목한 설정을 못 찾거나 확장자를 모르면 지나가지 말고 멈춘다.
2. 리포 안 `.toml` · `.json(c)` 은 `hyperdrive` · `localConnectionString` 같은 글자로도 알아본다. 패키지 안 `.json` 은 `compatibility_date` 가 있으면 설정으로 본다. 못 바꾼 설정은 지금처럼 복사본에서 빠지므로 안전한 쪽으로 틀린다.
3. 리포 밖 전체 경로 검사에 `--persist-to` 를 넣고, 값 인자 검사를 `sh -c` 글 안에도 쓴다.
4. 위 줄들을 시험으로. 일부러 안 막는 것은 "못 막는 것" 표에 한 줄.

## nit
1. `--define 이름:값` 을 `launch` 에 바로 주면 닿는다(3.114.17). 설정의 `define` 은 멈추는데 인자는 통과한다. `VALUE_ARG` 에 한 낱말.
2. `--persist-to state` 처럼 **리포 안** 폴더에 둔 로컬 DB 는 복사본에 같이 들어가 닿는다(`.wrangler` 는 빠진다). `secrets.json` 과 같은 종류라 표에 한 줄.
3. 남는 칸의 글(`kv_namespaces.id` · `database_name` · `database_id`)은 앱에는 안 닿지만 wrangler 로그에 찍힌다. 비밀이 들어갈 자리는 아니다.
4. 지나치게 막는 경우: `[env.production.define]` 만 있어도 dev 로 못 뜨고, `[ai]` 바인딩 앱과 hyperdrive 앱은 가짜를 넣을 칸이 없어 아예 못 뜬다. 본문에 적힌 선택이고 까닭도 나오지만, Postgres · Workers AI 앱을 붙이기 전에 길이 필요하다.

## 지난 지적 대조 (R0-1219-J)
| 지적 | 결과 | 근거 |
|---|---|---|
| hyperdrive `localConnectionString` | 풀림 | 멈춤(3 · 4) · `[[env.dev.hyperdrive]]` 도 멈춤(3) |
| `--config` 리포 밖 | 풀림 | 멈춤(3 · 4) |
| `--config node_modules/cfg/my.toml` | 풀림 | 뜸 · 가짜 값만(3 · 4) |
| 뿌리가 `node_modules` 안 | 풀림 | 뜸 · 가짜 값만(3 · 4) |
| nit 1 `package.json` 의 `--var` | 풀림 | 표에 한 줄(지금도 닿음 · 적힌 그대로) |
| nit 2 pnpm `NODE_PATH` | 풀림 | 표에 한 줄 |
| nit 3 흔들리는 시험 | 풀림 | 최대 5초 기다림 · 이번 5회 모두 초록 |
| nit 4 까닭 없는 링크 설정 | 풀림 | 두 경우 모두 까닭 한 줄과 함께 멈춤 |
| nit 5 `define` 등 표의 나머지 | 풀림 | 설정의 `define` 은 이제 멈춤 |

## 새로 해 봤는데 안 닿은 것 (3.114.17)
`.wrangler/deploy/config.json` 이 가리키는 설정 · `.wrangler/state` 의 로컬 KV · 남길 칸 안에 값 숨기기(`jsx_factory` · KV id · D1 이름/id — 앱에는 안 닿음, nit 3) · 코드가 `.dev.vars` 를 글로 import(안 뜸). `account_id` · `routes` · `observability` · `placement` · `limits` · `tail_consumers` · KV 가 있는 보통 설정은 잘 뜬다.
견준 원래 앱 폴더는 그대로였다(`--persist-to state` 한 건은 장치 없이 먼저 띄운 실행도 같은 폴더를 쓰므로 가릴 수 없음). 끝난 뒤 임시 복사본 0.

## 시험
- `sim/core/fakes/__tests__/*.test.mjs` ×5 → exit 0 ×5 · 75/75 ×5. 서로 겹치지 않는 두 묶음(wrangler 12 · 나머지 63)을 나란히 돌림 · 남은 임시 폴더 0
- `cd sim && npm run test:unit` 1회 → exit 0 · 파일 56개 · 695/695 · 바닥 값 695 · 문제 0건
- CI charter · sim-unit · dup-gate 초록(sim-e2e 건너뜀) · origin/main 과 충돌 0

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과 · 5 통과(헌장 TOTAL 36)

## 미검증
작업자의 망가뜨리기 2종은 다시 안 돌림 · linux 는 CI 까지만 · 진짜 CareAgent 앱은 안 띄움

🤖 Generated with [Claude Code](https://claude.com/claude-code)
