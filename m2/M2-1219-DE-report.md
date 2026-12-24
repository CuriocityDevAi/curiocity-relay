M2-1219-DE · relay #412 · ds 명령 이름 정리

**쉬운 말 결론**
1. 이제 `ds anchor on` 은 POS 만, `ds point on` 은 손님 화면(+짝인 POS), `ds wing on` 은 Wing + 상담봇, `ds on` 은 전부를 켭니다. 끄기도 같은 이름입니다.
2. 옛 이름 `ds pos` · `ds customer` 는 아무것도 켜지 않고 새 이름을 한 줄로 알려 줍니다. `ds status` 는 무엇이 켜져 있는지 이름마다 한 줄씩, 주소와 함께 답합니다.
3. 시험과 CI 는 초록이고, Air 에서 실제로 켜고 끄는 것은 아직 안 해 봤습니다. 머지 10분 뒤 Kyu 가 텔레그램에서 `ds status` → `ds wing on` → `ds status` 순서로 해 보면 됩니다.

## 못 고친 것 · 알아 둘 것
- 🔴 **`ds on`(전부)에는 상담봇이 없습니다.** 전부를 한 DB 로 띄우는 `sim/apps/one-shop` 에 상담봇 단계가 없습니다(`sim/apps/wing/boot.json` 에만 있음). 이 일감의 파일 범위 밖이라 넣지 않았고, 켜질 때 "상담봇은 아직 여기에 없어요 · 상담봇까지 보려면 ds off 뒤 ds wing on" 이라고 말합니다.
- **하나를 더하거나 빼면 다시 띄웁니다.** 예: 둘 다 켜진 채 `ds point off`. 2~3분 걸리고 말풍선은 남지만 시험 주문은 처음부터입니다.
- 옛 `ds on`(POS + 손님 화면)과 같은 것은 이제 `ds point on` 입니다.
- Anchor 가 켜진 채 `ds wing on`, Wing 만 켜진 채 `ds anchor on` · `ds point on` 은 켜지 않고 무엇을 보낼지 답합니다.
- 맥북 · iMac 터미널에서 새 이름을 쓰려면 `docs/cmds.md` 의 설치 한 줄을 다시 돌려야 합니다.

## 기술 선택
- 선택지: (A) 보일 화면이 바뀌면 다시 띄움 · (B) `sim/core/build/serve.mjs` 가 보일 화면을 그때그때 다시 읽게 고침
- 채택: A
- 이유: `serve.mjs` 는 이 일감의 파일 범위 밖입니다. B 가 쓰기에는 더 좋아 다음 일감으로 권합니다.

## 건드린 파일
- 명령: `scripts/ds.sh` · `scripts/ds-lib.sh` · `scripts/ds-core.mjs` · `scripts/cmds/cmds.sh` · `scripts/cmds/commands.txt`
- 시험: `scripts/__tests__/` 의 `ds-units.test.mjs`(새로) · `ds.test.mjs` · `ds-sync-tg.test.mjs` · `cmds.test.mjs`
- 문서: `docs/sim/ds.md` · `docs/plans/` 의 `store-guide.md` · `wing-careagent-in-sim-plan-20261220.md` · `sim-pos-wing-one-db-plan-20261220.md`
- 최신 handoff(20261221)의 ds 줄은 `ds wing` · `ds care` 뿐이라 바꿀 이름이 없었습니다.
- 1223 일감과 겹침 없음: M1-1223-A(PR #411)는 `ci-health` 파일만, M0-1223-A 는 `.github` · `scripts/ci` 만, R0-1223-A 는 코드 수정이 없습니다.

## 실측
가지 `M2-1219-DE` · HEAD `e865b59931` · `git ls-remote` 의 원격 커밋과 같음.

| 시험 (`node --test scripts/__tests__/<이름>.test.mjs`) | 통과 | 실패 |
|---|---|---|
| ds-units (새로) | 10 | 0 |
| ds (묶음 5개로 나눠 동시에) | 26 | 0 |
| ds-app-tg | 9 | 0 |
| cmds | 24 | 0 |
| ds-sync-tg | 5 | 0 |
| cmds-install | 31 | 0 |
| tg-session | 11 | 0 |

- `bash scripts/cmds/cmds.sh --check` → 목록 35줄 = 함수 1:1
- CI(PR #412): charter · dup-gate · sim-unit 모두 pass
- 진짜 `serve.mjs` 를 27411~27414 포트에 띄워 `/sim-config.json` 확인: `pos` 만 → 꺼진 칸 `cd` · `pos,cd` → 없음 · one-shop 에서 point 뺌 → `cd` · one-shop 전부 → 없음
- 로그: `/private/tmp/claude-501/s/773026639029/scratchpad/` (임시 폴더라 지워질 수 있음)

## 내기 전에 확인한 것
- [x] 옛 `ds on` 을 쓰던 자동 스크립트: `scripts` · `.github` · plist · `tower.mjs` 를 찾아봤고, `ds on` 을 스스로 부르는 것은 없습니다. `air-status.sh` 가 `ds.sh status` 의 첫 줄을 읽어서 첫 줄 모양은 그대로 뒀습니다.
- [x] 명령마다 무엇이 켜지나: 켜기 · 끄기 조합을 가짜 서버로 확인
- [x] 옛 이름: 텔레그램과 터미널 둘 다 한 줄 안내 · 켜진 것 0
- [x] 메모리 부족(900MB 로 흉내): 켜기 전에 한 줄 알리고 계속 켬
- [x] 켜는 도중 `ds off`: 꺼진 채로 끝나고 실패 문자 없음
- [x] 관리 화면 비밀번호가 텔레그램 답 · 문자에 안 나감
- **미검증**: Air 에서 실제로 켜고 끄기 · 진짜 텔레그램 · 진짜 one-shop 을 이 명령으로 띄우기 · 8GB 에서 메모리가 모자란 채 전부 켜기

## 범용 5항
1. intake `app` 필드: 해당 없음 (intake 를 안 건드림)
2. 레인 수 무관: 새 화면 없음
3. whereOf 레인 3개: 해당 없음 (안 건드림)
4. 단계 사진: 해당 없음 (안 건드림)
5. 앱 이름 · 경로: `sim/` 변경 0 · 헌장 검사 합계 36. main 에서 따로 돌리지는 않았고, `sim/` 을 안 건드려 같다고 봅니다.

## 다음 일감으로
1. `sim/apps/one-shop` 에 상담봇 넣기 → `ds on` 이 진짜 "전부" 가 됩니다. 안내 줄은 `boot.json` 에 `ports.ask` 가 생기면 저절로 사라집니다.
2. `serve.mjs` 가 보일 화면을 다시 읽게 하기 → `ds point on/off` 가 바로 되고 시험 주문도 남습니다.
3. `sim-always-on.sh` 의 안내 글 두 곳("켜기: ds.sh on")은 옛 뜻 그대로입니다. 파일 범위 밖이라 두었습니다.
4. 12월 21일에 다른 작업의 ds 시험이 남긴 프로세스 1개(번호 34362 · 임시 폴더 `ds-ao-fvy0St`)가 이 컴퓨터에 떠 있습니다. 제 것이 아니라 끄지 않았습니다.

**이연 순증감: +3** (새로 미룬 것 3 = 위 1 · 2 · 3 − 끝낸 미룬 것 0)
