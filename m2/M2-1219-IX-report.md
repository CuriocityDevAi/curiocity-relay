M2-1219-IX · storeport #1045 · 실패 재현 ✅ · 뿌리에서 지은 이미지가 뜸 ⚠️ Docker 없이 따라 지은 것으로 ✅(health 200 · 첫 화면 200) · 진짜 Docker 로는 미검증 · CI 의 짓기 확인이 든 자리 = `ci.yml` 의 새 잡 `wing-image`(가벼운 iMac 러너) · Kyu 가 Railway 에서 바꿀 칸 5개(`docs/runbooks/wing-deploy.md`)

**쉬운 말 결론**
1. Wing 이 다시 지어지게 저장소 쪽을 고쳤다. 머지만으로는 실제 화면이 바뀌지 않고, Kyu 가 안내서대로 Railway 의 칸 5개를 바꿔야 올라간다.
2. 앞으로 Wing 짓기가 깨지면 PR 에서 빨갛게 보인다. 전에 있던 Wing 확인은 iMac 에 Docker 가 없어 건너뛰고도 초록이었다.
3. 🔴 급함: Railway 공식 문서는 `railway.json` 이 **2027-01-01(내일)** 끊긴다고 한다. 주문 서버와 상담봇도 이 파일에 기댄다.

## 못 한 것 · 알아야 할 것
- **진짜 Docker 굽기 = 미검증.** 허브 맥과 CI 의 iMac 에 Docker 가 없다. Dockerfile 을 빈 폴더에서 한 줄씩 그대로 따라 하는 확인(`scripts/wing-image-check.mjs`)으로 대신했다. 리눅스(alpine)에서만 나는 고장과 `apk` 설치는 못 본다. 진짜 첫 굽기는 Kyu 가 Railway 에서 올릴 때다. 실패해도 지금 화면은 남는다.
- **Railway 화면의 칸 이름은 눌러 보고 적은 것이 아니다.** Kyu 의 사진에서 전해진 값과 공식 문서를 따랐다.
- **`railway.json` 마감**: 문서(docs.railway.com/config-as-code)에 "until 2027-01-01 (hard cutoff)", "New services cannot opt into Config as Code". 그래서 Wing 안내서는 화면 칸만으로 되게 적었다. 주문 서버 · 상담봇이 실제로 어떻게 되는지는 확인하지 못했다.
- `wing-image` 는 필수 체크가 아니다. 빨강이어도 머지가 기계로 막히지는 않는다(ruleset 은 건드리지 않았다).
- 목록 밖 파일 하나를 고쳤다: `.github/workflows/docker-smoke.yml` 의 Wing 굽기 명령. 폴더 기준으로 두면 Docker 가 있는 러너에서 반드시 깨진다.
- PR 은 시작 약 28분 뒤에 열었다. push 는 막히지 않았다(push 앞 시험이 한 번에 7~12분 걸렸다).

## 해 본 것
| 한 것 | 결과 |
|---|---|
| `apps/wing/package.json` 만으로 `pnpm install` | 종료 1 · `ERR_PNPM_WORKSPACE_PKG_NOT_FOUND … no package named "@storeport/careagent-brain"` (Kyu 화면의 "다른 꾸러미를 못 찾음" 과 같은 뜻 · 사진 원문은 못 봐 글자까지는 못 견줌) |
| `node scripts/wing-image-check.mjs` (허브 맥) | 종료 0 · health 200 · 첫 화면 200("준비 중") · css·js 95개 200 · 72MB(바탕 상자 빼고) |
| 같은 확인 (PR 의 CI · `ci-box-storeport-light-imac`) | 초록 · 1분 17초 · 위와 같은 값 |
| 빌드 때 박히는 값 | 서버 주소 · 공개 키 · 사이트 주소 3개가 상자 안에 들어감. `WING_OPEN` · `NEXT_PUBLIC_DEFAULT_REGION` 은 Dockerfile 에 그대로 있고 따로 재지는 않음 |
| 일부러 깨뜨림 4가지 | 폴더 빠짐 · 꾸러미 원본 빠짐 · 지켜볼 길 빠짐 = 종료 1. 상담봇 `package.json` 만 뺀 것 = 종료 0(원본만 있으면 실제로 지어짐) |
| Wing 타입 검사 | 종료 0 |
| push 앞 시험(전체 패키지) | 통과 · Wing 473/473 |
| lint | Wing 화면 코드 변경 0 이라 따로 안 돌림. 워크플로 문법(actionlint)은 CI 초록 |

따라 지어 보다가 두 번째 고장도 찾았다: 뿌리에서 지으면 빈 `public/` 폴더가 상자에서 빠져 health 파일을 못 썼다 → 고침.

CI(22:36): `wing-image` · `markers-and-forbidden` · `route` · `actionlint` · feature-map 초록. **`heavy-mac-pos` · `heavy-mac-cd` 는 아직 도는 중**.

## 내기 전에
- Railway 를 건드림 → 안 건드림. 공개 문서만 읽음
- 뿌리 `railway.json` 을 바꿈 → 변경 0. 고친 파일 9개 중 주문 서버의 지켜볼 길에 드는 것 0
- 무거운 CI 를 늘림 → 새 잡은 가벼운 러너 · 관련 PR 만. 다만 이번 PR 은 `.dockerignore` 와 `ci.yml` 을 고쳐 무거운 시험이 한 번 돈다
- 러너 · Mac 설정을 바꿈 → 안 바꿈
- 안내서에 가게 주소 · 열쇠 → 없음(이름만. 주소는 Railway 문서 하나)
- Wing 화면 파일 → `apps/wing/src/**` 변경 0

## 선택지
- A 클라우드의 진짜 Docker · B 가벼운 맥에서 Dockerfile 따라 하기 · C 지금처럼 건너뛰기
- 채택 = B
- 이유: A 는 PR 마다 요금이 든다. B 는 요금 없이 이번 고장을 잡는다.

## 다음 일감으로
1. 🔴 주문 서버 · 상담봇의 `railway.json` 값을 Railway 화면 칸에 옮겨 적기(Kyu) + 그 안내서. `careagent-go-live-20261228.md` 의 G7 도 이 파일에 기댄다.
2. 진짜 Docker 로 한 번 굽기(클라우드 요금이 들어 Kyu 결정).
3. `docker-smoke` 의 주문 서버 · Anchor 확인도 건너뛰고 초록이다.

이연 순증감: **+3** (새로 미룬 것 3 − 끝낸 미룬 것 0)
