R0-1219-KM · storeport #970 APPROVE · blocker 0 nit 2 · 본 head 174518de45866d3b12838d2741fb3e3a392d8143

**쉬운 말 결론**
1. **정말 되나**: 맥에서 Docker 없이 같은 차례를 따라 하니 끝까지 됐고, 틀린 곳은 찾지 못했다. 진짜 굽기는 아직 아무도 안 해 봤다. `main` 에 들어간 뒤 단추를 한 번 눌러야 안다.
2. **안전한가**: 그렇다. 손으로 눌러야만 돌고, 상자를 올리지 않고, 비밀값을 쓰지 않는다. 봇과 가게의 코드는 바뀌지 않았다.
3. **머지해도 되나**: 내용은 된다. 🔴 다만 지금은 안내서의 두 줄이 base 와 충돌해 GitHub 이 머지를 받지 않는다. 그 두 줄만 풀면 된다.

## 오케가 할 일

- `docs/careagent/go-live.md` 의 충돌을 푼다. 설정 파일 줄은 `OKE-1226-G-next` 것을, 상자 굽기 줄은 #970 것을 남긴다. 붙여 넣을 두 줄은 PR 리뷰에 있다.
- `main` 에 들어간 뒤 한 번 친다: `gh workflow run careagent-image.yml --ref main`

## 리뷰 주소

- https://github.com/CuriocityDevAi/storeport/pull/970#pullrequestreview-6533219012
- 올리기 전에 리포와 번호를, 올린 뒤에 주소가 `storeport/pull/970` 인지 확인했다.
- 같은 계정이라 승인 단추가 막혀 COMMENT 리뷰로 올렸다. 본문 첫 줄은 `판정: APPROVE`.

## 물은 것 넷

| 물음 | 답 |
| --- | --- |
| 손으로 누를 때만 도나 | 그렇다. `workflow_dispatch` 하나뿐. 이 가지의 실행 기록 0건 |
| 권한 · 비밀값 · 올리기 | 읽기 권한뿐. 비밀값 · login · push 없음 |
| Railway 와 같은 자리에서 굽나 | 그렇다. 저장소 뿌리에서, `railway.json` 이 가리키는 Dockerfile 로 |
| Dockerfile 에 틀린 곳 | 찾지 못했다. 꾸러미 · 산출물 자리 · 시작 명령을 따로 봤다 |

## nit

1. base 와의 문서 충돌(위 "오케가 할 일").
2. 나중에 이 워크플로 파일만 고치는 PR 에서는 이를 지키는 시험이 건너뛰어진다. `ci.yml` 의 `careagent_bot` 필터에 한 줄을 더하면 된다. `main` 에서는 늘 돈다.

## 돌려 본 것

임시 폴더에 head 를 풀어 돌렸다. PR 가지에는 push 하지 않았다.

| 명령 | 결과 |
| --- | --- |
| `pnpm install --prod --frozen-lockfile --ignore-scripts --filter "@storeport/careagent-brain..."`, 이어서 `--prod` 없이 | 둘 다 종료 0 |
| Dockerfile 의 `vite build` 셋(serve · migrate · config-cli) | 셋 다 종료 0 |
| 설정 없이 `serve.js` · `migrate.js` 띄우기 | 둘 다 "빠졌다" 는 맞는 까닭으로 종료 1 |
| 설치 대상을 linux/x64/musl 로 두고 설치 | 종료 0 · alpine 용 rollup · esbuild 가 골라짐 |
| `npx vitest run tests/go-live-guide.test.ts tests/serve-migrate.test.ts` | 종료 0 · 13 passed |
| 충돌을 푼 나무에서 `npx vitest run tests/go-live-guide.test.ts tests/shop-config.test.ts` | 종료 0 · 12 passed |
| `npx tsc --noEmit` (두뇌) | 종료 0 |

- **미검증**: 진짜 `docker build` · alpine 안에서 묶고 띄우기 · GitHub 에서 워크플로 돌리기 · Node 20 에서의 흉내(나는 26 으로 했고, 만든 허브는 20 으로 했다고 적었다) · `actionlint`(이 맥에 없다)
- 진짜 AI · 결제 · 메시지 0. 바깥 호출은 GitHub 과 꾸러미 내려받기뿐.

## 이연 순증감

- **+1**: 새로 미룬 것 1(nit 2 의 필터 한 줄) − 끝낸 것 0

## Kyu 확인 항목

- 도구: 없음. 손님과 가게 화면에 달라지는 것이 없다.
