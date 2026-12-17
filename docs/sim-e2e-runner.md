# 설계심 화면 시험 자동 러너 (sim-e2e) · Kyu 단계 안내

> M3-1217-X · K-1217-23 (B) · K-1218-01. 설계심을 고치는 PR 마다 화면 시험 103개(`scripts/__tests__/sim-flow`)를 Air 에서 자동으로 돌린다.
> 워크플로 `.github/workflows/sim-e2e.yml` · 설치 `scripts/sim-e2e-runner-install.sh` · 지우기 `scripts/sim-e2e-runner-uninstall.sh` · 막는 설정 점검 `scripts/sim-e2e-guard-check.mjs`.

## 왜 막는 설정이 필요한가

relay 는 **공개 저장소**다. 아무나 포크해서 PR 을 열 수 있다. Mac 에 붙인 러너가 그런 PR 을 그대로 돌리면, 모르는 사람이 쓴 코드가 Air 에서 실행된다. 그래서 다섯 겹으로 막는다.

| 막는 설정 | 어디서 지키나 |
| --- | --- |
| ① 같은 저장소 가지에서 연 PR 만 돈다 | 워크플로 잡 `if:` 의 `head.repo.full_name == github.repository` · 가드 점검 ① |
| ② 외부 기여자 PR 은 승인해야 돈다 · `pull_request_target` 금지 | 저장소 설정(아래 ②) · 워크플로에 `pull_request_target` 없음(가드 점검 ②) |
| ③ 권한은 읽기만 · 비밀 없음 | 워크플로 `permissions: contents: read` 만 · `secrets.` 참조 0(가드 점검 ③) · 체크아웃 `persist-credentials: false` |
| ④ 비밀 없는 전용 사용자로만 러너 | `runs-on: [self-hosted, sim-e2e]`(가드 점검 ④) · 설치 스크립트가 본 계정 · 관리자 · 비밀 파일 있는 계정이면 멈춤 |
| ⑤ 상시 설계심 8094/8095 와 안 겹침 | 포트 가드 단계 · 시험은 own-stack 이 새 DB · 임시 포트(백엔드 8089~8092 · 설계심 8392~8397)로 한 벌 띄움(가드 점검 ⑤) |

가드 점검은 이렇게 돌린다. 다섯 줄 모두 ✓ 이고 `가드 점검 5/5` 이 나와야 한다.

```bash
node scripts/sim-e2e-guard-check.mjs
```

## 지금 저장소 설정 (12-18 읽기만 · 오케가 바꾸지 않음)

- Actions 켜짐 · 기본 토큰 권한 `read` · PR 승인 권한 없음 — 그대로 좋다.
- **외부 기여자 승인: `first_time_contributors`(처음 오는 사람만 승인)** — 이것을 **모든 외부 기여자 승인**으로 바꿔야 한다(아래 ②).

## Kyu 단계 (처음 하는 사람 기준)

명령 블록은 그대로 복사해 붙인다. 설명은 블록 밖에 있다.

### ① Air 에 전용 macOS 사용자 만들기 (관리자 암호 필요)

1. Air → 시스템 설정 → **사용자 및 그룹** → **사용자 추가…** (관리자 암호 입력).
2. 새 계정: **일반 사용자**(관리자 아님) · 이름 `simci` · 암호는 아무 데도 적지 않는다.
3. 이 계정에는 ssh 키 · gh 로그인 · 결제 · 메일을 넣지 않는다. 설치 스크립트가 `~/.ssh/id_*` · `~/.config/gh/hosts.yml` · `~/.git-credentials` · `~/.netrc` 를 보면 멈춘다.

참고: Kyu 본 계정 홈(`/Users/kyu.lee`)은 다른 사용자도 읽을 수 있는 권한(755)이다. `~/.ssh` · gh 토큰 파일은 본인만 읽을 수 있어 안전하지만, 그 밖의 파일은 `simci` 에서 읽힌다. ①의 "같은 저장소 PR 만" 덕분에 남이 쓴 코드는 돌지 않으므로 지금은 그대로 둔다.

### ② GitHub 저장소 설정 확인 · 바꾸기 (웹)

1. https://github.com/CuriocityDevAi/curiocity-relay/settings/actions 를 연다.
2. **Fork pull request workflows from outside collaborators** 에서 **Require approval for all outside collaborators** 를 고르고 **Save**.
3. 같은 화면 **Workflow permissions** 가 **Read repository contents and packages permissions** 인지 본다(지금 그렇다).

바꾼 뒤 확인은 Kyu 본 계정 터미널에서 한다. `all_external_contributors` 가 나오면 된다.

```bash
gh api repos/CuriocityDevAi/curiocity-relay/actions/permissions/fork-pr-contributor-approval --jq .approval_policy
```

### ③ 등록 토큰 받기 (1시간 유효)

토큰은 **Kyu 본 계정 터미널**에서 받는다(`simci` 에는 gh 로그인이 없다). 받은 토큰은 화면에만 잠깐 두고 어디에도 저장 · 붙여넣기 하지 않는다.

```bash
gh api -X POST repos/CuriocityDevAi/curiocity-relay/actions/runners/registration-token --jq .token
```

### ④ 설치 스크립트 실행 (`simci` 로 로그인한 터미널)

1. 화면 오른쪽 위 사용자 전환으로 `simci` 에 로그인 → 터미널을 연다.
2. relay 를 받는다(공개 저장소라 토큰 없이 된다).

```bash
git clone https://github.com/CuriocityDevAi/curiocity-relay.git ~/curiocity-relay-src
cd ~/curiocity-relay-src
bash scripts/sim-e2e-runner-install.sh --dry-run
```

3. `dry-run 끝 · 막힘 없음` 이 나오면 진짜로 깐다. `RUNNER_TOKEN=` 뒤에 ③의 토큰을 붙인다. 명령 앞에 빈칸 하나를 두면 셸 기록에 남지 않는다.

```bash
 RUNNER_TOKEN=여기에토큰 bash scripts/sim-e2e-runner-install.sh
```

4. **앱 사본 만들기** — 화면 시험은 비공개 앱(POS · 손님 화면 storeport)을 굽는다. `simci` 에는 GitHub 토큰이 없으므로, Kyu 본 계정의 로컬 사본에서 복사해 온다.

```bash
mkdir -p ~/projects
git clone /Users/kyu.lee/projects/pos-m3 ~/projects/pos-m3
git clone /Users/kyu.lee/projects/storeport ~/projects/storeport
git -C ~/projects/pos-m3 switch --detach
git -C ~/projects/storeport switch --detach
git -C ~/projects/pos-m3 remote set-url origin ~/projects/pos-m3
git -C ~/projects/storeport remote set-url origin ~/projects/storeport
```

   - 사본의 `origin` 을 자기 자신으로 두는 까닭: 시험은 `git fetch origin master` 로 최신을 고르는데, 토큰 없이 GitHub 에서 받을 수 없다. 대신 워크플로가 매번 Kyu 사본의 `origin/master` · `origin/main` 을 이 사본의 `master` · `main` 으로 당겨 온다(저장소 변수 `SIM_E2E_UPSTREAM_ROOT=/Users/kyu.lee/projects` · 아래 ⑥).
   - 패키지 설치: POS 는 `npm ci`, storeport 는 `pnpm install --frozen-lockfile` 를 각 사본 폴더에서 한 번 돌린다(공개 npm 이라 토큰 없음).
   - `~/.curiocity/*.env`(개발 DB · Xendit 시험 키)는 **복사하지 않는다**. 없으면 시험 상품 · QRIS 꺼짐으로 돈다.
   - 사본이 없거나 당겨오기가 안 되면 잡은 **빨강이 아니라** 요약에 "⏹ 러너 설정 필요"를 쓰고 끝난다.

5. Postgres(5432) · `psql` · `pnpm` · `node` 가 `simci` 에서도 보여야 한다. Homebrew 로 깐 것은 `/opt/homebrew/bin` 에 있어 보통 그대로 보인다.

### ⑤ 러너 서비스 켜기 (`simci` 터미널)

허브는 `launchctl` 을 쓰지 못하게 되어 있어 이것은 Kyu 몫이다. 러너는 `simci` 의 로그인 항목(LaunchAgent)으로 돈다 — `simci` 가 로그인되어 있어야 돈다(화면 잠금 · 사용자 전환은 괜찮다).

```bash
cd ~/actions-runner-relay-sim
./svc.sh install
./svc.sh start
./svc.sh status
```

### ⑥ 확인 · 켜기

1. https://github.com/CuriocityDevAi/curiocity-relay/settings/actions/runners 에 `AIR-M1-relay-sim` 이 **Idle(초록)** · 라벨 `sim-e2e` 로 보인다.
2. 저장소 변수 두 개를 만든다: https://github.com/CuriocityDevAi/curiocity-relay/settings/variables/actions → **New repository variable**.
   - `SIM_E2E_UPSTREAM_ROOT` = `/Users/kyu.lee/projects`
   - `SIM_E2E_ENABLED` = `1` (이것을 넣는 순간부터 설계심 PR 마다 돈다)
3. Actions 탭 → **sim-e2e** → **Run workflow** 로 한 번 손으로 돌려 본다. 요약에 `103 passed` 가 보이면 끝.
4. 오케에게 "러너 등록 완" 한마디.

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

2. `simci` 터미널에서 먼저 미리 보고, 그다음 지운다.

```bash
cd ~/curiocity-relay-src
bash scripts/sim-e2e-runner-uninstall.sh --dry-run
 RUNNER_TOKEN=여기에토큰 bash scripts/sim-e2e-runner-uninstall.sh
```

3. 저장소 변수 `SIM_E2E_ENABLED` · `SIM_E2E_UPSTREAM_ROOT` 를 지운다. 필요하면 시스템 설정 → 사용자 및 그룹에서 `simci` 를 지운다.

## 아직 확인 못 한 것 (미검증)

- 실제 등록 · 서비스 · `simci` 에서의 103개 통과 — Kyu 단계 뒤 첫 손 돌리기에서 본다.
- 허브 창의 시험과 같은 시각에 돌 때 임시 포트 다툼 — own-stack 의 포트 잡기(짝 포트 +20000)가 사용자가 달라도 막는지.
- Xendit 시험 키 없이 103개가 다 도는지(QRIS 꺼짐).
