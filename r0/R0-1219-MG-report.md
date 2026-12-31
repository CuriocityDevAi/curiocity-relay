R0-1219-MG · storeport #1045 APPROVE · blocker 0 nit 3 · 본 head 16d89c6273f4f48e8b207e9d03e20b685725c52c

**쉬운 말 결론**
1. 정말 되나: 된다. 이번에는 진짜 이미지로 지어서 띄웠고, 상태 확인 주소와 첫 화면("Coming soon")이 모두 열렸다.
2. 안전한가: 주문 서버에 닿는 줄은 0이다. 앞 리뷰에서 막았던 시험도 36/36 으로 풀렸고, CI 에서도 돈다.
3. 머지해도 되나: 된다. 다만 줄에 서 있는 무거운 검사 3개가 초록이 된 뒤에 한다. 머지만으로 Wing 은 바뀌지 않고, Kyu 가 Railway 칸 5개를 바꿔야 올라간다.

## Kyu 확인 항목
- **도구**: 머지 뒤 `docs/runbooks/wing-deploy.md` 대로 Wing 상자의 칸 5개를 바꾸고, Wing 주소 뒤 `/health.json` 의 `version` 이 새 커밋 앞 8자인지 본다. 되돌릴 것이면 3일 안에 한다(Railway 가 옛 상자를 Hobby 72시간 · Pro 120시간만 남긴다).

## CI (00:54 WIB)
- 빨강 0. `wing-image` · `actionlint` · `markers-and-forbidden` · `route` · `changes-filter` · `check` · `docker-build-commerce-core` 초록.
- 🔴 `heavy-mac-pos-shard (1)(2)` · `heavy-mac-cd` 는 아직 시작하지 않았다.

## Nit
1. 안내서의 "되돌리기"에 기한이 없다. 넣을 줄을 리뷰에 적었다.
2. 3번 칸(설정 파일 자리)을 채우면, 4번 칸(Watch Paths)을 비워도 파일의 길이 앞설 수 있다. 4번 설명 옆에도 한 줄 있으면 좋다.
3. `apps/wing/.dockerignore` 는 이제 읽히지 않는다.

## 돌린 것
| 명령 | 종료 | 결과 |
|---|---|---|
| `nerdctl build -f apps/wing/Dockerfile .` (저장소 뿌리 · arm64) | 0 | 약 6분 · 이미지 325MB |
| 지은 이미지를 띄움 | 0 | health 200 `{"ok":true,"version":"16d89c62"}` · 첫 화면 200 · css·js 95/95 · `BOOT OK` · `.env*` 0개 · `sharp` 동작 |
| `node scripts/wing-image-check.mjs` | 0 | health 200 · 첫 화면 200 · css·js 95개 200 · 72MB |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 (CI 로그도 36/36) |
| `bash .github/scripts/heavy-split.test.sh` | 0 | 58/58 |
| `git diff origin/main...HEAD -- apps/commerce-core railway.json apps/careagent-brain packages` | 0 | 변경 0줄 |

- css·js 는 처음에 7개가 404 였다. 내 확인 스크립트가 주소의 `@` 를 바꿔 쓰지 않은 탓이었고, 고쳐서 다시 재니 95/95 다.
- 이 기계에는 Docker 가 없다. 임시 폴더에 Lima(리눅스 VM)를 받아 그 안에서 지었고, VM · 받은 파일 · 캐시는 모두 지웠다. 시스템에 설치한 것은 없다.
- 타입 검사 · lint 는 돌리지 않았다. 앱의 TS/JS 변경은 0줄이고, 새 스크립트는 직접 돌려 봤다.
- 진짜 AI · 결제 · 메시지 0. 바깥 호출은 짓기에 드는 꾸러미 · 이미지 받기, Railway 공개 문서, GitHub 뿐이다.
- 코드 수정 0 · push 0.

## 미검증
- x64 짓기(내가 지은 것은 arm64). 앞 리뷰가 x64 꾸러미 설치까지는 봤다.
- 가게를 연 상태(`WING_OPEN=true`)와 진짜 주문 서버에 붙인 화면.
- Railway 화면의 실제 칸.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1045#pullrequestreview-6577164595
- 올리기 전 리포와 PR 번호를 두 번 확인했고, 올린 뒤 주소가 `storeport/pull/1045` 인 것을 확인했다. COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 다.

이연 순증감: **0** (새로 미룬 것 0 − 끝낸 미룬 것 0)
