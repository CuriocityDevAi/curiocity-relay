# 원장 plan.json — Kyu 할 일 · 보유 · 끝나는 조건 (M1-1217-C)

> 한 줄: **Kyu 할 일은 `kyu_todo` 한 곳에만** 둔다. 항목마다 **안정된 `id`** 와 **기계가 판정하는 `resolves_when`** 을 적는다.
> Air 의 `ledger-sync` 가 10분마다 조건을 확인해 끝난 항목을 저절로 닫고, 낡거나 어긋나면 `health` 칸과 `ledger/ledger-alerts.md` 에 경고를 남긴다.

## 왜

TOWER 의 "지금 내가 할 일"(kyu_todo)과 "Kyu 가 풀 것"(held 중 `wait_kind=kyu`)이 따로 적혀 서로 어긋났고,
일이 끝났는지를 오케 기억에 맡겨 둘 다 낡았다(12-14 09:00 이후 손 갱신 끊김). 그래서

1. Kyu 할 일은 한 목록(`kyu_todo`)에만 — 검사기가 강제한다.
2. 항목마다 "무엇이 되면 끝인지"(`resolves_when`)를 적는다.
3. 기계(`scripts/ledger-sync.mjs` · Air launchd 10분)가 확인해 닫는다.
4. 낡거나 어긋나면 경고(`health` · `ledger/ledger-alerts.md` · PR CI 빨강).

## 항목 칸 (kyu_todo · held 공통으로 더한 것)

| 칸 | 뜻 |
|---|---|
| `id` | `K-MMDD-NN`(kyu_todo) · `H-MMDD-NN`(held). 한 번 붙이면 바꾸지 않는다. 중복 금지. |
| `resolves_when` | 조건 글 배열 · **전부 충족 = 끝**(AND). 비우면 안 됨. 기계가 못 보는 일이면 `["manual"]`. |
| `then` (held 만) | 조건이 충족되면 지우는 대신 이 칸들로 갈아 끼운다(다음 단계). 예 `{ "wait_kind": "free", "after": "빈 허브가 생기면", "resolves_when": ["manual"] }`. `then.wait_kind=kyu` 금지. |
| `ref` (held 만) | `wait_kind=kyu` 를 held 에 꼭 남겨야 할 때만 · kyu_todo 의 id 를 가리킨다. 그 kyu_todo 가 닫히면 같이 닫힌다. |

기존 칸(`title` · `hub` · `order` · `wait_kind` · `after` · `waiting_for` · `status` …)은 그대로다. 새 칸은 읽는 곳이 모르면 무시한다(하위 호환).

## 조건 종류

| 조건 | 충족 | 판정 근거 |
|---|---|---|
| `pr:<repo>#<n>:merged` | PR 이 머지됨 | `gh pr view` (Air 의 gh 인증 · 비공개 storeport/fork 포함). `<repo>` = `storeport` · `fork` · `relay` 또는 `owner/name` |
| `claim:<ID>:done` | 허브 일감이 done | relay `status/claims/<ID>.json` 의 `state: done` |
| `channel:path-approved-after:<ISO>` | 그 시각 뒤에 설계심 채널에 `path: … approved` 커밋 | curiocity-sim-channel 전용 clone 의 커밋 제목 · 시각 |
| `channel:proposal-picked:<BB id>` | 그 말풍선의 시안이 골라짐 | 채널 `proposals/<BB>/picked*` 파일 · `meta.json` 의 `picked:true`(또는 `status/state: picked`) · `pick:`/`picked:` 커밋 제목 — **채널에 아직 고름 표시 규약이 없다**(규약이 정해지면 이 판정만 맞춘다) |
| `file-exists:<relay 경로>` | relay main 에 그 파일이 있음 | 예 `m1/M1-1217-C-report.md` |
| `manual` | 사람이 닫음(기계는 절대 안 닫음) | 다른 조건과 섞지 않는다 |

확인할 수 없는 조건(gh 실패 · 채널 clone 실패)은 "아직"과 같게 다룬다 — 확인 못 한 채로 닫지 않는다.

## 닫힘 규칙 (ledger-sync)

- 🔴 **검사 오류 항목은 sync 가 건드리지 않는다** — id 없음 · 모르는 조건 · `then` 이 바르지 않음 · 중복 id · ref 없는 `wait_kind=kyu` 인 항목은 조건이 맞아도 닫지도 넘기지도 않고 `ledger/ledger-alerts.md` 경고로만 남긴다(오케가 main 에 바로 올린 원장은 PR 검사기를 거치지 않으므로 · M0-1217-C blocker).
- `kyu_todo` 항목: 조건이 전부 충족되면 **목록에서 뺀다**(기존 `status` 칸은 사람 글이라 덮지 않는다). 그 id 를 `ref` 로 가리키는 held 도 같이 뺀다 — 그 held 에 `then` 이 있으면 빼지 않고 다음 단계로(`ref` 는 뗀다).
- `held` 항목: `then` 이 있으면 다음 단계로 갈아 끼우고, 없으면 뺀다.
- `claim:<ID>:done` 은 claim 파일의 `state` 만 본다(`status` 키는 무시).
- 닫을 때마다 `changes` 맨 앞에 한 줄: `{ kind: "close", origin: "ledger-sync", item: "<id> 닫힘 — <제목> (조건 충족: …)" }`.
- 무엇이든 닫으면 `updated_at` 을 지금으로. **`basis.at` 은 건드리지 않는다** — 오케 손 기록 시각이라 낡음 경고의 기준이다(기계가 올리면 "오케가 잊음"이 묻힌다).
- **닫은 것이 없으면 plan.json 은 쓰지 않는다** — 경고가 바뀌었으면 `ledger/ledger-alerts.md` 만 커밋.
- 결과가 같으면 커밋하지 않는다(멱등). 커밋 메시지 `ledger-sync: N개 닫음 (id …) · health …`. push 가 앞질러지면 다시 받아 처음부터 다시 계산(최대 3번) — 오케 손 기록을 덮지 않는다.
- 작업은 전용 clone(`~/.hub-runner/ledger-sync/relay`)에서만. 러너 폴더는 건드리지 않는다.

## health 칸 · 경고 파일

`plan.json` 맨 끝 `health` (무엇이든 닫는 회차에만 갱신):

```json
"health": { "ok": true, "mismatches": [] }
```

- `stale_min`(손 기록 낡음) = 가장 최근 claim done 시각 − `basis.at`(분 · 음수면 0) — **경고 파일에만** 쓴다(plan.json 에 두면 claim done 마다 plan.json 커밋이 생김). **120분 넘으면 경고.**
- `mismatches` = 검사기 오류 + 경고 문장. 시각을 넣지 않아 입력이 같으면 같은 값(멱등).
- 같은 내용을 `ledger/ledger-alerts.md` 에 사람이 읽을 글로.
- TOWER 는 `health.ok=false` 면 경고 줄을 띄우면 된다(이번 일감에서 TOWER 쪽은 안 고침).
  - **12-18 TOWER 통합(판 1218-A)**: Kyu 할 일 = `kyu_todo` 한 칸(held 의 `wait_kind=kyu` 는 TOWER 가 안 그림 · 오케스트레이터 칸엔 "Kyu 할 일 N개 → 위 칸" 한 줄만) · 지금 가능 / 대기(기다리는 것 · 누가 풀지) 가지 표기 · 체크 = TOWER db `kyu_done/<K-id>`(done · comment · seen) · `health.ok=false` 면 빨간 경고 줄. 오케 틱이 `kyu_done` 을 읽어 done 인 K-id 를 plan.json 에서 닫는다(handoff 0절).
  - **12-18 TOWER 1218-B(Kyu 06:43 JST)**: 맨 위 칸 = 오케스트레이터 집계(열린 일 = 내가 할 일 · 내 차례 전 · 앞 일감 · 오케 · 날짜) → 누르면 분류별 집계 → 분류 누르면 목록 → 상세(체크 · 말 남기기는 1218-A 그대로 · db `kyu_done` 같은 자리). 맨 위 칸 아래 "내가 할 일 N개 바로 보기" 지름길. 되돌아오면 스크롤 · 펼침 유지.
  - **12-19 TOWER 1219-A(Kyu 07:00 JST "응 장소별로 묶어줘.")**: `kyu_todo[].place` = `laptop`(노트북만) · `ipad2`(POS + 손님 화면 iPad) · `ipad1`(POS iPad 1대) · `machine`(Air · iMac 앞). 새 할 일을 적을 때 **꼭 넣는다** — 없으면 TOWER 가 "자리 미정"으로 묶는다. 여러 자리가 필요한 일은 지금 할 단계의 자리.

## 검사기 (`scripts/ledger-check.mjs` · CI `ledger-check`)

| 검사 | PR | main |
|---|---|---|
| JSON 유효 | 빨강 | 경고 |
| kyu_todo · held 마다 `id` · 꼴 · 중복 없음 | 빨강 | 경고 |
| `resolves_when` 있음 · 아는 꼴 · `manual` 단독 | 빨강 | 경고 |
| held 에 `wait_kind=kyu` 가 kyu_todo 와 따로 있음(ref 없음) · held 의 `ref` 가 kyu_todo 에 없는 id(wait_kind 와 상관없이) | 빨강 | 경고 |
| held(· `then`) 의 `pr:` · `claim:` 조건 번호(`#596` · `M0-1217-F`)가 그 항목의 `after` · `waiting_for` 글에 없음 | 빨강 | 경고 |
| held `then` 이 바름(`resolves_when` 있음 · kyu 금지 · kyu+ref 면 `then.wait_kind` 필요) | 빨강 | 경고 |
| 손 기록 낡음 > 120분 | 경고 | 경고 |

로컬: `node scripts/ledger-check.mjs --mode pr` (종료코드 1 = 오류).

## 켜기 · 끄기 · 상태 (Air)

```bash
bash scripts/ledger-sync-install.sh --load   # 설치 + 시작 (머지 뒤 오케가 1번)
ds sync status                               # 켜짐/꺼짐 · 마지막 회차(last.json 에 script_sha · 옛 사본이 도는지 확인) · 로그 끝
ds sync off                                  # 끄기 = OFF 파일 ~/.hub-runner/ledger-sync/OFF (재부팅 뒤에도 꺼진 채)
ds sync on                                   # 다시 켜기
bash scripts/ledger-sync-install.sh --remove # launchd 에서 내리기
node scripts/ledger-sync.mjs --dry-run       # 닫힐 항목만 보기 (파일 · 커밋 없음)
```

## 오케가 새 항목을 넣을 때 규칙

1. Kyu 가 해야 하는 일(실기 · 결정 · 설치)은 **kyu_todo 에만**. held 에 `wait_kind=kyu` 로 두지 않는다.
2. `id` 는 그날 날짜로 다음 번호(`K-1217-06` · `H-1217-22`). 이미 쓴 번호는 닫혀도 다시 쓰지 않는다.
3. `resolves_when` 은 끝을 **사실로** 적는다: 머지될 PR · done 될 claim · 생길 리포트 파일. 정말 사람만 아는 끝이면 `["manual"]`.
4. held 가 "앞 일 끝나면 빈 허브 대기로" 처럼 단계가 있으면 `then` 에 다음 단계를 적는다.
4-1. **기다림을 바꾸면 `resolves_when` 도 바꾼다 — 안 바꾸면 검사가 잡는다**(조건 번호가 `after` · `waiting_for` 에 없으면 오류 · ledger-sync 는 그 항목을 건드리지 않고 경고 파일에만 · R0-1217-Q). 기계가 다음 단계로 넘길 때는 옛 `after` · `waiting_for` 를 changes 줄에 남긴다.
4-2. **`after` 에 번호(일감 ID · `#PR`)가 있으면 검사는 `after` 만 본다 — 기다림을 옮기면 `after` 와 `resolves_when` 을 같이 바꾼다**(`waiting_for` 에 남은 옛 번호로는 통과하지 않음 · `then` 도 같음 · R0-1217-W).
5. 손으로 닫을 때(`manual`)는 항목을 빼고 `changes` 에 한 줄을 남긴다.
6. id · resolves_when 이 없는 손 기록 원장을 한꺼번에 이행할 때는 `node scripts/ledger-migrate.mjs ledger/plan.json` (제목 빠짐 0 · 기존 칸 그대로 · 낡은 규칙은 manual 로).
7. PR 로 plan.json 을 고치면 CI 가 위 규칙을 검사한다. main 에 직접 쓸 때는 `node scripts/ledger-check.mjs` 를 한 번 돌린다.
