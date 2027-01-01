# 설계심 켜기 · 끄기 (ds) — M1-1213-M

설계심 상시 서버(Air · https://air-m1.taild09147.ts.net/)는 **쓸 때만** 켠다. 폰 텔레그램에서 봇에게 보낸다.

| 보내는 말 | 하는 일 |
|---|---|
| `ds on` | **전부** 켠다: Anchor · Point · Wing (한 DB). 메모리가 모자라면 남은 메모리를 한 줄로 알리고 계속 켠다 |
| `ds off` | **전부** 끈다. 저장한 말풍선 · 승인은 그대로 |
| `ds anchor on` · `ds anchor off` | POS(Anchor)만 켠다 · 끈다. 끌 때 Point 가 켜져 있으면 짝이라 같이 꺼진다 |
| `ds point on` · `ds point off` | 손님 화면(Point)을 켠다 — Anchor 가 꺼져 있으면 같이 켠다 · Point 만 끈다 |
| `ds wing on` · `ds wing off` | Wing 과 상담봇 · 가짜 직원 폰을 켠다 · 끈다. 답에 두 주소(`Wing` · `가짜 직원 폰`)가 온다 — 직원 폰 화면이 없는 버전이면 둘째 줄은 없다. `관리 화면(폰)` 주소를 열고 그 아래 이메일 · 비밀번호로 로그인하면 판매 분석이 바로 나온다 |
| `ds chat on` · `ds chat off` | **주문 대화**(가짜 손님 폰 · 상담봇 · 주문 서버 · Wing · 가짜 결제)를 한 번에 켠다 · 끈다. 답의 `손님 폰` 주소 하나만 폰에서 열면 된다 — 아래 "주문 대화" |
| `ds status` 또는 `ds` | 첫 줄 = 전체 · 그다음 Anchor · Point · Wing 이 켜져 있는지 한 줄씩(주소 포함) · 마지막 사용 · 자동 종료까지 남은 시간 |
| `ds <앱> on` | 다른 앱의 설계심을 켠다. "켜는 중…" 이 먼저 오고, 다 뜨면 주소가 따로 온다. 못 켜면 까닭 한 줄 |
| `ds <앱> off` · `ds <앱> status` | 그 앱을 끈다 · 상태를 본다 |
| `ds app status` | 지금 켜져 있는 앱과 켤 수 있는 앱 이름 |
| `ds help` | 쓸 수 있는 말 전부 |

켤 때는 "켜는 중…" 이 먼저 오고, 주소가 열리면 "떴음" 문자가 온다(보통 2~3분 · 전부는 더 걸린다). 켜져 있을 때 또 켜면 1시간을 다시 센다.
옛 이름 `ds pos …` · `ds customer …` 는 실행하지 않고 새 이름을 한 줄로 알려 준다. **2026-12-24 전의 `ds on`(POS + 손님 화면)은 이제 `ds point on` 이다.**

알아 둘 것:

- 한 번에 한 벌만 뜬다. 켜 둔 것에 하나를 더하거나 빼면(예: Anchor 가 켜진 채 `ds point on`, 둘 다 켜진 채 `ds point off`) **내리고 다시 띄운다** — 2~3분 걸리고, 말풍선은 남지만 시험 주문은 처음부터다.
- Wing 만 켜져 있을 때의 `ds anchor on` · `ds point on`, Anchor 가 켜져 있을 때의 `ds wing on` 은 켜지 않고 무엇을 보내면 되는지 답한다(같이 보기 = `ds on`).
- `ds on` 으로 켠 한 벌에는 **상담봇이 아직 없다**. 상담봇까지 보려면 `ds off` 뒤 `ds wing on`.

`<앱>` 은 `sim/apps/` 의 폴더 이름 또는 그 설정의 짧은 이름(`short`). **폰에서는 영문자로만 된 이름**을 쓴다(봇이 다른 글자가 섞인 글은 `ds help` 로 바꾼다) — 예: `ds store on` · `ds care on`.
한 번에 하나만 켠다. Anchor 쪽(`ds anchor on` · `ds point on`)이 켜져 있으면 "먼저 끄세요: ds off" 라고 답한다. 1시간 안 쓰면 저절로 꺼진다.
**열쇠(`ds <앱> key`)는 텔레그램에서 받지 않는다** — 대화 기록에 남는다. 터미널에서만. 켤 때마다 새로 만드는 시험용 로그인 값은 텔레그램에도 온다 — 값 하나에 말풍선 하나, 단추를 누르면 복사(M1-1219-IS).

**누가 켰나 (R0-1219-FG)**: 돈이 드는 값(진짜 AI 열쇠 자리)은 사람이 터미널이나 텔레그램에서 켰을 때만 넘어간다. 허브가 켜면(`ds` · `ds <앱> on` · 다른 맥에서 ssh) 가짜 AI 로 돌고, 상태에 `허브가 켬 · 가짜 AI` 한 줄이 나온다. 허브가 켜 둔 것을 사람이 다시 켜면 내리고 진짜로 새로 띄운다.

**허브는 사람이 켠 것을 내리지 못한다 (R0-1219-FI)**: 허브의 `ds on` · `ds off` · `ds <앱> off` 처럼 사람이 켠 것을 내리게 되는 말은 거절하고 까닭 한 줄을 답한다(종료 5). 허브가 켠 것도 사람이 한 번 더 켜면 그때부터 사람 것이다. 사람은 전과 같이 모두 되고, 안 쓰면 꺼지는 것도 같다. 허브 창 안에서 친 명령은 허브로 본다 — 텔레그램이나 다른 터미널에서 끈다.

**주문 대화 (M1-1219-FK)**: `ds chat on` → `손님 폰: https://…/customer-phone/` 을 폰에서 연다. 예 다섯 개 중 하나를 누르고 → [맞아요] → 링크(새 탭의 Wing) → 번호 [네] → 이름 · 매장 · 날짜 → QR. 손님 폰 탭으로 돌아와 [돈 들어온 것처럼] 을 누르면 Wing 탭이 결제 완료로 바뀐다. AI 는 늘 가짜(열쇠 없이 됨)이고 진짜 WhatsApp · 진짜 결제로는 아무것도 안 나간다. 다른 설계심이 켜져 있으면 켜지 않고 무엇을 먼저 끌지 답한다. 상태는 `ds chat status`. 설정 = `sim/apps/talk-to-order/`(짧은 이름 `chat`).

대소문자 · 앞뒤 공백은 가리지 않는다. 봇 allowlist 에 있는 사람의 글만 듣는다.

## 자동 종료

1시간 동안 아무도 안 쓰면 꺼진다(하루 종일 같은 규칙). 10분 전에 문자 1통, 꺼지면 1통.

- **쓴 것으로 셈**: 켜는 말(`ds point on` 등) · POS 에서 담기 · 결제 · 메뉴 이동 · 화면 새로 열기 · 손님 화면 입력 · 셸에서 말풍선 · 캡처 · 승인 저장
- **안 셈**: 열어 둔 화면이 저절로 부르는 것(손님 화면 1초 폴링 · 계산대 스냅샷 · QRIS 상태 확인) · 재배포
- **주의**: 셸에서 이미 받아 둔 타임라인을 넘겨 보기만 하는 것은 서버에 닿지 않아 셀 수 없다 → 경고 문자가 오면 거기 적힌 말(`ds anchor on` 또는 `ds point on`)을 보낸다

Air 가 재부팅되면 꺼진 채 시작한다. launchd 항목은 그대로 둔다 — 켜지는 것은 작은 컨트롤러(bash)뿐이고 서버는 켜는 말을 받을 때 뜬다.
꺼져 있는 동안 자동 재배포는 건너뛴다. 켜져 있을 때의 재배포는 전과 같다.

## 설치 (PR 머지 뒤 · Air 에서 1번)

컨트롤러는 머지 뒤 10분 안에 스스로 새 버전이 된다(떠 있던 서버는 켜짐으로 이어받음). 텔레그램 세션만 새로 띄운다.

```bash
bash ~/curiocity-live/sim-always-on/relay/scripts/tg-session-install.sh
tmux kill-session -t tg
```

1분 안에 세션이 다시 뜨고 "텔레그램 지시 처리용 Claude 세션이 다시 시작됨" 문자가 온다. 그다음 폰에서 `ds status` → `켜짐 · …` 또는 `꺼짐 · …` 으로 시작하는 답이 오면 정상.

Air 터미널에서 직접: `bash ~/curiocity-live/sim-always-on/relay/scripts/ds.sh status`

## 되돌리기

PR 을 revert 하면 컨트롤러가 10분 안에 전처럼 24시간 켜 두는 방식으로 돌아간다. 텔레그램 세션은 revert 뒤 위 설치 두 줄을 다시 실행한다.

## 구조

- `scripts/ds.sh` 명령 · `scripts/ds-lib.sh` 켜고 끄는 함수(컨트롤러 `sim-always-on.sh` 가 source) · `scripts/ds-core.mjs` 조작 판별 · 1시간 판단 · 글 해석
- 상태: `~/.hub-runner/sim-always-on/ds/want` (켜짐/꺼짐 · 시각 · 부팅 id) · `watch.json` (기록을 어디까지 읽었나)
- `ds.sh` 는 컨트롤러에게 부탁하고 결과를 기다린다. 컨트롤러가 없으면 직접 켜고 끈다.
- 끌 때 시험 DB 를 남기려고 `sim-boot-storeport.sh` 의 정리(DB drop)가 돌기 전에 그 프로세스를 먼저 내린다. 남은 DB 는 1개 약 20MB · 다음에 켜면 새 DB 로 시작한다(재배포 때와 같음).
- 텔레그램: `tg-session.sh` 가 tmux `tg` 의 Claude 세션에 지침(`~/.hub-runner/tg-session/ds-prompt.md`)을 덧붙인다 → 세션이 `ds.sh tg --from <user_id> '<글>'` 을 실행하고 출력을 그대로 답한다.
- 다른 앱: `ds.sh tg` → `ds.sh app` → 터미널과 같은 `scripts/sim-up.mjs`. 켜기는 뒤에서 기다리는 프로세스(`ds/app-<앱>.wait/`)가 끝을 보고 문자를 보낸다. 같은 앱을 또 켜 달라고 하면 새로 기다리지 않는다.
- 재부팅 판단: 켤 때 적은 부팅 id 와 지금 id 가 다르면 꺼진 것으로 본다. 어느 한쪽이라도 못 읽었으면(`unknown`) 비교하지 않는다. 판단한 순간은 `ao.log` 에 남는다(M0-1213-W).
- 이름(M2-1219-DE): Anchor · Point = 상시 서버 한 벌에서 보일 칸만 고른다(`ds/lanes` → `SIM_LANES`) · Wing = `sim-up.mjs wing` · 전부 = `sim-up.mjs one-shop`(짧은 이름 store). `ds.sh` 의 `unit_go` 가 지금 켜진 것을 보고 정한다.
- 테스트: 이름 `scripts/__tests__/ds-units.test.mjs` · `node --test scripts/__tests__/ds.test.mjs` (약 2분) · 다른 앱 `scripts/__tests__/ds-app-tg.test.mjs`
