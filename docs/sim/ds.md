# 설계심 켜기 · 끄기 (ds) — M1-1213-M

설계심 상시 서버(Air · https://air-m1.taild09147.ts.net/)는 **쓸 때만** 켠다. 폰 텔레그램에서 봇에게 보낸다.

| 보내는 말 | 하는 일 |
|---|---|
| `ds on` | 최신 승인 코드로 켠다. "켜는 중…" 이 먼저 오고, 주소가 열리면 "떴음" 이 온다(보통 2~3분). 켜져 있을 때 보내면 1시간을 다시 센다 |
| `ds off` | 끈다. 저장한 말풍선 · 승인 · 시험 DB 는 그대로 |
| `ds status` 또는 `ds` | 켜짐/꺼짐 · 마지막 사용 · 자동 종료까지 남은 시간 · 메모리 · 버전 |

| `ds <앱> on` | 다른 앱의 설계심을 켠다. "켜는 중…" 이 먼저 오고, 다 뜨면 주소가 따로 온다. 못 켜면 까닭 한 줄 |
| `ds <앱> off` · `ds <앱> status` | 그 앱을 끈다 · 상태를 본다 |
| `ds app status` | 지금 켜져 있는 앱과 켤 수 있는 앱 이름 |
| `ds help` | 쓸 수 있는 말 전부 |

`<앱>` 은 `sim/apps/` 의 폴더 이름 또는 그 설정의 짧은 이름(`short`). **폰에서는 영문자로만 된 이름**을 쓴다(봇이 다른 글자가 섞인 글은 `ds help` 로 바꾼다) — 예: `ds wing on` · `ds store on` · `ds care on`.
한 번에 하나만 켠다. 상시 설계심(`ds on`)이 켜져 있으면 "먼저 끄세요: ds off" 라고 답한다. 1시간 안 쓰면 저절로 꺼진다.
**열쇠(`ds <앱> key`)는 텔레그램에서 받지 않는다** — 대화 기록에 남는다. 관리 화면 로그인 값도 텔레그램에는 보내지 않는다. 둘 다 터미널에서.

대소문자 · 앞뒤 공백은 가리지 않는다. 봇 allowlist 에 있는 사람의 글만 듣는다.

## 자동 종료

1시간 동안 아무도 안 쓰면 꺼진다(하루 종일 같은 규칙). 10분 전에 문자 1통, 꺼지면 1통.

- **쓴 것으로 셈**: `ds on` · POS 에서 담기 · 결제 · 메뉴 이동 · 화면 새로 열기 · 손님 화면 입력 · 셸에서 말풍선 · 캡처 · 승인 저장
- **안 셈**: 열어 둔 화면이 저절로 부르는 것(손님 화면 1초 폴링 · 계산대 스냅샷 · QRIS 상태 확인) · 재배포
- **주의**: 셸에서 이미 받아 둔 타임라인을 넘겨 보기만 하는 것은 서버에 닿지 않아 셀 수 없다 → 경고 문자가 오면 `ds on` 을 보낸다

Air 가 재부팅되면 꺼진 채 시작한다. launchd 항목은 그대로 둔다 — 켜지는 것은 작은 컨트롤러(bash)뿐이고 서버는 `ds on` 때 뜬다.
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
- 끌 때 시험 DB 를 남기려고 `sim-boot-storeport.sh` 의 정리(DB drop)가 돌기 전에 그 프로세스를 먼저 내린다. 남은 DB 는 1개 약 20MB · 다음 `ds on` 은 새 DB 로 시작한다(재배포 때와 같음).
- 텔레그램: `tg-session.sh` 가 tmux `tg` 의 Claude 세션에 지침(`~/.hub-runner/tg-session/ds-prompt.md`)을 덧붙인다 → 세션이 `ds.sh tg --from <user_id> '<글>'` 을 실행하고 출력을 그대로 답한다.
- 다른 앱: `ds.sh tg` → `ds.sh app` → 터미널과 같은 `scripts/sim-up.mjs`. 켜기는 뒤에서 기다리는 프로세스(`ds/app-<앱>.wait/`)가 끝을 보고 문자를 보낸다. 같은 앱을 또 켜 달라고 하면 새로 기다리지 않는다.
- 재부팅 판단: 켤 때 적은 부팅 id 와 지금 id 가 다르면 꺼진 것으로 본다. 어느 한쪽이라도 못 읽었으면(`unknown`) 비교하지 않는다. 판단한 순간은 `ao.log` 에 남는다(M0-1213-W).
- 테스트: `node --test scripts/__tests__/ds.test.mjs` (약 2분) · 다른 앱 `scripts/__tests__/ds-app-tg.test.mjs`
