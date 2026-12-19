M3-1219-E · relay #355 · head f391535a14cb27ec6807802eb8e156157ba04989 · 진짜 모양 값이 닿은 경우 0/12 · 안 적으면 안 뜸 · CI 3/3 초록

쉬운 말 결론
- 이제 진짜 토큰을 "찾아서" 막지 않는다. 앱을 값 파일이 없는 임시 복사본과 빈 환경에서만 띄워서, 앱이 진짜 값을 처음부터 볼 수 없다.
- 지난 리뷰에서 뚫린 자리와 새로 시킨 자리를 진짜 `wrangler dev` 와 node 로 띄워 봤다. 그냥 띄우면 진짜 모양 값이 닿고, 새 방식으로 띄우면 12번 모두 안 닿았다. 설정 칸(`fake_runtimes`)을 빠뜨리면 앱이 아예 안 뜬다.
- 아직 어떤 앱에도 연결하지 않았다. 코드에 박힌 값, 이름이 다른 비밀 파일(`secrets.json` 등), 앱이 전체 경로로 직접 여는 파일은 못 막는다(PR 표에 적음).

## 한 일
- PR #355 가지 `M3-1218-A` 에 이어서 push(새 PR 없음 · 머지 안 함) · origin/main 합침 · 본문을 새 방식으로 다시 씀: https://github.com/CuriocityDevAi/curiocity-relay/pull/355
- 새 `sim/core/fakes/isolate.mjs` + `hub.launch()`: 값 파일(`.env*` · `.dev.vars*` · `.npmrc`)을 뺀 복사본 · wrangler 설정의 `vars`(환경별 포함)는 가짜 값으로 갈아 씀 · 부모 환경은 PATH 등 5개만 · 홈은 빈 폴더 · 끝나면 지움
- 멈추는 때: `fake_runtimes` 없음 · `[]` · 모르는 실행기 · 격리 실패 · 값을 직접 넘기는 인자
- 지움: `EAA…` 찾기 · 값 파일 훑기 · `envFor()` · 미리 읽기의 토큰 검사
- 설정에 새 칸 `fake_env`(앱에 더 줄 비밀 아닌 값)
- 도중에 스스로 찾아 고친 것: 리포 경로를 링크로 다르게 적어 넘기면 원래 폴더에서 뜨던 구멍(시험 넣음)

## 선택지 · 채택 · 이유
- 값 파일을 뺀 복사본(채택) / 원래 폴더에서 값만 덮기(설정에 없는 이름의 값이 닿음) / OS 파일 막기(mac 과 CI 가 다름)
- node_modules 도 링크가 아니라 복사: 링크면 패키지가 제 자리 기준으로 원래 `.env` 를 읽을 수 있다
- 진짜 wrangler 시험은 3.114.17 을 임시 폴더에 받아 쓰고 지움: CI 에서도 진짜로 돈다. 대신 시험에 네트워크가 필요하다

## 실측
- `node --test sim/core/fakes/__tests__/*.test.mjs` ×3 → exit 0/0/0 · 68/68 ×3
- wrangler 를 새로 받는 길로도 1회 → exit 0 · 33초(head `9cfb2ec86` 때 · 최종 head 는 CI 가 같은 길로 돌림)
- 망가뜨리기 7/7 빨강(fail 수): 빈 환경 빼기 2 · 값 파일 가리기 빼기 8 · 안 적으면 멈춤 빼기 1 · vars 그대로 6 · 환경별 vars 그대로 2 · 홈 그대로 3 · 값 파일 링크 허용 2
- CI(head f391535a1): charter · sim-unit · dup-gate 초록 · sim-e2e 건너뜀 · "파일 56개 · 돈 시험 688개 · 바닥 값 688 · 문제 0건"(main 620 + 68)
- `bash scripts/sim-charter-check.sh --mode report` → TOTAL:36
- 끝난 뒤 임시 폴더 0 · 시험 앱 프로세스 0(wrangler · workerd). 끊긴 시험과 망가뜨린 시험이 남긴 제 임시 폴더 4개는 내용을 보고 손으로 지움
- storeport 를 읽기만 해 본 복사: care-agent 몫 100,328개 · 5.5초(1회)
- 로그: /private/tmp/claude-501/s/029107338864/scratchpad/all1.log · all2.log · all3.log · mut.out (같은 폴더)
- 진짜 LLM · WhatsApp · 결제 호출 0 · 실채널 · 상시 서버 쓰기 0 · 러너 폴더에서는 fetch 와 worktree 만들기만. wrangler 가 스스로 Cloudflare 에 접속 정보 · 새 버전을 물어본 요청은 있었다

## 범용 5항
1 해당 없음 · 2 해당 없음 · 3 해당 없음 · 4 통과 · 5 통과(앱 이름 · 경로 0 · 헌장 36)

## 미검증
- wrangler 4 로는 안 돌려 봄(3.114.17 만)
- 전체 `npm run test:unit` 은 로컬에서 안 돌리고 CI 로만 확인
- 진짜 CareAgent 를 `launch` 로 띄워 보지는 않음(복사와 설정 바꾸기까지만)

## 이연 순증감
+0 (새로 미룬 것 0 − 끝낸 것 0) · 기동 연결은 전부터 다음 일감 몫 그대로
