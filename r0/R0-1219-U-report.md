R0-1219-U · relay #355 CHANGES · blocker 2 nit 3 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 741435a7f06865345de02d363db5c25b4a9754e5

쉬운 말 결론
- 정말 되나: 허락한 파일만 복사하는 방식으로 정말 바뀌었고, 지난번에 뚫린 다섯 길은 모두 막혔다. 그런데 `npm run` 으로 띄우는 길에서 진짜 모양 값이 앱에 닿는 새 길 2가지를 찾았다.
- 전과 똑같은가/안전한가: 전보다 안전하다. 새 길은 둘 다 드문 모양이고, 아직 어떤 앱에도 연결되지 않아 지금 새는 것은 없다.
- 머지해도 되나: 발부서 기준으로는 아직 안 된다. 방식은 그대로 두고 `npm run` 의 낱말 검사만 고치면 된다.

Kyu 확인 항목: 없음(아직 어떤 앱에도 연결하지 않음).

## 오케가 정할 것
- (가) 고치고 머지 — 권장. 고칠 곳이 `launch-args.mjs` 와 `allow-files.mjs` 두 곳이고 리뷰에 제안을 적었다.
- (나) "못 막는 것" 표에 적고 머지 — 지금 새는 것은 없지만, 앱을 붙일 때 사람이 그 줄을 봐야 한다. 첫 번째는 검사가 빠진 자리라 표보다 고치는 쪽이 맞다.

## PR 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/355#pullrequestreview-6425732940
- `curiocity-relay/pull/355` 맞음 · 올리기 직전 리포 · 번호 · head 다시 확인 · COMMENT 리뷰(첫 줄 `판정: CHANGES`)

## 실제로 친 명령 · 종료 코드
- `node atk.mjs <wrangler 3.114.17>` 21가지(지난 다섯 길 포함) → 0
- `node atk.mjs <wrangler 4.176.0>` 9가지(지난 다섯 길 포함) → 0
- `node node.mjs` 28가지(복사 허락 · 스크립트 · 인자 · 링크 · 패키지) → 0
- `node --test sim/core/fakes/__tests__/…` ×5 → 0 ×5 · 85/85 ×5. 한 번에 다 돌리지 않고 wrangler 시험 19개와 나머지 66개를 두 묶음으로 나란히 돌림
- `cd sim && npm run test:unit` 1회 → 0 · 파일 56개 · 705/705 · 문제 0건
- `node copy.mjs` 로 sample-toy · CareAgent(storeport 841df26) 복사만 → 빠진 것 6개 · 4개
- `bash scripts/sim-charter-check.sh --mode report` → head 36 · main 36
- `git merge-tree --write-tree origin/main HEAD` → 0(충돌 없음)
- 로그: /private/tmp/claude-501/s/488473017960/scratchpad 안 w3.log · w4.log · node.log · wr1~5.log · rest1~5.log · unit.log
- 리뷰용 worktree 지움(커밋 없음) · 남은 임시 폴더 0 · 실채널 · 상시 서버 쓰기 0 · 진짜 LLM · WhatsApp · 결제 호출 0
- 걸린 시간 약 7분

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0)

## 리뷰 전문

판정: CHANGES

R0-1219-U · 새 방식 세 번째 판정 · 본 head `741435a7f06865345de02d363db5c25b4a9754e5` · blocker 2 · nit 3

방식은 정말 바뀌었다. 앱 리포 파일은 확장자 허락 목록으로만 복사되고, 지난 다섯 길은 wrangler 3 · 4 모두 **0/5**다. 남은 것은 복사가 아니라 **`npm run` 길의 낱말 검사**다. 여기로 원래 폴더 · 리포 밖 파일의 값이 앱에 닿고, "못 막는 것" 표에도 없다.

## blocker 1 — `npm run x -- /전체/경로` 의 첫 낱말은 검사하지 않고 그대로 넘긴다
`launch-args.mjs` 의 `strict()`: `if (words++) locate(a, base)` 는 첫 낱말을 `dev` 같은 wrangler 명령으로 보고 건너뛴다. 그런데 `npm run` 길에서는 명령이 이미 스크립트 안에 있어, 첫 낱말이 **경로**다. 원래 경로가 복사 자리로 바뀌지도, 멈추지도 않는다.

재현(지어낸 값 · 스크립트는 낱말뿐인 `wrangler dev` / `node app.mjs`):

| `launch` 인자 | 결과 |
|---|---|
| `npm run dev -- <리포>/src/w.js` (코드가 `../conf/prod.json` 을 import) | **닿음** (3.114.17 · 4.176.0) |
| `npm run dev -- <리포 밖>/w.js` (옆의 `prod.json` 을 import) | **닿음** (3.114.17 · 4.176.0) |
| `npm start -- <리포>/conf/prod.json` (node 앱) | **닿음** |
| `npm start -- <리포 밖>/prod.json` (node 앱) | **닿음** |
| 견줌: `node app.mjs <리포>/conf/prod.json` · `--settings=<리포>/…` · `<리포 밖>/prod.json` | 멈춤 |

같은 경로를 `node` 로 바로 주면 멈추므로, 일부러 남긴 한계가 아니라 빠진 것으로 보인다. 표의 "앱이 원래 폴더를 전체 경로로 직접 엶"은 앱 코드가 여는 경우이고, 이것은 장치가 받은 인자다. `hub.mjs` 주석의 "command · args 의 리포 경로는 복사본 경로로 바뀐다"와도 다르다.

**제안**(돌려 보지 않음): `npm run` 에서 부를 때는 첫 낱말도 `locate` 에 태운다(예: `strict(rest, dir, 1)` 로 `words` 를 1 에서 시작). 위 네 줄을 시험으로.

## blocker 2 — 스크립트의 "낱말"에 값이나 전체 경로가 들어간다
`PLAIN_WORD` 는 `:` `/` `@` 를 허락해, 인자 없는 스크립트도 값을 실어 나른다.

| `package.json` 스크립트 | 결과 |
|---|---|
| `node app.mjs postgres://u:<진짜 모양>@db.invalid/x` | **닿음** (인자 · npm 이 넣는 환경 변수 · 복사된 `package.json`) |
| `node app.mjs <진짜 모양 토큰>` | **닿음** |
| `node app.mjs <리포>/conf/prod.json` | **닿음** (원래 폴더 파일을 읽음) |

**제안**: 주소 모양(`://` · `@` 앞의 `:`)과 `/` 로 시작하는 낱말이 있으면 다른 인자처럼 멈춘다. 그냥 낱말인 토큰은 모양으로 가릴 수 없으니 "못 막는 것" 표에 "스크립트에 낱말로 적은 값" 한 줄.

**정도**: 둘 다 드문 모양이고 아직 어떤 앱에도 연결되지 않아 지금 새는 것은 없다. 발부서 기준 "새 길로 닿는 경우(표 밖)"라 blocker 로 둔다. 방식을 다시 바꿀 일은 아니다.

## nit
1. 표의 패키지 줄은 `.json` · 확장자 없는 파일만 말하는데, 실제로는 `.yaml` · `.pem` · `prod.env`(점으로 시작하지 않는 이름)도 복사되어 읽힌다. "toml · jsonc · `wrangler*.json` · 값 파일 이름을 뺀 모든 파일"로 고치면 맞다.
2. `node_modules/cfg/app.json` 이 앱 리포의 `conf/secrets.json` 이나 리포 밖 json 을 가리키는 **파일 링크**면 그 내용이 복사된다. 앱 자리에서는 빠지는 파일이 패키지 링크로 들어온다. 폴더 링크(workspace)는 잘 걸러진다.
3. 정적 파일(`.html` 등) 안의 값도 그대로 들어간다. "코드에 박힌 값" 줄에 "정적 파일 포함"을 붙이면 좋다.

## 지난 blocker 다섯 길
| 길 | 3.114.17 | 4.176.0 |
|---|---|---|
| `--cwd conf --config my.toml`(hyperdrive) | 멈춤 | 멈춤 |
| 같은 설정을 `npm run dev` 로 | 멈춤 | 멈춤 |
| `--cwd node_modules/cfg --config app.json` | 뜸 · 가짜 값만 | 뜸 · 가짜 값만 |
| 같은 설정을 `npm run dev` 로 | 멈춤 | 멈춤 |
| `--config conf/prod-toml` | 뜸 · 가짜 값만 | 멈춤(장치 없이도 안 뜸) |

`--persist-to`(리포 밖) · `sh -c "… --var"` 도 3 · 4 에서 멈춤. `--define` · `--persist-to`(리포 안)는 3 에서 멈춤.

## 방식 확인 · 안 닿은 것
- 허락 목록에 없는 파일 16가지(toml · json · jsonc · yaml · yml · `prod.env` · `Procfile` · `credentials` · pem · txt · sqlite · ini · sh · `.js.bak` · `.js.map` · `.hidden`): **복사 0/16**. `package.json` 의 `config` · 모르는 칸 · `A=값` 스크립트도 빠진다.
- 코드(`.ts`)에 적은 값은 닿는다. 표의 "코드에 박힌 값" 그대로다.
- 인자 꼴 `--config=` · `-c=` · `-cconf/…` · `--envFile` · 링크 폴더 안 설정: 멈추거나 가짜 값만(3.114.17).
- 앱 자리의 링크: `s.js → s.json` · 리포 밖 파일 · 리포 밖 폴더 모두 복사 안 됨.
- 오류 글과 wrangler 로그에 값 0. 원래 앱 폴더는 그대로(`--persist-to state` 한 건은 장치 없이 먼저 띄운 실행이 같은 폴더를 쓰므로 가릴 수 없음). 남은 임시 폴더 0.

## 지나치게 막는지 (복사만)
- CareAgent(storeport `841df26` 의 `apps/care-agent`): 빠진 것 4개(`.gitignore` · `scripts/deploy.sh` · `tsconfig.json` · `wrangler.toml`). 코드 파일은 빠진 것 없음. 원래 리포 상태 그대로.
- `sample-toy`: 빠진 것 6개. 모두 설계심용 json · yaml · sh 이고 셋을 `fake_files` 에 적으니 3개로 줄었다.

## 시험
- fakes 전체 ×5(겹치지 않는 두 묶음 66 + 19 를 나란히) → exit 0 ×5 · 85/85 ×5 (wrangler 는 3.114.17)
- `cd sim && npm run test:unit` 1회 → exit 0 · 파일 56개 · 705/705 · 바닥 값 705 · 문제 0건
- CI charter · sim-unit · dup-gate 초록(sim-e2e 건너뜀) · origin/main 과 충돌 0

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과 · 5 통과(헌장 TOTAL 36 · main 36)

## 미검증
작업자의 망가뜨리기 2종 · CareAgent 코드 묶기(27개)는 다시 안 돌림 · 묶음 시험을 wrangler 4 로는 안 돌림(위 표의 길만 따로 확인) · linux 는 CI 까지만 · 진짜 CareAgent 앱은 안 띄움

🤖 Generated with [Claude Code](https://claude.com/claude-code)
