# 설계심 화면 시험 자동 러너 (sim-e2e) · Kyu 단계 안내

> M3-1217-X · M3-1218-B · M3-1218-D(보안 리뷰 R0-1218-A · R0-1218-C 고침) · K-1217-23 (B) · K-1218-01. 설계심을 고치는 PR 마다 화면 시험 103개(`scripts/__tests__/sim-flow`)를 Air 에서 자동으로 돌린다.
> 워크플로 `.github/workflows/sim-e2e.yml` · 설치 `scripts/sim-e2e-runner-install.sh` · 지우기 `scripts/sim-e2e-runner-uninstall.sh` · DB 가르기 `scripts/sim-e2e-db-wall.sh` · 막는 설정 점검 `scripts/sim-e2e-guard-check.mjs`.

## 왜 막는 설정이 필요한가

relay 는 **공개 저장소**다. 아무나 포크해서 PR 을 열 수 있다. Mac 에 붙인 러너가 그런 PR 을 그대로 돌리면, 모르는 사람이 쓴 코드가 Air 에서 실행된다.

**포크 PR 을 막는 진짜 경계는 GitHub 저장소 설정 "모든 외부 기여자 승인"(아래 단계 ①) 하나뿐이다.** 포크 PR 은 PR 쪽 워크플로 파일로 돈다. 그래서 포크는 워크플로의 `if:` 조건 · 가드 점검 단계를 지우거나, 새 워크플로 파일에 `runs-on: [self-hosted, sim-e2e]` 를 적을 수 있다. 파일 안의 막는 설정은 **같은 저장소에서 실수로 새는 것**을 막을 뿐이다. 그래서 다음 두 가지를 꼭 지킨다.

- 저장소 설정을 "모든 외부 기여자 승인"으로 두고, 러너 등록 **전**과 켜기 **직전**에 두 번 확인한다.
- **포크 PR 이 `.github/workflows/` 나 `scripts/sim-*` 를 고쳤으면 Approve and run 을 누르지 않는다.**

또 러너 사용자 `simci` 는 Kyu 본 계정의 비밀 파일을 읽지 못하게 한다(아래 단계 ③). 설정이 뚫려도 꺼낼 것이 없게 하기 위해서다.

그 위에 파일 안에서 다섯 겹으로 막는다.

| 막는 설정 | 어디서 지키나 |
| --- | --- |
| ① 같은 저장소 가지에서 연 PR 만 돈다 | 워크플로 잡 `if:` 를 `\|\|` 로 나눈 갈래마다 `head.repo.full_name == github.repository` 를 `&&` 로 품음(또는 손으로 돌리기 갈래) · 가드 점검 ① · 같은 저장소 실수 방지용(포크는 지울 수 있음) |
| ② 외부 기여자 PR 은 승인해야 돈다 · `pull_request_target` 금지 | 저장소 설정(아래 단계 ①) · 포크를 막는 유일한 경계 · 모든 워크플로 파일에 `pull_request_target` 없음 · 아는 이벤트만(가드 점검 ②) |
| ③ 권한은 읽기만 · 비밀 없음 | 워크플로 `permissions: contents: read` 만 · `secrets` 낱말 0(대소문자 무시) · `${{ }}` 식은 아는 것 3개만(가드 점검 ③) · 체크아웃 `persist-credentials: false` |
| ④ 비밀 없는 전용 사용자로만 러너 | `runs-on: [self-hosted, sim-e2e]` · 다른 워크플로 파일은 GitHub 호스트(`ubuntu-*` · `windows-*`)에서만 돎(가드 점검 ④) · 설치 스크립트가 본 계정 · 관리자 · 비밀 파일 있는 계정이면 멈춤 · 본 계정 비밀 파일 잠금(아래 단계 ③) |
| ⑤ 상시 설계심 8094/8095 와 안 겹침 | 포트 가드 단계 · 시험은 own-stack 이 새 DB · 임시 포트(백엔드 8089~8092 · 설계심 8392~8397)로 한 벌 띄움 · 단계(steps) 전체를 지문으로 잠금(가드 점검 ⑤) |

가드 점검은 이렇게 돌린다. 다섯 줄 모두 ✓ 이고 `가드 점검 5/5` 이 나와야 한다.

```bash
node scripts/sim-e2e-guard-check.mjs
```

러너가 꺼져 있어도 GitHub 호스트 CI(`sim-charter.yml` 의 `dup-gate` 잡)가 모든 PR 에서 이 점검과 그 시험을 돌린다. 다른 워크플로에 `self-hosted` 를 실수로 넣은 PR 도 여기서 빨강이 된다.

가드 점검은 **아는 모양만 통과시키고 모르는 모양이면 빨강**이다. 속임수가 아닌 평범한 수정도 빨강이 될 수 있다.

- 모르는 모양(앵커 · 따옴표 키 · `{ }` 잡 · 줄을 이어 쓴 `if` 등)이면 줄 번호와 함께 알려 준다. 다른 워크플로들처럼 평범하게 풀어 쓴다.
- `sim-e2e.yml` 의 단계(steps)를 일부러 고쳤으면 새 지문을 찍어 준다. 바뀐 단계를 사람이 읽고 확인한 뒤 `scripts/sim-e2e-guard-check.mjs` 의 `STEPS_SHA256` 을 그 값으로 바꾼다.

## 지금 저장소 설정 (12-19 05:13 WIB 읽기만)

- 외부 기여자 승인: **`all_external_contributors`(모든 외부 기여자 승인)** — Kyu 가 바꿨고 읽어서 확인했다. 단계 ① 은 끝났다.
- 기본 토큰 권한 `read` · PR 승인 권한 없음 — 그대로 좋다.
- 등록된 러너 0대.

## Kyu 단계 (처음 하는 사람 기준)

명령 블록은 그대로 복사해 붙인다. 설명은 블록 밖에 있다. **순서를 지킨다** — 저장소 설정(①) · 비밀 파일 잠금(③) · DB 가르기(③-나)가 러너 등록(⑤)보다 먼저다. 러너가 등록되는 순간부터 포크 PR 이 이 러너를 노릴 수 있기 때문이다.

### 노트북에서 할 때 (Air 앞에 없을 때)

노트북 Finder → 이동 → 서버에 연결 → `vnc://100.104.181.76` → **Kyu 본 계정(`kyu.lee`)** 으로 들어간다. "확인"은 12-19 에 Air 설정을 읽었거나 Apple 문서에서 본 것이고, 화면 공유로 실제로 해 본 단계는 없다.

| 단계 | 노트북에서 되나 |
| --- | --- |
| ② 사용자 만들기 | 될 것으로 봄 · `kyu.lee` 는 관리자다(확인). 관리자 암호 창이 화면 공유에서 입력되는지는 미확인 |
| ③ 비밀 파일 잠그기 | 된다 · `kyu.lee` 화면의 터미널에 명령만 붙인다 |
| ③-나 DB 가르기 | 된다 · `kyu.lee` 화면의 터미널에 명령을 붙이고 관리자 암호를 한 번 넣는다(터미널 입력) |
| ④ 등록 토큰 | 된다 · 노트북 터미널에 이 저장소 관리자로 `gh` 로그인이 있으면 노트북에서 바로 받는다(노트북 로그인 여부 미확인). 그러면 토큰이 노트북 클립보드에 있어 ⑤ 에 붙이기 쉽다 |
| ⑤ 설치 (`simci` 화면) | **미확인** · `simci` 화면으로 넘어가야 한다(아래 "사용자 전환"). 넘어가지면 나머지는 터미널 붙여넣기다 |
| ⑥ 서비스 켜기 (`simci` 화면) | **미확인** · ⑤ 와 같은 화면에서 이어서 한다. `simci` 는 로그아웃하지 않고 `kyu.lee` 로 전환만 해서 돌아온다 |
| ⑦ 확인 · 켜기 | 된다 · 웹은 노트북 브라우저에서, ③-1 찾기는 `kyu.lee` 화면 터미널에서 한다 |

**사용자 전환(⑤ · ⑥)**

- 빠른 사용자 전환은 Air 에 켜져 있다(확인). `kyu.lee` 로 화면 공유에 들어간 뒤 오른쪽 위 사용자 메뉴에서 `simci` 를 고른다. 화면 공유 안에서 이 전환이 되는지는 Apple 문서에서 찾지 못했고, 전환해도 화면이 본 계정에 머문다는 [사용자 글](https://discussions.apple.com/thread/254769702)이 있다 — **미확인**. 안 되면 ⑤ · ⑥ 은 Air 앞에서 한다(①~④ 까지만 해 두어도 러너가 없어 위험 없음).
- 처음부터 `simci` 이름으로 화면 공유에 들어가는 길은 지금 막혀 있다. 허용 명단에 관리자 그룹만 있고(확인) `simci` 는 일반 사용자다. 이것을 풀려고 `simci` 를 관리자로 만들지 않는다.

**본 계정의 허브 러너가 멈추지 않나**

- **전환**은 괜찮다. Apple 문서에 [뒤로 물러난 로그인 세션도 계속 돈다](https://developer.apple.com/library/archive/documentation/MacOSX/Conceptual/BPMultipleUsers/Concepts/FastUserSwitching.html)고 되어 있다(오래된 문서 · 이 Air 에서 실제 전환은 미확인). 전환 뒤 허브가 살아 있는지 한 번 본다.
- 🔴 **`kyu.lee` 를 로그아웃하지 않는다.** 허브 러너 · 상시 설계심 · Postgres 가 모두 `kyu.lee` 로그인에 매인 LaunchAgent 다(확인). 로그아웃하면 셋 다 멈춘다(화면 시험은 `simci` 자신의 Postgres 를 쓴다 · ⑤-5).
- Air 재부팅 뒤에는 `kyu.lee` 가 자동 로그인된다(확인). `simci` 는 자동으로 안 되므로 ⑥ 의 "한 번 다시 로그인"에도 같은 전환이 필요하다.

### ① GitHub 저장소 설정 바꾸기 · 확인 (웹 · 먼저 · 12-19 끝남)

1. https://github.com/CuriocityDevAi/curiocity-relay/settings/actions 를 연다.
2. **Fork pull request workflows from outside collaborators** 에서 **Require approval for all outside collaborators** 를 고르고 **Save**.
3. 같은 화면 **Workflow permissions** 가 **Read repository contents and packages permissions** 인지 본다(지금 그렇다).

바꾼 뒤 확인은 Kyu 본 계정 터미널에서 한다. `all_external_contributors` 가 나와야 다음 단계로 간다.

```bash
gh api repos/CuriocityDevAi/curiocity-relay/actions/permissions/fork-pr-contributor-approval --jq .approval_policy
```

앞으로 지킬 것: 포크 PR 에 **Approve and run** 단추가 보여도, 그 PR 이 `.github/workflows/` 나 `scripts/sim-*` 를 고쳤으면 **누르지 않는다**. 누르는 순간 그 PR 이 쓴 워크플로가 Air 에서 돈다.

### ② Air 에 전용 macOS 사용자 만들기 (관리자 암호 필요)

1. Air → 시스템 설정 → **사용자 및 그룹** → **사용자 추가…** (관리자 암호 입력).
2. 새 계정: **일반 사용자**(관리자 아님) · 이름 `simci` · 암호는 아무 데도 적지 않는다.
3. 이 계정에는 ssh 키 · gh 로그인 · 결제 · 메일을 넣지 않는다. 설치 스크립트가 `~/.ssh/id_*` · `~/.config/gh/hosts.yml` · `~/.git-credentials` · `~/.netrc` 를 보면 멈춘다.

### ③ Kyu 본 계정의 비밀 파일 잠그기 (Kyu 본 계정 터미널 · 러너 등록 전)

Kyu 본 계정 홈(`/Users/kyu.lee`)은 다른 사용자도 읽을 수 있는 권한(755)이다. `~/.ssh` · gh 토큰 파일은 본인만 읽을 수 있지만, 그 밖의 파일은 `simci` 에서 읽힌다. 12-18 에 `~/projects/storeport/apps/commerce-core/.env` 와 `~/curiocity-live/storeport-wts/hub-m2/apps/commerce-core/.env` 두 개가 다른 사용자 읽기 가능으로 확인됐다. 홈 자체는 열어 둔다 — 워크플로가 `~/projects/pos-m3` · `~/projects/storeport` 사본을 읽어 와야 하기 때문이다.

1. 다른 사용자가 읽을 수 있는 비밀 파일을 찾는다(1분쯤 걸린다 · 12-18 이 Mac 에서 62초). 나오는 경로를 본다. 깊이 제한은 없다. 이미 남이 못 들어가는 폴더(700)와 `node_modules` · `.git` 은 건너뛰고, 비밀이 없는 본보기 파일(`.env.template` · `.env.example`)은 뺀다. `simci` 도 macOS 기본 그룹 `staff` 에 들어가므로 그룹 읽기 권한도 같이 본다.

```bash
/usr/bin/find ~ -type d \( -name node_modules -o -name .git -o ! -perm +011 \) -prune -o -type f \( -name '.env*' -o -name '*.env' -o -name '*.pem' -o -name '*.key' \) ! -name .env.template ! -name .env.example -perm +044 -print
```

2. 찾은 파일을 본인만 읽게 바꾸고, 허브 · 설정 · Claude · 상시 설계심(`~/curiocity-live`) 폴더를 본인 전용으로 닫는다. 홈 바로 아래 `~/.zshrc` 와 그 백업 파일도 다른 사용자가 읽을 수 있어 같이 잠근다(12-19 이름 · 권한만 봄 · 안에 비밀이 있는지는 열어 보지 않아 모름). 폴더를 통째로 닫으면 그 안에 나중에 생기는 `.env` 도 `simci` 가 못 읽는다. 허브 러너 · 상시 설계심 · 감시 장치 · Claude 는 모두 Kyu 본 계정으로 돌므로 그대로 돈다(12-18 프로세스 주인과 LaunchAgent 를 읽어 확인 · 실제로 닫아 보지는 않음).

```bash
/usr/bin/find ~ -type d \( -name node_modules -o -name .git -o ! -perm +011 \) -prune -o -type f \( -name '.env*' -o -name '*.env' -o -name '*.pem' -o -name '*.key' \) ! -name .env.template ! -name .env.example -perm +044 -exec chmod go-rwx {} +
chmod 700 ~/.hub-runner ~/.config ~/.claude ~/curiocity-live
chmod go-rwx ~/.zshrc*
ls -l ~/.zshrc*
```

3. 2번의 마지막 줄에 나온 `.zshrc` 파일이 모두 `-rw-------` 인지 보고, 1번 명령을 다시 돌려 **아무것도 안 나오는지** 본다. 나중에 `.env` 를 새로 만들면 다시 열려 있을 수 있으니, 켜기 직전(⑦)에 한 번 더 돌린다.

### ③-나 DB 가르기 (Kyu 본 계정 터미널 · 러너 등록 전)

시험 러너는 본 계정의 Postgres(5432 · 허브 시험과 상시 설계심이 같이 씀)를 쓰지 않는다. `simci` 는 자기 Postgres(5433 · ⑤-5)를 따로 띄우고, 5432 에는 닿지 못하게 한다. 본 계정 쪽 접속 방법은 그대로라 허브 · 설계심에서 고칠 것이 없고, Postgres 를 다시 켜지도 않는다. ② 에서 `simci` 를 만든 뒤에 한다.

1. 할 일만 미리 본다(바뀌는 것 없음).

```bash
cd ~/projects/curiocity-relay
bash scripts/sim-e2e-db-wall.sh wall
```

2. 진짜로 한다. 관리자 암호를 한 번 묻는다. 끝에 본 계정 접속 6가지가 되는지, `simci` 접속 6가지가 막히는지 스스로 확인하고, **하나라도 어긋나거나 중간에 멈추면(명령 실패 · Ctrl-C · Ctrl-\\ · 터미널 창 닫힘) 스스로 되돌린다.** 되돌린 뒤에도 본 계정 접속 6가지를 다시 보여 준다. 마지막 줄이 `끝 · 벽이 섰다` 여야 한다. 아니면 여기서 멈추고 러너를 등록하지 않는다.

```bash
bash scripts/sim-e2e-db-wall.sh wall --apply
```

   - 창이 닫혔으면 새 창에서 아래 되돌리기 한 줄을 한 번 돌린다(이미 치워졌어도 해가 없다). 화면이 없으면 관리자 암호를 물을 수 없어 방화벽 쪽이 남을 수 있다. 무엇을 했는지는 Postgres 자료 폴더의 `sim-e2e-wall.log` 에 있다.
   - `⚠ 다 못 치움` 이 나오면 남은 것과 손으로 칠 한 줄이 같이 나온다. 디스크가 찼는지 먼저 보고(찼으면 비우고) 그 한 줄을 그대로 붙인다. Mac 이 꺼지거나 강제 종료(`kill -9` · 활성 상태 보기의 "강제 종료")되거나 `bash` 자체가 고장 난 때는 어떤 프로그램도 알아챌 수 없어 스스로 되돌리지 못하고 안내도 못 띄우니 이때도 되돌리기 한 줄을 돌린다.
   - 바꾸기 전 설정 파일 사본 2개(`*.before-sim-e2e-wall`)가 같은 폴더에 남는다. 되돌린 뒤에도 안 지우고, 다시 세워도 처음 것 그대로다. Mac 전체의 방화벽(pf) 기능이 꺼져 있었다면 켜진다(우리가 넣는 규칙은 한 줄뿐).
   - **이미 선 벽에 다시 하다 실패하면 벽이 치워진다.** 러너가 등록된 뒤에 다시 할 때는 먼저 러너를 멈춘다(아래 "끄는 법").

3. 나중에 다시 확인할 때(바뀌는 것 없음 · 관리자 암호를 물을 수 있음) — ⑦ 에서 켜기 직전, **Air 재부팅 · macOS 업데이트 · Postgres 업데이트 뒤**, `simci` 를 지웠다 다시 만든 뒤에 돌린다. 어긋나면 러너를 멈추고 2번을 다시 한다.
   - `check` 는 설정 파일의 틀린 줄과 빠진 줄(빈 파일 포함)도 본다. `틀리거나 빠진 줄` 이 나오면 Postgres 를 다시 켜지 말고, 같은 폴더의 `*.before-sim-e2e-wall` 과 견주어 틀린 줄은 지우고 빠진 줄은 채운다. 그다음 러너를 멈추고 2번을 다시 한다(우리 줄은 2번이 다시 넣는다).
   - **재부팅 뒤 순서: `check` 먼저, `simci` 로그인은 그다음.** 벽이 사라져도 러너는 스스로 알아채지 못한다.
   - Postgres 큰 버전이 바뀌면(16 → 17 등) 자료 폴더가 새로 생겨 소켓 쪽 벽이 없다. 스크립트의 기본 폴더도 16 것이므로, 명령 앞에 `WALL_PGDATA=<새 자료 폴더>` 를 붙여 2번부터 다시 한다.

```bash
bash scripts/sim-e2e-db-wall.sh check
```

되돌리기는 한 줄이다. **러너가 등록돼 있으면 먼저 러너를 멈춘다**(아래 "끄는 법"). 세울 때 명령 앞에 `WALL_PGDATA=<자료 폴더>` 를 붙였으면 여기에도 똑같이 붙인다 — 안 붙이면 기본 폴더(16)를 치운다.

```bash
bash scripts/sim-e2e-db-wall.sh undo --apply
```

### ④ 등록 토큰 받기 (1시간 유효)

토큰은 **Kyu 본 계정 터미널**에서 받는다(`simci` 에는 gh 로그인이 없다). 받은 토큰은 화면에만 잠깐 두고 어디에도 저장 · 붙여넣기 하지 않는다(⑤-3 의 입력 칸 하나만 예외).

```bash
gh api -X POST repos/CuriocityDevAi/curiocity-relay/actions/runners/registration-token --jq .token
```

### ⑤ 설치 스크립트 실행 (`simci` 로 로그인한 터미널)

1. 화면 오른쪽 위 사용자 전환으로 `simci` 에 로그인 → 터미널을 연다.
2. relay 를 받는다(공개 저장소라 토큰 없이 된다).

```bash
git clone https://github.com/CuriocityDevAi/curiocity-relay.git ~/curiocity-relay-src
cd ~/curiocity-relay-src
bash scripts/sim-e2e-runner-install.sh --dry-run
```

3. `dry-run 끝 · 막힘 없음` 이 나오면 진짜로 깐다. 토큰은 **명령줄에 쓰지 않는다** — macOS 기본 셸(zsh)은 명령을 `~/.zsh_history` 에 남기고, 그 파일은 러너 잡(`simci`)이 읽을 수 있다. 아래 첫 줄을 붙여넣고 Enter 를 누르면 커서가 기다린다. 그때 ④의 토큰을 붙여넣고 Enter(화면에 안 보인다 · 기록에 안 남는다). 끝나면 마지막 줄로 지운다.

```bash
read -rs RUNNER_TOKEN
export RUNNER_TOKEN
bash scripts/sim-e2e-runner-install.sh
unset RUNNER_TOKEN
```

   - 등록하는 몇 초 동안 토큰이 `ps`(프로세스 목록)에 보일 수 있다. GitHub 공식 방식이고 토큰은 1시간 뒤 쓸모없어진다.

4. **앱 사본 만들기** — 화면 시험은 비공개 앱(POS · 손님 화면 storeport)을 굽는다. `simci` 에는 GitHub 토큰이 없으므로, Kyu 본 계정의 로컬 사본에서 복사해 온다. 원본 폴더는 다른 창이 쓰는 작업 폴더라 그 순간 가지 상태가 바뀔 수 있다. 그래서 파일을 꺼내지 않고(`--no-checkout`) 받은 뒤, 원본의 `origin/master` · `origin/main` 커밋으로 옮겨 붙인다(가지에 매이지 않은 detach 상태 · 12-18 scratch 에서 이 순서와 워크플로의 당겨오기 두 번까지 돌려 봄).

```bash
mkdir -p ~/projects
git clone --no-checkout /Users/kyu.lee/projects/pos-m3 ~/projects/pos-m3
git clone --no-checkout /Users/kyu.lee/projects/storeport ~/projects/storeport
git -C ~/projects/pos-m3 fetch /Users/kyu.lee/projects/pos-m3 +refs/remotes/origin/master:refs/remotes/kyu/master
git -C ~/projects/storeport fetch /Users/kyu.lee/projects/storeport +refs/remotes/origin/main:refs/remotes/kyu/main
git -C ~/projects/pos-m3 switch --detach kyu/master
git -C ~/projects/storeport switch --detach kyu/main
git -C ~/projects/pos-m3 branch -f master kyu/master
git -C ~/projects/storeport branch -f main kyu/main
git -C ~/projects/pos-m3 remote set-url origin ~/projects/pos-m3
git -C ~/projects/storeport remote set-url origin ~/projects/storeport
```

   - `simci` 가 Kyu 소유 저장소를 읽을 때 git 이 `dubious ownership` 이라며 멈추면(미검증), 멈춤 글에 나온 경로마다 `simci` 터미널에서 `git config --global --add safe.directory <그 경로>` 를 한 번 돌린다.
   - 사본의 `origin` 을 자기 자신으로 두는 까닭: 시험은 `git fetch origin master` 로 최신을 고르는데, 토큰 없이 GitHub 에서 받을 수 없다. 대신 워크플로가 매번 Kyu 사본의 `origin/master` · `origin/main` 을 이 사본의 `master` · `main` 으로 당겨 온다(저장소 변수 `SIM_E2E_UPSTREAM_ROOT=/Users/kyu.lee/projects` · 아래 ⑦).
   - 패키지 설치: POS 는 `npm ci`, storeport 는 `pnpm install --frozen-lockfile` 를 각 사본 폴더에서 한 번 돌린다(공개 npm 이라 토큰 없음).
   - `~/.curiocity/*.env`(개발 DB · Xendit 시험 키)는 **복사하지 않는다**. 없으면 시험 상품 · QRIS 꺼짐으로 돈다.
   - 사본이 없거나 당겨오기가 안 되면 잡은 **빨강이 아니라** 요약에 "⏹ 러너 설정 필요"를 쓰고 끝난다.

5. **`simci` 전용 Postgres 만들기** — 본 계정의 5432 는 쓰지 않는다(③-나). 러너 폴더가 있어야 하므로 3번 뒤에 한다. 첫 줄은 미리 보기, 둘째 줄이 진짜다.

```bash
bash ~/curiocity-relay-src/scripts/sim-e2e-db-wall.sh own-pg
bash ~/curiocity-relay-src/scripts/sim-e2e-db-wall.sh own-pg --apply
```

   - `~/sim-e2e-pg` 에 새 DB 를 만들고(포트 5433 · 이 Mac 안에서만 · 무작위 암호), 러너 폴더의 `.env` 에 접속 값을 넣는다. 시험은 그 값으로 5433 에 붙는다. 암호는 화면에 찍지 않는다.
   - `psql` · `initdb` · `pnpm` · `node` 가 `simci` 에서도 보여야 한다. Homebrew 로 깐 것은 `/opt/homebrew/bin` 에 있다. 안 보이면 `eval "$(/opt/homebrew/bin/brew shellenv)"` 를 먼저 돌린다.

### ⑥ 러너 서비스 켜기 (`simci` 터미널)

허브는 `launchctl` 을 쓰지 못하게 되어 있어 이것은 Kyu 몫이다. 러너는 `simci` 의 로그인 항목(LaunchAgent)으로 돈다 — `simci` 가 로그인되어 있어야 돈다(화면 잠금 · 사용자 전환은 괜찮다). **Air 를 재부팅하면 먼저 본 계정에서 ③-나 의 `check` 를 보고, `simci` 로 한 번 다시 로그인해야 러너가 다시 켜진다**(그 뒤 Kyu 계정으로 전환해도 계속 돈다).

먼저 ⑤-5 의 Postgres 를 켠다. 둘째 줄이 `accepting connections` 를 내야 한다(몇 초 걸리면 한 번 더). 이것도 `simci` 로그인 때 같이 켜진다.

```bash
launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/com.curiocity.sim-e2e-pg.plist
pg_isready -h localhost -p 5433
```

그다음 러너를 켠다.

```bash
cd ~/actions-runner-relay-sim
./svc.sh install
./svc.sh start
./svc.sh status
```

### ⑦ 확인 · 켜기

1. https://github.com/CuriocityDevAi/curiocity-relay/settings/actions/runners 에 `AIR-M1-relay-sim` 이 **Idle(초록)** · 라벨 `sim-e2e` 로 보인다.
2. **켜기 직전 다시 확인** — Kyu 본 계정 터미널에서 ① 의 확인 명령이 여전히 `all_external_contributors` 를 내는지, ③-1 의 찾기 명령이 아무것도 안 내는지, ③-나 의 `check` 가 `모두 기대대로` 로 끝나는지 본다. 셋 중 하나라도 아니면 여기서 멈춘다.
3. 저장소 변수 두 개를 만든다: https://github.com/CuriocityDevAi/curiocity-relay/settings/variables/actions → **New repository variable**.
   - `SIM_E2E_UPSTREAM_ROOT` = `/Users/kyu.lee/projects`
   - `SIM_E2E_ENABLED` = `1` (이것을 넣는 순간부터 설계심 PR 마다 돈다)
4. Actions 탭 → **sim-e2e** → **Run workflow** 로 한 번 손으로 돌려 본다. 요약에 `103 passed` 가 보이면 끝.
5. 오케에게 "러너 등록 완" 한마디.

## 끄는 법

- 잠깐 끄기: 저장소 변수 `SIM_E2E_ENABLED` 를 `0` 으로 바꾼다(PR 잡은 건너뜀 · 손으로 돌리기만 남음).
- 러너 멈추기(`simci` 터미널):

```bash
cd ~/actions-runner-relay-sim
./svc.sh stop
```

## 되돌리는 법 (다 지우기)

1. Kyu 본 계정 터미널에서 지우기 토큰을 받는다(등록 토큰과 다르다 · 1시간 유효).

```bash
gh api -X POST repos/CuriocityDevAi/curiocity-relay/actions/runners/remove-token --jq .token
```

2. `simci` 터미널에서 먼저 미리 본다.

```bash
cd ~/curiocity-relay-src
bash scripts/sim-e2e-runner-uninstall.sh --dry-run
```

3. 그다음 지운다. 등록 때(⑤-3)와 같이 토큰은 명령줄에 쓰지 않는다. 첫 줄 뒤 1번의 지우기 토큰을 붙여넣고 Enter.

```bash
read -rs RUNNER_TOKEN
export RUNNER_TOKEN
bash scripts/sim-e2e-runner-uninstall.sh
unset RUNNER_TOKEN
```

4. 저장소 변수 `SIM_E2E_ENABLED` · `SIM_E2E_UPSTREAM_ROOT` 를 지운다.

5. `simci` 전용 Postgres 를 끄고 지운다(`simci` 터미널 · 시험 자료만 있다).

```bash
launchctl bootout gui/$(id -u)/com.curiocity.sim-e2e-pg
rm -rf ~/sim-e2e-pg ~/Library/LaunchAgents/com.curiocity.sim-e2e-pg.plist
```

6. 러너가 지워진 뒤에만 DB 벽을 치운다(Kyu 본 계정 · ③-나 의 되돌리기 한 줄). 필요하면 시스템 설정 → 사용자 및 그룹에서 `simci` 를 지운다.

## 아직 확인 못 한 것 (미검증)

- 실제 등록 · 서비스 · `simci` 에서의 103개 통과 — Kyu 단계 뒤 첫 손 돌리기에서 본다.
- 허브 창의 시험과 같은 시각에 돌 때 임시 포트 다툼 — own-stack 의 포트 잡기(짝 포트 +20000)가 사용자가 달라도 막는지.
- Xendit 시험 키 없이 103개가 다 도는지(QRIS 꺼짐).
- ③-나 의 방화벽 규칙이 이 Mac 에서 실제로 `simci` 를 막는지 · 재부팅 뒤에도 남는지 — 관리자 암호가 필요해 연습에서는 규칙 문법만 봤다. `wall --apply` 와 `check` 가 실제로 붙어 보고 판정한다.
- 터미널 창이 진짜로 닫혔을 때 관리자 암호 없이 방화벽 쪽까지 치워지는지 — 연습은 가짜 `sudo` 로 했다. 안 되면 되돌리기 한 줄로 치운다.
- 러너가 시작할 때 5432 에 닿으면 스스로 멈추는 점검은 아직 없다(다음 일).
- ⑤-5 의 `simci` 로그인 항목으로 Postgres 가 켜지는지(연습은 본 계정에서 손으로 켜서 했다).
- ③ 의 찾기 명령은 이름(`.env*` · `*.env` · `*.pem` · `*.key`)으로만 찾는다 — 다른 이름의 비밀 파일은 못 본다.
