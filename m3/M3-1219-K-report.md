M3-1219-K · relay #355 · head 741435a7f · 다섯 길 닿은 경우 0/5(wrangler 3 · 4) · CI 3/3 초록

## 쉬운 말 결론
1. "이 파일이 설정인지 알아보기"를 버렸다. 이제 앱 코드와 정적 파일만 임시 자리에 복사하고, 설정은 늘 가짜로 새로 쓴다.
2. 리뷰가 찾은 다섯 길로 진짜 `wrangler dev` 를 띄워 보니, 진짜 모양 값이 앱에 닿은 경우가 0이다. 두 길은 가짜 값으로 뜨고 세 길은 앱이 뜨기 전에 까닭을 말하고 멈춘다(wrangler 4 에서는 하나 뜨고 넷 멈춤).
3. CareAgent 자리는 복사만 해 봤고 코드가 빠지지 않았다. 아직 어떤 앱에도 연결하지 않았다. 다음은 R0 재판정이다.

## 한 일
- 새 파일 `allow-files.mjs`(복사할 종류 · `fake_files` · package.json 새로 쓰기) · `launch-args.mjs`(명령과 인자). `isolate.mjs` 의 설정 알아보기 코드는 지움.
- wrangler 인자도 허락 목록이다. `--config` 는 `--cwd` 기준으로 풀어 가짜 설정으로 바꾼다. `--persist-to` · `--define` · `--var` · `--env-file` · 모르는 인자 · `sh -c` · `npx` 는 멈춘다.
- `npm run x` 는 스크립트 안에 인자가 있으면 멈춘다.
- 새 설정 칸 `fake_files`: json · toml · sql 처럼 기본으로 빠지는 파일 중 앱이 꼭 쓰는 것을 사람이 적는다.
- nit: 1(`--define`) · 2(리포 안 로컬 DB) 고침. 4 는 반만(안 쓰는 환경 때문에 못 뜨던 것만 고침 · `[ai]` 와 hyperdrive 앱은 아직 못 뜸 → 표). 3(로그에 찍히는 KV · D1 이름)은 표.

## 실측
| 확인 | 결과 |
|---|---|
| fakes 시험 ×5 (두 묶음 66 + 19) | exit 0 ×5 · 85/85 ×5 |
| wrangler 3.114.17 · 4.176.0 시험 | 19/19 (×5) · 19/19 (×1) |
| `cd sim && npm run test:unit` | exit 0 · 705/705 · 바닥 값 705 (main 620 + 85) |
| 망가뜨리기 2종 | 빨강 2/2 (허락 목록 빼기 실패 2 · 스크립트 인자 검사 빼기 실패 5) |
| CareAgent(storeport 841df26) 복사만 | 빠진 파일 4개(.gitignore · deploy.sh · tsconfig.json · wrangler.toml 은 새로 씀) · 코드 27개 파일 모두 묶임 · 원래 폴더 그대로 |
| sample-toy 복사만 | 설계심용 설정 6개 빠짐 · `fake_files` 에 적으면 0 |
| CI | charter · sim-unit · dup-gate 초록 (sim-e2e 건너뜀) |
| 끝난 뒤 | 남은 시험 프로세스 0 · 임시 폴더 0 |

중간 push: 시작 약 13분 뒤(`4ea3bb4a9`).

## 선택지 · 채택 · 이유
- 설치한 패키지(node_modules) 안의 json · 확장자 없는 파일은 **복사한다**. 빼면 wrangler 실행 파일과 많은 패키지가 못 돈다.
- 대신 설정 모양 이름(toml · jsonc · `wrangler*.json`)은 빼고, 인자로 지목하면 바꾸거나 멈춘다.
- 남는 틈: 앱 코드가 패키지 안 json 을 직접 읽거나, 그것을 설정으로 wrangler 를 스스로 띄우는 경우. "못 막는 것" 표에 적었다.

## 범용 5항
1 해당 없음(intake 안 씀) · 2 해당 없음(새 화면 없음) · 3 해당 없음(whereOf 안 건드림) · 4 통과 · 5 통과(헌장 TOTAL 36 · 새 파일에 앱 이름 0)

## 이연 순증감
+1 = 새로 미룬 것 3(패키지 안 json · `[ai]`/hyperdrive 앱 · 로그에 찍히는 이름) − 끝낸 것 2(`package.json` 스크립트 인자 · `secrets.json` 같은 이름의 값 파일)

## 미검증
- 진짜 CareAgent 앱 띄우기(발부서대로 안 함) · linux 에서 wrangler 4(CI 는 3.114.17)
- 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널과 상시 서버 쓰기 0
