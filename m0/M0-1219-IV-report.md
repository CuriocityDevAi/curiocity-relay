M0-1219-IV · storeport #1045 CHANGES · blocker 1 nit 5 · 본 head e0b66481eec66e274093651a225e51e4fb0cb4d3

**쉬운 말 결론**
1. 정말 되나: Docker 없이 따라 지어 보니 Wing 이 지어지고 뜬다(health 200 · 첫 화면 200). 진짜 Docker 로 굽는 것은 여전히 미검증이고, 첫 진짜 굽기는 Railway 에서 한다.
2. 안전한가: 손님 화면 · 돈 · 주문 서버에는 나빠지는 것이 없다. 다만 새 CI 잡의 한 줄이 기존 시험 하나를 빨갛게 만든다(CI 가 그 시험을 돌리지 않아 초록으로 보였다).
3. 머지해도 되나: 아직 아니다. 그 한 줄만 고치면 된다(고칠 줄은 리뷰에 있고, 복사본에서 초록을 확인했다). 머지 전에 Kyu 가 주문 서버의 Railway 칸을 먼저 봐야 한다.

## Kyu 확인 항목
- **Wing**: 고친 #1045 가 머지된 뒤 `docs/runbooks/wing-deploy.md` 대로 칸 5개를 바꾸고, Wing 주소 뒤 `/health.json` 의 `version` 이 새 커밋 앞 8자인지 본다.
- 🔴 **그보다 먼저, 주문 서버 상자의 Settings**: Railway 문서에 따르면 2027-01-01 부터 `railway.json` 을 읽지 않고, 그 값은 화면에 복사되지 않는다. 화면의 칸이 비어 있으면 main 의 모든 커밋이 배포를 걸고, Dockerfile 을 찾지 못한다. 그 짓기는 실패하고 옛 판이 남을 가능성이 크다(추정). Railway 화면은 볼 수 없어 지금 값은 모른다.

| 칸 | 있어야 할 값 |
|---|---|
| Root Directory | 비움 |
| Dockerfile Path | `apps/commerce-core/Dockerfile` (칸이 없으면 변수 `RAILWAY_DOCKERFILE_PATH`) |
| Watch Paths | 뿌리 `railway.json` 의 `watchPatterns` 전부 + `packages/receipt-view-model/**` |
| Healthcheck Path | `/health` |
| Custom Build / Start Command | 비움 |

- **상담봇 상자가 이미 있다면**: Dockerfile Path `apps/careagent-brain/Dockerfile` · Pre-deploy Command `node dist/serve/migrate.js` · Healthcheck `/health` · 나머지는 `apps/careagent-brain/railway.json` 의 값. Pre-deploy 가 빠지면 DB 바꾸기가 돌지 않는다.

## Blocker
- **B1** `.github/workflows/ci.yml` 의 `wing-image` 가 가벼운 러너를 직접 적었다. `light-fallback.test.sh` 가 이것을 금지한다: main 36/36 → PR 35/36. 다른 가벼운 잡과 같은 `runs-on` 한 줄로 바꾸면 36/36.

## Nit
1. iMac 이 꺼져 클라우드로 넘긴 실행에서는 `wing-image` 가 건너뛰어진다.
2. 안내서: 머지 직후 Wing 배포 하나가 실패하는 것은 정상이라는 한 줄.
3. 안내서: Dockerfile Path 칸이 없을 때 쓸 변수 이름.
4. 안내서: Wing 의 Custom Build / Start Command 가 비어 있는지 확인.
5. `railway-watch-paths.md` 의 "정본 = railway.json" 이 곧 틀린 말이 된다. 붙여넣기 목록에 `apps/customer-display/**` 도 빠져 있다.

## 돌린 것
| 명령 | 종료 | 결과 |
|---|---|---|
| `node scripts/wing-image-check.mjs` (PR head) | 0 | health 200 · 첫 화면 200 · css·js 95개 200 · 박힌 값 3개 · 72MB |
| `pnpm@9.15.0 install --frozen-lockfile --ignore-scripts --filter "wing..."` (linux · x64 · musl 지정) | 0 | swc · sharp · watcher 의 alpine 용 판이 모두 들어옴. 실행은 못 해 봄 |
| `bash .github/scripts/light-fallback.test.sh` (PR head) | 1 | 35/36 |
| 같은 시험 (main `a0807470`) | 0 | 36/36 |
| 같은 시험 (B1 을 고친 복사본) | - | 36/36 (종료 코드는 따로 재지 않음) |

- PR 의 CI(23:05): 빨강 0. `wing-image` · `markers-and-forbidden` · `route` · `actionlint` 초록. `heavy-mac-pos-shard (1)(2)` · `heavy-mac-cd` 는 도는 중.
- 안내서의 "지금 값" 3개는 일감에 적힌 Kyu 화면 값과 같다. 사진 원본은 못 봤다.
- 미검증: 진짜 Docker 굽기 · `apk` · Railway 화면의 실제 칸과 값. Wing 화면 시험은 화면 코드 변경이 0 이라 따로 돌리지 않았다.
- 진짜 AI · 결제 · 메시지 0. 바깥 호출은 npm 꾸러미 받기 · Railway/Railpack 공개 문서 읽기 · GitHub 뿐.
- 코드 수정 0 · push 0. 만든 임시 워크트리는 지웠다.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1045#pullrequestreview-6576107090
- 올리기 전 리포와 PR 번호를 두 번 확인했고, 올린 뒤 주소가 `storeport/pull/1045` 인 것을 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: CHANGES` 다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
