# 설계심 상시 가동 계획 — Air 또는 iMac (M2-1211-E · 2026-12-11)

> 목적: Kyu 가 출국 중 밤마다 MBP·iPad 브라우저로 설계심에 접속해 테스트한다.
> 설계심 서버는 늘 켜져 있는 기계(Air 또는 iMac)에서 돌고, 낮에 머지된 코드가 자동으로 반영된다.
> 말풍선과 성공/실패 기준은 GitHub 에 남아 낮에 AI 가 읽는다.
> 이 문서는 **계획 문서일 뿐**이다. 코드·스크립트·launchd 설치는 별도 티켓에서 한다.

실측 기계 = **Air (AIR-M1 · Apple M1 · 16GB · 8코어 · macOS 27.2.1)** · 2026-12-11 17:10~17:25 WIB.
iMac 은 SSH 접속 금지라 실측하지 않았다. iMac 칸은 **"오케 제공 수치" 자리**로 비워 둔다.

---

## 0. 결론 한 줄

**권장 = Air** (조건부). 설계심 한 벌은 상주 약 **1.2GB**, 재배포 순간 최대 약 **+2.7GB** 를 쓴다.
말풍선과 성공/실패 기준은 **이미 GitHub 비공개 리포 `CuriocityDevAi/curiocity-sim-channel`** 에 커밋·push 되도록 짜여 있다.
그러나 **Air 에서는 지금 상태로 저장이 실패한다**. SSH clone 이 실패하고 git 사용자 정보가 없기 때문이다. 해결은 환경변수 2~3개로 가능하다(§3).

---

## 1. 설계심 구성 전수

| # | 프로세스 | 시작 명령 · 경로 | 포트 | 실측 메모리(RSS) |
|---|---|---|---|---|
| 1 | POS 웹 빌드(1회성) | `node scripts/sim-build-fork.mjs meros-pos-cd --port 8095` → fork `origin/master` 를 `~/.hub-runner/sim-build/fork` 에서 `npx expo export -p web` 실행. CD(손님 화면)는 storeport `origin/main` 으로 빌드. 결과는 sha 별 캐시 `~/.hub-runner/sim-build/{fork-dist,storeport-cd-dist}/…` | — | **최대 2.7GB · 41초**(캐시 미스 기준). sha 캐시가 맞으면 건너뛴다 |
| 2 | 조립 | `SIM_PORT=8095 node sim/core/build/assemble.mjs apps/meros-pos-cd` → `~/curiocity-live/sim-out/meros-pos-cd-p8095/` (zip 2.3MB) | — | 수 초 · 무시 가능 |
| 3 | storeport 어댑터 셸 | `scripts/sim-boot-storeport.sh --port 8094 --ref origin/main` 가 storeport worktree(`~/projects/storeport-sim-wts/p8094-<ts>`)를 만든다. node_modules 는 `~/projects/storeport` 를 심볼릭 링크로 쓴다. 시험 DB 를 만들고 migrate·seed·admin 생성·READY 출력까지 한다 | — | 2MB |
| 4 | medusa develop (npm exec + cli + 서버 자식) | 3 이 띄움 · `npx medusa develop -p 8094` | **8094** | 81 + 261 + **693** = **약 1,035MB** |
| 5 | 설계심 셸·프록시 서버 | `SIM_STOREPORT_PORT=8094 SIM_PORT=8095 node sim/core/build/serve.mjs` · `/` 셸, `/pos/`, `/cd/`, `/admin/__sim/*` 프록시 | **8095** (bind `127.0.0.1`, `SIM_HOST` 로 바꿀 수 있음) | 53 → 61MB |
| 6 | PostgreSQL 16 (공용) | brew `postgresql@16` · `localhost:5432` 는 이미 가동 중 · 시험 DB `storeport_sim_8094_<ts>` 를 매 기동 때 새로 만들고 종료 때 drop | 5432 | 시험 DB 백엔드 **55MB** (PG 전체 98MB) |
| 7 | 웹훅 터널(선택) | `scripts/sim-tunnel.sh --port 8094 --background` · cloudflared named tunnel `sim-hook.meros.id` → `/hooks/payment/xendit` 만 연결 | — | **미검증**. Air 에 cloudflared 가 없다 |

- **한 명령 진입점** = `bash scripts/sim-try.sh` (기본 포트 sp=8094 · sim=8095, Kyu 슬롯). 하는 일: `~/projects/sim-try` worktree 갱신 → 1 → 2 → 3 → 7 → 5 순서. Ctrl-C 한 번으로 전부 정리된다.
- **허브 포트와 겹치지 않음**: 허브는 sp 8089~8093 · sim 8193~8197 을 쓴다(`hub-runner.mjs` L62~68). 상시 설계심은 **8094/8095(Kyu 슬롯)** 을 그대로 쓴다.
- **필요한 환경·파일**

| 항목 | 용도 | Air 현황 |
|---|---|---|
| `~/projects/storeport` main 체크아웃 + node_modules(1.9GB) | storeport worktree 의 심볼릭 원본 | ✓ 있음 |
| `~/projects/curiocity-relay` | sim-try 가 worktree 를 따는 원본(러너 폴더) | ✓ (상시용은 **별도 clone** 권장 · §4) |
| fork(`agilo-medusa-pos-fork`) node_modules | expo export | ✓ (`~/projects/pos-m3/node_modules` 를 심볼릭으로 재사용 중) |
| `~/.curiocity/dev-db.env` (`DEV_DATABASE_URL`) | 있으면 개발 DB 복사 모드 | ✗ 없음 → **fallback_seed**(IDR 상품 4종 · region · register 1). 셸 머리에 "개발 DB 복사 아님" 배지가 뜬다 |
| `~/.curiocity/xendit-test.env` | QRIS 시험 결제 | ✗ 없음 → QRIS 경로 시험 불가 |
| cloudflared + `sim-hook` 터널 자격 | QRIS 완료 웹훅 | ✗ 없음 |
| Postgres 16 @5432 | 시험 DB | ✓ 가동 중 |
| git 사용자 정보 · GitHub 인증 | 말풍선 커밋·push | HTTPS(gh 토큰)는 ✓ · SSH ✗ · user.name ✗ (§3) |

- **실측 시간(Air)**: 빌드 41초(캐시 미스) → storeport READY 약 20초(fallback_seed) → serve 응답 1초 미만. `/`, `/pos/`, `/cd/` 와 medusa `/health` 모두 200 이었다.
- **합계**: 상주 **약 1.15GB** (medusa 1,035 + serve 61 + PG 백엔드 55). 재배포 빌드 순간에는 +2.7GB (수십 초).
- 측정이 끝난 뒤 내렸다. 포트 8094/8095 LISTEN 0 · 시험 DB 0 · sim worktree 0 을 확인했다.

## 2. Air 여유 실측

| 지표 | 값 (17:10 · 허브 1칸만 작업 중) | 값 (설계심 기동 중) |
|---|---|---|
| `memory_pressure` 여유 | **87%** | **85%** |
| 스왑 | 0.00M | 0.00M |
| Pageouts (부팅 후 37분) | 47 | — |
| 전체 RSS 합 | 약 9.1GB (mediaanalysisd 671MB · Chrome 482MB · Spotlight 460MB · claude 259MB …) | +1.15GB |
| load avg | 8.57 / 3.56 / 3.80 (재부팅 직후 색인) | — |
| 전원 | AC · `sleep 0 (caffeinate)` · `disksleep 0` · womp 1 | |
| 재부팅 | 12-10 21:40 · 12-11 16:33 (이틀에 2회) | |

- **허브 5칸이 동시에 일할 때의 최대치 = 미검증**. Air 에는 mem-log 가 없다(`~/.hub-runner/*mem*` 0건). 러너 로그에도 메모리 기록이 없다.
- 추정치: claude 0.3~0.5GB × 5칸, 칸마다 storeport `tsc`/vitest 가 1.5~2.5GB 순간, 칸마다 자기 설계심(sim-try 약 1.15GB)을 띄우면 +1.15GB × n. 최악은 약 12~14GB 다. **상시 설계심 1.15GB 를 더하면 16GB 경계에 닿을 수 있다**.
- 따라서 Air 를 쓰려면 **mem-log 를 먼저 1주 깔아서 실측**하는 것이 설치 1단계다(§7 S0).

## 3. 말풍선 · 성공/실패 기준 저장 위치

| 기록 | 저장 위치 (지금 코드) | 근거 |
|---|---|---|
| 말풍선 | **GitHub 비공개 리포 `CuriocityDevAi/curiocity-sim-channel`** · `bubbles/BB-YYYYMMDD-HHMM-xxxx.json` · 서버(serve.mjs)가 로컬 clone(`~/projects/curiocity-sim-channel`)에 커밋 → `git push origin HEAD` | `sim/core/store/channel.mjs` `saveBubble` (PR #116 R-α6 · 12-02 머지) |
| 승인 경로 | 같은 리포 `paths/<path_id>/` (path.json · trace · spec.mjs) | `savePath` |
| **성공/실패 기준(기대값)** | 같은 리포 `paths/<path_id>/expected.json` (버전 bump 포함) | `saveExpected` / `bumpExpected` |
| 시나리오 기준 지문 | **브라우저 localStorage** `__sim_scenario_ref__<pathId>` (승인 파일이 우선 · 없을 때만) | `shell/app.js` L1450~1510 |
| 맵 높이·보기 모드 등 UI 취향 | 브라우저 localStorage | `shell/state.js` |
| 관찰 로그 | 서버 로컬 `~/curiocity-live/sim-inbox/observer/http-proxy.jsonl` | serve.mjs |

- 실측: 채널 리포는 PRIVATE 다. 마지막 push 는 12-07 13:26Z (`bubble: BB-20261207-2026-a281` · 작성자 KyuuuLee = MBP)이고, `bubbles/` 에 103건이 있다. **지금까지는 MBP 에서만 쓰였다**.
- 따라서 "GitHub 에 남기기"는 **새로 만들 필요가 없다**. relay 로 옮길 필요도 없다. 비공개 리포가 이미 정본이고, relay 는 공개 범위 때문에 오히려 부적합하다.
- **Air(또는 iMac)에서 바꿔야 할 것** (코드 수정 없이 환경만):
  1. `SIM_CHANNEL_REPO=https://github.com/CuriocityDevAi/curiocity-sim-channel.git`. 기본값이 `git@github.com:` SSH 인데 Air 는 `Host key verification failed` 가 난다(실측). HTTPS 는 gh credential helper 로 `ls-remote` 가 성공했다(실측).
  2. 커밋 주체 = `GIT_AUTHOR_NAME/EMAIL`·`GIT_COMMITTER_NAME/EMAIL` 을 launchd 환경에 넣거나, 채널 clone 에 repo-local `user.name` 을 설정한다. Air 는 global·relay 모두 `user.name` 이 비어 있다(실측). 권장 이름은 `sim-air-bot` 이다. 말풍선 본문에는 작성자 정보가 없으므로 "Kyu 가 남긴 것"은 리포 자체로 구분된다.
  3. 비공개 유지: 리포가 PRIVATE 이고 토큰은 `CuriocityDevAi` 계정 것이다. 추가 처리는 필요 없다. 시험 데이터는 `SIM_CHANNEL_TEST` 를 끈 상태로 둔다.
- **주의(후속 코드 티켓 후보)**: `tryPush` 는 push 전에 pull 하지 않는다(pull 은 기동 때 `loadApprovedSpecs` 에서 1회만). 상시 서버와 MBP 로컬 설계심이 **동시에** 채널에 쓰면 non-fast-forward 가 나서 "대기(pending)"로 남는다. 상시 운영 중에는 **쓰는 쪽을 상시 서버 하나로** 정하고, 필요하면 `pull --rebase` 후 push 하는 수정 티켓을 따로 낸다.
- **주의**: 시나리오 기준 지문은 localStorage 라서 **MBP 와 iPad 가 서로 다르게 보인다**. 승인 파일(채널)이 있으면 그쪽이 우선하므로, "승인"까지 눌러 채널에 남기는 습관이 필요하다.

## 4. 자동 재배포 설계

**방식 = launchd 주기 확인 (권장)**. CI 후처리는 쓰지 않는다. 근거: CI 는 iMac 러너에서 돌고, Air 서버에 들어오는 길(inbound)이 없다. 설계심 관련 리포가 3개(relay·storeport·fork)라서 리포마다 CI 훅을 거는 것보다 한 곳에서 sha 를 보는 쪽이 단순하다.

```
launchd com.curiocity.sim-always-on   (KeepAlive · RunAtLoad)  → scripts/sim-always-on.sh (신규 · 후속 티켓)
  매 10분:
   1. git ls-remote 로 relay main · storeport main · fork master sha 조회
   2. state 파일 ~/.hub-runner/sim-always-on/state.json 의 live sha 와 같으면 끝
   3. 다르면 "Kyu 사용 중" 검사: observer 로그 마지막 요청이 10분 안이면 이번 회차 보류
   4. 상시 전용 relay clone ~/curiocity-live/sim-always-on/relay 를 새 sha 로 checkout
      (러너 폴더 ~/projects/curiocity-relay 는 쓰지 않는다 — 다음 tick 강제 리셋 대상)
   5. 대기 슬롯(B)에 빌드·조립·storeport 기동·serve 기동 → 헬스 확인(/ · /pos/ · /cd/ · :sp/health 모두 200, 최대 300초)
   6. 성공 → tailscale serve 대상 포트를 B 로 전환 → 옛 슬롯(A) 종료 → state 갱신(live=B)
      실패 → B 정리 · A 그대로 유지 · state.failed 에 sha·로그 경로 기록 · 다음 sha 가 올 때까지 같은 sha 재시도 안 함
```

- **슬롯 2개 (blue/green)**: A = sp **8094** / sim **8095**. B = sp **8096** / sim **8098**. 8096 은 어댑터 허용 목록에 있다. 8098 은 relay `port-map.txt` 의 설계심 범위(8093~8099) 안이지만 **미등록이라 등재가 필요**하다. 허브 포트(8089~8093 · 8193~8197)와는 겹치지 않는다.
- **실패 시 이전 버전 유지**: 위 6의 실패 분기를 따른다. 빌드 캐시가 sha 별이므로 롤백할 때 재빌드할 필요가 없다.
- **재시작 중 Kyu 가 접속하면 보이는 것**:
  - blue/green 이면 전환 전까지 옛 버전이 그대로 보인다. 전환 뒤에 이미 열려 있던 탭은 세션 토큰(serve 기동마다 새로 생성)이 바뀐다. 그래서 승인·bump POST 가 **403 `session_token_required`** 로 거절된다. **새로고침 1회**가 필요하다. 셸 머리 sha 칩으로 바뀐 걸 알 수 있다.
  - 단일 슬롯으로 단순화하면 30~60초 동안 tailscale serve 가 502 를 보여 준다. 그래서 단일 슬롯은 권장하지 않는다.
  - **storeport 시험 DB 는 기동마다 새로 만들어진다**(fallback_seed). 재배포 뒤에는 이전 주문 같은 시험 데이터가 사라진다. 말풍선·기준은 채널 리포에 있으므로 남는다.
- **반영 시각**: Kyu 의 "낮에 구현 → 저녁 테스트" 흐름이면 10분 주기로 충분하다. 사용 중 보류 규칙이 있어 테스트 도중에 바뀌지 않는다.
- **알림**: 실패 시 `~/.hub-runner/sim-always-on/last-fail.txt` 를 남긴다. 셸 머리 배지와 airstat(`scripts/air-status.sh`)에 한 줄을 추가하는 안이 있다(후속).

## 5. 접속

- 권장 = **`tailscale serve`** (Funnel 아님). serve.mjs 는 `127.0.0.1` bind 를 그대로 두고, Tailscale 이 HTTPS 로 중계한다.
  - 주소: **`https://air-m1.taild09147.ts.net/`** (MagicDNS 활성 실측 · Tailscale 1.106.4 · 현재 serve 설정 없음). iMac 이면 `https://imac-m1.taild09147.ts.net/`.
  - `SIM_HOST=0.0.0.0` 으로 8095 를 직접 여는 안은 LAN 에도 노출되므로 기각한다.
  - 경로: `/` 셸 · `/pos/` 판매 화면 · `/cd/` 손님 화면.
- **로그인 벽 = 지금은 생략 가능**. 근거:
  - tailnet 기기는 모두 Kyu 계정(`curiocity.dev.ai@`)이다: air-m1 · imac-m1 · mbp-m1 · iphone · ipad163.
  - serve 는 tailnet 밖으로 나가지 않는다.
  - 외부 공개 면은 기존 `sim-hook.meros.id` 웹훅 경로(`/hooks/payment/xendit`)뿐이고 셸은 노출되지 않는다.
  - 단, **누군가를 tailnet 에 초대하거나 `sim.curiocity.dev` 공개 도메인(12-01 결정 대기)으로 가면 로그인 벽이 필수**다. 그 결정은 이 계획 범위 밖이다.
- **iPad 주의**: `ipad163` 은 **offline · 마지막 접속 143일 전**(실측)이다. 출국 전에 iPad 에서 Tailscale 앱을 열고 로그인해야 한다.
- HTTPS 인증서: tailnet 에서 "HTTPS Certificates" 가 켜져 있는지는 **미검증**이다. 꺼져 있으면 `tailscale serve` 첫 실행 때 안내가 나온다. 그때는 관리 콘솔에서 켜거나 `http://air-m1:8095`(+`SIM_HOST`=tailscale IP 바인드)로 대체한다.

## 6. 판정 — Air vs iMac

| 항목 | Air (실측) | iMac (오케 제공 수치) |
|---|---|---|
| CPU · 메모리 | M1 8코어 · 16GB | M1 · 16GB (ci-box README) · **실측 자리: ____** |
| 지금 여유 | memory_pressure 87% · 스왑 0 | **____** |
| 바쁠 때 최대 | 미검증 (mem-log 없음 · 추정 12~14GB) | **____** (CI 4러너 동시 · playwright · docker 빌드) |
| 상시 설계심 1.15GB + 빌드 2.7GB 순간 | 들어감. 허브 5칸이 동시에 무거우면 경계 | **____** |
| 겹치는 일 | 허브 5칸(claude · tsc · vitest · 칸별 sim-try). 상시 sim 과 **같은 Postgres·같은 storeport node_modules** 를 쓰므로 공유 이득이 크다 | CI 러너 4종 = heavy 잡 · zero-cloud 라 CI 가 밀리면 모든 PR 이 밀림 (`ledger/decision-ci-zero-cloud-20261126.md`) |
| 코드 위치 | storeport · fork(node_modules) · relay 가 이미 있다. 이번에 빌드·기동 성공을 실측했다 | storeport/fork 체크아웃·node_modules 유무 **____** |
| 전원 · 수면 | AC · `sleep 0`(caffeinate) · 재부팅 2회/2일 → launchd RunAtLoad 필수 | **____** |
| 네트워크 | Tailscale 활성 · MagicDNS | Tailscale 설치됨 (ci-box) · 상태 **____** |
| 장애 영향 | 설계심이 허브를 압박하면 AI 작업이 느려진다. 반대로 허브가 설계심을 죽여도 Kyu 밤 테스트만 영향을 받는다 | 설계심이 CI 를 압박하면 **전 PR 머지 지연** |

**권장 = Air**. 근거:
1. 설계심 의존(storeport·fork node_modules·Postgres)이 이미 Air 에 있다. 오늘 Air 에서 실제로 기동했다.
2. iMac 은 zero-cloud CI 의 유일한 경로라서 장애가 번지는 범위가 더 크다.
3. Kyu 의 테스트 시간(밤)에는 허브 부하가 낮을 가능성이 크다. 주간 오케 1시간 주기는 토요일 저녁부터라 이번 범위 밖이다.

**조건**: §7 S0 mem-log 1주 실측에서 허브 최대치가 13GB 를 넘으면 iMac(오케 수치 확인 후)으로 바꾼다. 또는 상시 슬롯을 단일 슬롯 + 사용 중 보류로 낮춰 빌드 순간 2.7GB 와 B 슬롯 1.15GB 의 동시 점유를 없앤다.

## 7. 설치 단계 초안 (후속 티켓 · 이번엔 실행 안 함)

| 단계 | 내용 | 누가 |
|---|---|---|
| S0 | Air mem-log 설치: launchd 5분 주기로 `memory_pressure` · `vm.swapusage` · 상위 RSS 를 `~/.hub-runner/mem-log/YYYYMMDD.ndjson` 에 기록. 1주 수집 | 트랙(relay scripts PR) |
| S1 | 상시 전용 relay clone `~/curiocity-live/sim-always-on/relay` + state 디렉토리 | 트랙 |
| S2 | `scripts/sim-always-on.sh` (§4 루프 · 슬롯 A/B · 헬스 · 롤백 · 사용 중 보류) + `scripts/launchd/com.curiocity.sim-always-on.plist` 템플릿 (env: `SIM_CHANNEL_REPO`=https · `GIT_AUTHOR_*`/`GIT_COMMITTER_*`=sim-air-bot · `SIM_CHANNEL_DIR`) | 트랙 |
| S3 | port-map.txt 에 8098(sim-always-on 슬롯 B 셸) 등재 · 8094/8095 를 "상시 슬롯 A" 로 표기 변경. Kyu 가 MBP 에서 sim-try 를 기본 포트로 돌려도 MBP 쪽이라 충돌하지 않는다 | 트랙 |
| S4 | channel `tryPush` 전 `pull --rebase` (다중 작성자 대비) | 트랙(코드 티켓) |
| S5 | `tailscale serve --bg --https=443 http://127.0.0.1:8095` 와 전환 명령을 스크립트에 넣는다 | 트랙 |
| S6 | airstat 에 상시 설계심 한 줄 (live sha · 마지막 실패) | 트랙 |
| S7 | (선택) Air 에 cloudflared + `sim-hook` 자격 · `xendit-test.env` → QRIS 경로 시험 가능 | Kyu 손 + 트랙 |
| S8 | (선택) `~/.curiocity/dev-db.env` → 개발 DB 복사 모드 | Kyu 손 |

### Kyu 손 단계 (MBP 에서 한 줄씩)

```bash
# 1) iPad: 앱스토어 Tailscale 열고 로그인 (명령 없음 · ipad163 offline 143일)
# 2) 설치 PR 머지 후 Air 에 상시 서버 설치
ssh air 'bash ~/curiocity-live/sim-always-on/relay/scripts/sim-always-on.sh --install'
# 3) Tailscale HTTPS 중계 켜기 (첫 실행 때 인증서 안내가 나오면 콘솔에서 허용)
ssh air '/opt/homebrew/bin/tailscale serve --bg --https=443 http://127.0.0.1:8095'
# 4) 살아 있는지 확인
curl -sI https://air-m1.taild09147.ts.net/ | head -1
# 5) 브라우저 접속 (MBP·iPad)
open https://air-m1.taild09147.ts.net/
# 6) 말풍선이 GitHub 에 남는지 확인 (말풍선 1개 남긴 뒤)
gh api 'repos/CuriocityDevAi/curiocity-sim-channel/commits?per_page=1' -q '.[0].commit.message'
```

## 8. 실측 명령 요약

- `sysctl hw.memsize hw.ncpu` → 17179869184 · 8 · Apple M1
- `memory_pressure` → 여유 87% (기동 중 85%) · `sysctl vm.swapusage` → 0.00M
- `/usr/bin/time -l node scripts/sim-build-fork.mjs meros-pos-cd --port 8095` → 41.11 real · max RSS 2,700,673,024 · rc=0 (fork 84e3a7e · storeport CD 062e467)
- `sim-boot-storeport.sh --port 8094 --ref origin/main` → `READY 8094 062e467` · fallback_seed
- serve 8095 → `/`·`/pos/`·`/cd/` 200 · medusa `/health` 200
- `ps -o rss` → medusa 81+261+693MB · serve 61MB · PG sim 백엔드 55MB
- 종료 후 → LISTEN 0 · 시험 DB 0 · sim worktree 0
- `ssh -T git@github.com` → Host key verification failed · `git ls-remote https://…/curiocity-sim-channel.git` → 성공
- `tailscale status --json` → `air-m1.taild09147.ts.net` · MagicDNS true · `tailscale serve status` → No serve config
- 미검증: 허브 5칸 최대 메모리 · Tailscale HTTPS 인증서 · 브라우저(MBP/iPad)를 통한 실제 Tailscale 접속 · cloudflared/QRIS 경로 · iMac 전부
