M2-1219-HD · storeport #933 · acdd1d3e · G7 · 굽기 미검증(이 맥에 Docker 없음) · 메모리 쉴 때 약 134 ~ 139 MB(맥에서 잼) · 남은 것 3

## 쉬운 말 결론
1. 봇을 담을 상자 파일, 올릴 곳의 설정 파일, DB 를 준비하는 `migrate` 명령을 만들었습니다. 어디에도 올리지 않았고 든 돈은 없습니다.
2. 이 맥에 Docker 가 없어 상자를 직접 굽지 못했습니다. 대신 같은 단계를 임시 폴더에서 따라 해 봤고, 봇이 떠서 `/health` 에 200 을 주고 끄라고 하면 3 ~ 4초에 바르게 꺼졌습니다.
3. 봇이 쉴 때 쓰는 메모리는 약 140 MB 로, 계획서가 어림한 0.5 GB 안입니다. 글을 처리하는 동안의 메모리는 아직 모릅니다.

## 🔴 먼저 볼 것
- **상자 굽기 · 상자 크기 · 상자 안 메모리는 미검증입니다.** Docker 가 있는 곳에서 저장소 뿌리에서 `docker build -f apps/careagent-brain/Dockerfile .` 을 한 번 돌려야 합니다.
- **이 PR 에는 CI 가 돌지 않습니다.** `ci.yml` 은 base 가 `main` 인 PR 만 봅니다. "CI 초록 뒤 머지" 를 이 PR 로는 볼 수 없습니다.
- **G6(M0-1219-HC)과 부딪힐 수 있습니다.** `tests/serve.test.ts` 의 "아직 없는 명령 둘" 시험에서 `migrate` 를 뺐는데, G6 도 같은 시험에서 `config-cli` 를 빼야 합니다.

## 한 것
- `src/serve/migrate.ts` · `Dockerfile` · `railway.json` · 새 시험 `tests/serve-migrate.test.ts` · 고친 시험 `tests/serve.test.ts`
- PR base = `OKE-1226-G-next` · 원격 커밋이 내 HEAD 와 같음(`git ls-remote` 로 확인) · 머지 안 함

## 돌린 것
| 무엇 | 결과 |
| --- | --- |
| `vitest run tests/serve-migrate.test.ts tests/serve.test.ts` | 23개 통과 · 실패 0 |
| `tsc --noEmit`(careagent-brain) | 오류 0 |
| `node --test scripts/one-road.test.mjs` | 36개 통과 · 실패 0 |
| `naming-check.sh` | 통과 |
| `git push`(훅 켠 채) | 종료 0 |
| `railway.json` 을 Railway 공개 스키마로 검사 | 맞음 · 모르는 칸 0 |
| lint | 안 돌았음. 이 패키지에 lint 명령과 eslint 설정이 없음 |

## 잰 것 (macOS · Node 20.20.2 · 임시 Postgres · Dockerfile 단계를 손으로 따라 함)
| 무엇 | 값 |
| --- | --- |
| `migrate` 첫 번째 · 두 번째 | 둘 다 종료 0 · 26개 · 최대 약 70 MB |
| 봇, 스위치 모두 꺼짐 | `/health` 200 · 약 134 MB · SIGTERM 뒤 3초에 종료 0 |
| 봇, 손님 길만 켬(가짜 주소) | `/health` 200 · 약 139 MB · SIGTERM 뒤 4초에 종료 0 |
| 띄울 때 쓰는 `node_modules` | 115 MB |

## 내기 전에
- Railway 에 무엇을 만들거나 바꿈: 없음. Railway CLI 를 부르지 않았고 공개 스키마 파일만 내려받아 읽었습니다.
- 열쇠 값이 파일에 들어감: 없음. 열쇠 이름 여덟 개가 `Dockerfile` 과 `railway.json` 에 없고 `ARG` 가 없는 것을 시험으로 막았습니다. 틀린 DB 주소를 줘도 값이 화면에 나오지 않는 것도 시험합니다.

## 고른 것
- 묶기: TypeScript 를 그대로 띄우지 않고 파일 하나로 묶었습니다. 운영 상자에 개발 도구가 들어가지 않습니다.
- 묶는 도구: `vite-node` 가 데려온 vite 를 써서 `package.json` 을 고치지 않았습니다. `vite-node` 를 빼면 상자 굽기가 멈춥니다.
- 정규식 옵션(`--regexp-interpret-all`): 켰습니다. Node 20 이 큰 한국어 정규식에서 10 ~ 50초 멈춘다는 `vitest.config.ts` 의 기록 때문이고, 이번에 따로 재지는 않았습니다.

## 다음 일감으로 (남은 것 3)
1. Docker 가 있는 곳에서 상자를 굽고 크기와 메모리를 잰다.
2. 글을 처리할 때와 진짜 AI 를 켰을 때의 메모리를 잰다(G11 과 함께). 그 값으로 계획서 6절을 고친다.
3. Railway 를 만들 때 상자 설정이 `apps/careagent-brain/railway.json` 을 가리키는지 본다. 뿌리의 `railway.json` 은 주문 서버 것이다.

## 이연 순증감
새로 미룬 것 2(위 1 · 2) − 끝낸 미룬 것 1(`migrate` 명령 자리) = **+1**. 3번은 계획서에 이미 있던 것이라 세지 않았습니다.
