R0-1219-LO · relay #447 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 6c44e2556f8b0065fb64d9e4cdfc1331d87f02fd

## 쉬운 말 결론
1. 정말 된다. `ds wing on` 이 가짜 메일함 주소를 알려 주고, 비밀번호 찾기 → 메일 → 단추 → 새 비밀번호 → 로그인까지 폰 크기 화면으로 끝까지 됐다.
2. 안전하다. 진짜 메일은 한 통도 안 나갔고, 가짜 메일함이 빠져도 밖으로 못 나간다. 다른 구성의 파일은 그대로다.
3. 머지해도 된다. 진짜 폰과 진짜 Tailscale 주소로는 아직 안 해 봤으니, 머지 뒤 Kyu 가 한 번 해 보면 된다.

**Kyu 확인 항목**: 도구 — `ds wing on` → 로그인 화면의 비밀번호 찾기에 `시험 회원 이메일` → `가짜 메일함` 을 열어 메일의 단추 → 새 비밀번호로 로그인.

## 리뷰 주소 (올린 뒤 다시 확인함)
- https://github.com/CuriocityDevAi/curiocity-relay/pull/447#pullrequestreview-6555149371
- 같은 계정이라 COMMENT 리뷰로 올렸다. 본문 첫 줄 `판정: APPROVE`. 리뷰가 붙은 커밋 = 본 head.

## 막는 것으로 본 항목
| 항목 | 결과 |
|---|---|
| CI | `charter` · `dup-gate` · `sim-unit` 초록. `sim-e2e` 는 건너뜀(skipping) |
| 진짜 메일이 나가나 | 안 나감. 벽만 끼운 node 에서 바깥 연결 여섯 가지가 모두 막힘. 부품 파일이 없으면 서버가 안 뜸(종료 코드 1). 켜서 걷는 동안 상품 서버의 바깥 연결 시도 0 |
| 진짜 열쇠 | 없음. 떠 있는 서버의 값도 지어낸 글자 |
| 다른 구성의 켜기 | `sim/core` · `sim-up.mjs` · `ds-core.mjs` · `ds.sh` · 다른 앱의 파일 변경 0. 다른 구성을 켜 보지는 않음 |
| 터미널 · 텔레그램에 메일함 주소 | 터미널 글에 나옴. 그 글을 말풍선 나누는 코드에 넣으니 주소 말풍선 + 복사 단추(전체 말풍선 13개). 진짜로 보내지는 않음 |
| 폰에서 열리는 주소인가 | 가짜 Tailscale 문(https)으로 켜니 메일함 주소와 메일의 단추가 둘 다 그 https 이름. 메일함 화면에 `127.0.0.1` · `localhost` 없음 |
| 켜는 시간 | 26초(구워 둔 것). main 과 나란히 재지는 않음 |

## nit
1. `SIM_BOOT_REF` 로 `fake-mail.cjs` 가 없는 옛 storeport 커밋을 켜면 상품 서버가 안 뜬다. 메일이 새는 쪽은 아니고 기본(main)은 괜찮다.
2. 메일의 가게 이름이 `Default Store` 로 나온다.

## 증거 (친 명령 · 종료 코드 · 합계)
- `gh pr checks 447 -R CuriocityDevAi/curiocity-relay`: 시작과 끝에 두 번 봄. 둘 다 초록, head 도 같음.
- 켜기: `SIM_UP_TS_BIN=<가짜 문> SIM_CHANNEL=off SIM_UP_HUB=1 node scripts/sim-up.mjs wing on` · 빈 포트 · 가짜 AI · storeport 1615611 · 종료 코드 0.
- 걷기: `node walk.mjs` · 폰 크기 브라우저 · 종료 코드 0 · 확인 10개 모두 OK(옛 비밀번호는 안 됨, 메일 2통까지).
- 시험(`node --test --test-concurrency=1`, 하나씩): 85 통과 0 실패, 종료 코드 모두 0.
  - `wing-ask` · `answers-file` · `ds-tg-cards` 38
  - `app-key` 6 · `run` 14 · `sim-up` 27
- 헌장 검사(`sim-charter-check.sh --mode report`): 이 PR 36 = main 36.
- main 과 합치기: 충돌 없음(`git merge-tree`).
- 끄기: 내가 켠 것만 내림. 남은 프로세스 0 · 남은 포트 0. 켜기 전에 켜져 있던 것은 없었다.
- 메일함 사진(임시 폴더라 지워질 수 있음): /private/tmp/claude-501/s/693624207524/scratchpad/mailbox.png
- 진짜 AI 0 · 진짜 결제 0 · 진짜 메시지 0. 코드 수정 0 · PR 가지에 push 0.

## 범용 5항
1. intake `app`: 해당 없음. 2. 레인 수: 해당 없음. 3. `whereOf`: 해당 없음. 4. 단계 사진: 해당 없음.
5. 앱 이름 · 경로: 통과(코어 변경 0 · 헌장 합계 그대로).

## 미검증
- 진짜 폰 · 진짜 Tailscale 문 · 진짜 텔레그램 보내기.
- 다른 구성을 실제로 켜 보기 · main 과 켜는 시간 견주기.

이연 순증감: 0 (새로 미룸 0 · 끝낸 미룸 0)
