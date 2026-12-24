R0-1219-ER · relay #412 APPROVE · blocker 0 nit 4 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head e865b59931ad6d23be2beb0ec2c11820de5cf710

**쉬운 말 결론**
1. 정말 되나: 됩니다. `ds anchor on` 은 POS 만, `ds point on` 은 손님 화면과 짝인 POS, `ds wing on` 은 Wing 과 상담봇, `ds on` 은 Anchor · Point · Wing 을 켭니다. 옛 이름은 새 이름을 한 줄로 알려 줍니다.
2. 안전한가: 시험 116개가 모두 통과했고, 옛 `ds on` 을 스스로 부르는 스크립트 · 예약은 없습니다. Air 에서 진짜로 켜고 끄는 것은 아직 안 해 봤습니다.
3. 머지해도 됩니다. 다만 `ds on` 에는 아직 상담봇이 없고(켤 때 말해 줌), Anchor 가 켜진 채 `ds wing on` 은 켜지 않고 `ds on` 을 쓰라고 답합니다. 둘 다 다음 일감입니다.

**Kyu 확인 항목**: 설계심 — 머지 10분 뒤 텔레그램에서 `ds status` → `ds wing on` → `ds status`.

- PR 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/412#pullrequestreview-6489582940 (주소가 `curiocity-relay/pull/412` 임을 확인 · 같은 계정이라 COMMENT 리뷰, 첫 줄 `판정: APPROVE`)
- 일감의 고정 머리는 상담봇 빠짐 · 섞어 켜기 거절을 blocker 목록에 넣었고 [REQ] 3 은 "blocker 가 아니라 다음 일감" 이라고 했습니다. 더 구체적인 [REQ] 3 을 따랐습니다.
- 시험 뒤 남은 시험 프로세스 0. PR 가지에 push 하지 않았고 코드도 고치지 않았습니다.

**이연 순증감: +4** (새로 미룬 것 4 = 섞어 켜기 · nit 1 · 2 · 4 − 끝낸 것 0. 상담봇 넣기와 nit 3 은 M2-1219-DE 가 이미 셌습니다)

---
아래는 PR 에 올린 리뷰 본문입니다.

R0-1219-ER · curiocity-relay #412 · 본 head `e865b59931ad6d23be2beb0ec2c11820de5cf710` · blocker 0 · nit 4


## blocker 후보를 본 결과
- 옛 이름이 조용히 무시됨: 아님. 텔레그램 · 터미널 모두 종료 2 + 안내 한 줄 · 부른 것 0 (`ds pos` · `ds customer status` · `ds pos on now` 도 따로 확인).
- point 가 anchor 를 안 켬: 아님. 꺼진 데서 `ds point on` → `Anchor Point`.
- tower · 러너 · 예약이 옛 `ds on` 에 기댐: 없음. `scripts` · `tools` · `ci` · `.github` · `sim` · LaunchAgents plist 를 grep. `scripts/air-status.sh:104` 는 `status` 첫 줄만 읽고 그 모양은 그대로.

## 명령 표와 시험
`ds-units` 가 표의 켜기 · 끄기마다 `ds status` 의 켜진 이름으로 확인합니다. 시험에 없던 "Wing 만 켜진 채 `ds on`", 텔레그램 `ds wing on` → `ds on` → `ds point off` → `ds point on` → `ds off` 는 임시 시험으로 돌려 봤고 맞게 바뀝니다(커밋 안 함).

## nit (이번에 안 고쳐도 됨)
1. `scripts/tg-session.sh:63` — 봇 지침이 "on 을 뜻하면 먼저 켜는 중…" 이라 `ds pos on` 에도 "켜는 중…" 뒤에 이름 안내가 올 수 있습니다. 새 `ds.sh` 는 텔레그램에 스스로 "켜는 중…" 을 답하므로 1번 줄을 빼면 됩니다.
2. `scripts/ds.sh:276` — Point 까지 켜진 채 `ds anchor on` 은 "이미 켜져 있음" 만 답하고 Point 는 남습니다. "Point 도 켜져 있어요 · POS 만 보려면 ds point off" 한 줄이 있으면 덜 헷갈립니다.
3. `scripts/sim-always-on.sh:469` · `:486` — 안내의 `ds.sh on` 은 이제 "전부" 입니다. `ds.sh point on` 으로.
4. 위의 "Wing 만 켜진 채 `ds on`" 을 `ds-units` 에 한 줄 넣으면 좋습니다.

## 다음 일감 (일감 [REQ] 3 에 따라 blocker 로 세지 않음)
- `ds on` 에 상담봇 넣기: `sim/apps/one-shop/boot.json` — `wing/boot.json` 의 `ports.ask` · `secrets` · `ask-key` · `ask` 단계와 Wing 의 `WING_ASK*` 값을 옮김 · `need_mb` 다시 재기 · 약 30~40줄 + 시험. 그전까지는 켤 때 한 줄로 말해 줍니다(`scripts/ds.sh:264`).
- 섞어 켜기: `scripts/ds.sh:278` · `:280` — 거절 대신 `stack_on "anchor wing"`(point 면 전부) · 약 5~10줄 + `ds-units` 의 거절 기대 2곳. 상담봇이 one-shop 에 먼저 들어가야 섞어 켤 때 상담봇이 사라지지 않습니다.

## 돌린 것
- `node --test scripts/__tests__/<이름>.test.mjs` 모두 종료 0: ds-units 10 · ds 26 · ds-app-tg 9 · cmds 24 · ds-sync-tg 5 · tg-session 11 · cmds-install 31 = **116 통과 · 0 실패**. 임시 시험 4 통과.
- `bash scripts/cmds/cmds.sh --check` 종료 0 (35줄 = 함수 1:1).
- 헌장 검사: 가지 36 · main 36 · `sim/` 변경 0. CI: charter · sim-unit · dup-gate 초록.
- 범용 5항: 통과 1(5번) · 해당 없음 4 · 빠짐 0.
- 모두 가짜 서버 · 가짜 sim-up. 진짜 AI · 결제 · 메시지 호출 0.
- **미검증**: Air 에서 실제 켜고 끄기 · 진짜 텔레그램 · 진짜 one-shop 을 이 명령으로 띄우기 · 메모리가 모자란 채 전부 켜기.
