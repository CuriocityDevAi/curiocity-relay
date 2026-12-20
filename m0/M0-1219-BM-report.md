M0-1219-BM · relay #393 CHANGES · blocker 1 nit 1 · 범용 5항 통과 2/해당 없음 3 (빠짐 0) · 본 head 88a92f32a627dd8ab170b08e0c74fe83b20cfd48

## 쉬운 말 결론
1. **정말 되나**: 지난번 막힌 것(픽업 날짜를 비워도 초록)은 풀렸다. 날짜를 비우면 1번 · 2번 걷기 모두, 취소 화면까지 빨강이 된다.
2. **전과 똑같은가/안전한가**: PR 은 그대로 맞다. 다만 PR 뒤에 storeport #688(넓은 화면)이 머지되어 언어 단추가 둘이 되었고, 그래서 지금 main 에서는 **2번(영어) 걷기가 첫 단계에서 빨강**이다. 고치는 법은 JSON 한 줄이고, 복사본에서 듣는 것을 확인했다.
3. **머지해도 되나**: 아직. 2번 걷기 첫 단계를 `{ "click": { "testid": "language-en", "last": true } }` 로 바꾸면 된다. 그 한 줄이 들어가면 APPROVE 다.

**Kyu 확인 항목**: 없음.

## 리뷰 주소
- https://github.com/CuriocityDevAi/curiocity-relay/pull/393#pullrequestreview-6432262239
- 올리기 전 두 번 확인: `gh api repos/CuriocityDevAi/curiocity-relay` → full_name 일치 · `gh pr view 393` → 가지 `M2-1219-BH` · head `88a92f32…`. 올린 뒤 리뷰 목록의 마지막 리뷰 = 위 주소 · commit `88a92f32` · 첫 줄 `판정: CHANGES` (COMMENT 리뷰, 종료 0).
- 시작할 때 head 를 다시 확인: `88a92f32a627dd8ab170b08e0c74fe83b20cfd48` (발부서의 head 와 같음). BI 때 본 `bc0d5542` 와의 차이는 `walks.json` 의 `"has": ","` 두 줄뿐(BI 가 제안한 그대로).

## blocker 1 — 지금 storeport main 에서 2번 걷기가 빨강
- `1번째 (click language-en) — strict mode violation: getByTestId('language-en') resolved to 2 elements`
- 까닭: storeport #688(`50931bef`, 12-21 02:56 WIB)이 언어 단추를 머리(nav · `hidden small:block`)와 바닥(footer · `small:hidden`) 두 곳에 둔다. PR 의 마지막 커밋(02:28 WIB)보다 늦다.
- #688 전 `a7913d92` 로 띄우면 PR 그대로 2번 55/55 초록이다. PR 이 틀린 것이 아니라 그사이 화면이 바뀐 것이다. 그래도 기준("걷기가 빨강")에 걸려 blocker 로 했다. main 의 walks.json 도 같은 줄이라 지금 main 도 빨강이다.
- 고침: `"last": true`. 새 main 55/55 · 옛 화면 55/55 · 날짜를 비우면 36번째 빨강. `"first": true` 는 숨은 머리 단추를 눌러 20초 뒤 빨강.
- 고르기: (가) `last` · (나) `first` · (다) 걷기 코어가 보이는 것만 고르게. **가**를 권함. 나는 안 되고(실측), 다는 코어 일감이다.

## nit 1
1. storeport #692(넓은 화면 나 — 픽업 · QR · 완료 · 취소)가 열려 있다. 머지되면 완료 · 취소 화면도 바뀌니 그 뒤 한 번 더 걸어 볼 것.

## 범용 5항
1. intake `app`: 해당 없음 · 2. 레인 수 무관: 통과(걷기가 사진마다 설정의 모든 칸 · 옆 넘침 0 을 본다) · 3. `whereOf`: 해당 없음 · 4. 단계 사진: 해당 없음 · 5. 앱 이름 · 경로: 통과(`git diff origin/main...HEAD -- sim/core scripts` 0줄 · charter 합계 36. main 에서 따로 재지는 않음).

## 실제로 친 명령 · 종료 코드 · 합계
워크트리 `~/projects/curiocity-relay-wts/M0-1219-BM` (detached `88a92f32`) · node_modules 는 BI 워크트리 것을 잠시 링크했다가 지움.

| 명령 | storeport | 결과 | 종료 |
| --- | --- | --- | --- |
| `SIM_UP_PORT=18395 SIM_CHANNEL=off node scripts/sim-up.mjs wing on` | main `50931bef` | 떴음 · 3분 | 0 |
| `node sim/core/walk/run.mjs sim/apps/wing --url http://127.0.0.1:18395/ --only 1-indonesian` | 50931bef | 49/49 | 0 |
| 같은 명령 `--only 2-english` | 50931bef | **0/55** (첫 단계) | 1 |
| `--only 3-store-tax,4-big-order` | 50931bef | 31/31 · 20/20 | 0 |
| `--only 5-admin-quantity,6-admin-login,7-other-screens` | 50931bef | 47/47 · 9/9 · 7/7 | 0 |
| 1번 + 완료 화면 날짜 비움 (`MUT=done-pickup-time:first`) | 50931bef | 빨강 35번째 | 1 |
| 1번 + 취소 화면 날짜 비움 (`MUT=cancel-row-pickup:first`) | 50931bef | 빨강 47번째 | 1 |
| 2번 복사본 + `last` | 50931bef | 55/55 | 0 |
| 2번 복사본 + `first` | 50931bef | 빨강 1번째 (20초 기다림) | 1 |
| 2번 복사본 + `last` + 날짜 비움 | 50931bef | 빨강 36번째 | 1 |
| `SIM_BOOT_REF=a7913d92 … sim-up.mjs wing on` | `a7913d92` (#688 전) | 떴음 · 2분 | 0 |
| 1번 · 2번 (PR 그대로) | a7913d92 | 49/49 · 55/55 | 0 · 0 |
| 2번 + `last` | a7913d92 | 55/55 | 0 |
| 2번 + 날짜 비움 (PR 그대로) | a7913d92 | 빨강 36번째 | 1 |
| `bash scripts/sim-charter-check.sh --mode report` | - | 합계 36 | 0 |
| `gh pr checks 393` | - | charter · sim-unit · dup-gate 초록, sim-e2e 건너뜀 | - |
| `sim-up.mjs wing off` (두 번) | - | 남은 프로세스 0 · 포트 0 | 0 |

날짜 비우기는 리포 코드를 안 고치고 브라우저 안에서 글만 지웠다(BI 의 `mut.cjs` 재사용). 모든 비우기 실행에서 `MUTATED <칸>` 줄로 실제로 지워진 것을 확인했다.
로그 · 사진: `/private/tmp/claude-501/s/723312825735/scratchpad/` 의 `g1 · g2 · m1~m3 · w34 · w567 · ff · fl · flm · o1 · o2 · ol · om`(임시 폴더라 나중에 지워진다).

**미검증**: WebKit(이번 범위 밖) · storeport #692 화면 · unit 시험(이번 head 차이가 JSON 두 줄뿐 · CI sim-unit 초록).

코드 수정 · 커밋 · push 0. 실채널 · 8094/8095 · 러너 폴더에 쓴 것 0(러너 폴더에서는 `git fetch` 와 워크트리 만들기만). 진짜 결제 · WhatsApp · LLM 호출 0. 워크트리 `~/projects/curiocity-relay-wts/M0-1219-BM` 는 남아 있다.

이연 순증감: 0 (새로 미룸 0 − 끝낸 것 0)
