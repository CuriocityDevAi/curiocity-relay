R0-1219-IU · relay 비공개로 바꾸기 전 조사

**쉬운 말 결론**
1. 지금 그대로 비공개로 바꾸면 **안 됩니다.** GitHub 자동 검사 값이 한 달 약 **$220**(Pro 요금제로 볼 때 · 무료 몫을 뺀 돈) 새로 나옵니다. 결제 수단이 없으면 돈 대신 자동 검사가 멈춥니다.
2. 확실히 끊기는 것은 셋입니다: **포털의 relay 화면**, **명세 대조 검사**(relay 폴더가 없는 기계에서 돌 때), **새 기기에 명령을 까는 한 줄 설치**. 이 맥의 러너와 감시 장치, 상태판은 로그인해서 읽으므로 계속 돕니다.
3. 순서는 ① 자동 검사 횟수 줄이기 ② 끊기는 셋 고치기 ③ Kyu 에게 한 번 더 묻고 바꾸기입니다. 되돌리기는 쉽지만, 이미 남이 받아 간 것은 못 거둡니다.

조사만 했습니다. 공개 설정 · 열쇠 · 워크플로 · launchd 를 바꾸지 않았고, 고친 파일이 없어 가지 · 커밋 · PR 도 없습니다.

**확인 못 한 것(미검증)**
- 요금제 이름과 이번 달에 이미 쓴 몫: 지금 로그인에 청구 조회 권한이 없음. 비공개 저장소 두 곳에서 규칙이 켜져 있어 Pro 로 **추정**.
- 결제 수단 · 지출 상한 설정.
- Air, 노트북, CI 러너 기계의 GitHub 로그인 상태(이 맥만 확인).
- 상태판의 GitHub 연결이 "모든 저장소"인지 "고른 저장소만"인지.

## 1. relay 를 읽는 곳

| 곳 | 읽는 법 | 지금 로그인? | 비공개가 되면 |
|---|---|---|---|
| 포털 서버 `api/relay/index` · `hubs-status` · `prompts`, 지표(`metrics/sources.ts`) | raw 주소 | **아니오** | **끊김** |
| 포털 화면의 예비 읽기(`+page.svelte` · `FlowBoard` · `flow-data` · `feature-map-data`) | 브라우저가 raw 주소를 직접 | **아니오** | **끊김** · 브라우저에 열쇠를 둘 수 없으니 없애야 함 |
| 포털 `api/relay/raw` · `dispatch` · `ledger/patch` | 서버 열쇠 | 예 | 됨(열쇠가 relay 를 읽을 수 있어야 함 · 미검증) |
| POS `scripts/spec-guard-audit.mjs` (CI) | 기계 안 relay 폴더 → 없으면 raw | 폴더가 없으면 **아니오** | 폴더 없는 기계에서 **빨강** |
| storeport `scripts/spec-guard-cd-audit.mjs` (CI heavy) | 위와 같음 | 폴더가 없으면 **아니오** | 클라우드로 넘어간 실행에서 **빨강** |
| storeport `route-heavy.sh` 의 하루 추가 할당 | raw 주소 | **아니오** | 오류 없이 조용히 추가 할당 0 |
| POS `sim-replay.yml` 의 relay 받기 | `git clone` · 열쇠를 안 넘김 | 러너 기계의 로그인에 달림 | 로그인이 없으면 빨강(미검증) |
| 명령 설치 `scripts/cmds/install.sh` · `imac-hub-install.sh` | `curl` raw | **아니오** | 새 설치 · 다시 설치가 **끊김** · 이미 깐 명령은 그대로 |
| storeport `runner-watch.yml` 의 relay 기록 | 열쇠로 clone | 예 | 그 열쇠가 등록돼 있지 않아 **지금도** 기록 안 함 · 변화 없음 |
| relay 자기 워크플로 | GitHub 기본 토큰 | 예 | 됨(돈은 2절) |
| relay `sim-replay-reusable.yml` 을 다른 저장소가 부를 때 | `uses:` | – | 지금 부르는 곳 0 · 쓰려면 접근 허용 설정이 필요하고, relay 를 받는 단계도 고쳐야 함 |
| 이 맥 launchd: hub-runner · peer-watch · ledger-sync · sim-channel-watch · sim-always-on | git + gh 로그인 | 예 | 됨 |
| 이 맥 launchd: disk-watch · worktree-sweep · mem-log · token-meter · hubs-tmux · tg-session | 이미 받은 폴더의 스크립트 실행 | 해당 없음 | 시작은 됨 · 스크립트 안의 git 도 같은 로그인을 씀 |
| 이 맥 단축 명령(`ds` · `tower` · `hub` · `air` · `cmds`) | 기계 안 파일 | 해당 없음 | 됨 |
| 다른 기기의 설치본(상태 신호 `ci-box/health.sh` · `ci-watch-web` · peer-watch) | `git clone` / `fetch` | 미검증 | 로그인이 없으면 끊김 |

- 찾은 범위: 계정의 저장소 12개 기본 가지(relay 는 이 맥의 사본, 나머지 11개는 새로 받아 검색 · 1개는 빈 저장소), 이 맥의 LaunchAgents · 러너 폴더 · 셸 설정 · 단축 명령. 병합 안 된 가지는 안 봤습니다.
- 로그인 확인: launchd 와 비슷한 빈 환경에서 **비공개** 저장소를 `git ls-remote` → 성공. 로그인을 끄고 같은 명령 → 실패.
- 명세 대조 확인: relay 폴더가 없는 상태로 두 스크립트를 실행 → 지금은 둘 다 종료 코드 0. 주소만 비공개 저장소로 바꿔 실행 → 둘 다 `HTTP 404` · 종료 코드 1.

## 2. GitHub Actions 돈

**최근 30일**(12-28 00:16 KST 까지 · UTC 11-28부터): 실행 **29,258건**, 모두 GitHub 기계(`ubuntu-latest`). 자체 러너용 `sim-e2e` 155건은 모두 건너뛴 실행이라 뺐습니다.

| 워크플로 | 실행 | 청구될 분(추정) |
|---|---:|---:|
| sim-charter-check | 16,564 | 27,197 |
| sim-unit | 9,693 | 9,362 |
| build-index | 2,284 | 2,261 |
| ledger-check | 461 | 461 |
| zz-fx-repeat(시험용) | 10 | 213 |
| sim-replay-toy | 91 | 202 |
| **합계** | **29,103** | **39,696 (±1,896)** |

- **잰 법**: 실행 수는 전수. 시간은 종류 × 결과별로 무작위 537건을 뽑아 잡마다 재고 1분 단위로 올림. ± 는 95% 범위. 실제로 돈 시간은 약 13,100분이지만, 짧은 잡도 1분으로 올려 세서 약 3배가 됩니다.
- **요금**: Linux 2코어 1분 $0.006, 잡마다 1분 올림. 한 달 무료 몫은 Free $12, Pro $18.
- **계산**: 39,696 × $0.006 = **$238.18**. Pro 면 넘는 돈 **약 $220**($209~$232), Free 면 **약 $226**.
- **더 나올 수 있음**: 최근 7일(12-20~26)은 13,334건으로 더 바빴습니다. 이 속도면 한 달 약 7만 분, **약 $418**(무료 몫 빼기 전).
- 무료 몫은 계정 전체가 나눠 씁니다. storeport 의 클라우드 실행이 이미 쓰는 만큼 넘는 돈이 늘어납니다(미검증).
- **결제 수단이 없으면** 무료 몫을 다 쓴 뒤 막힙니다. 지금 속도로는 Pro 몫이 이틀 남짓이면 끝나고, storeport 의 클라우드 넘김과 감시도 같이 멈춥니다.

**줄이는 법**: main 커밋 12,189개 중 검사할 코드(`sim` · `scripts` · `examples` · `.github` · `package.json`)를 건드린 것은 **289개**뿐입니다. 나머지는 대부분 일감 · 상태 기록인데도 매번 검사가 돕니다.

| 방법 | 한 달 분(계산) | 무료 몫 빼기 전 | Pro 로 낼 돈 |
|---|---:|---:|---:|
| 그대로 | 39,696 | $238 | $220 |
| A. charter · unit 의 main push 를 코드가 바뀔 때만 | 약 5,800 | 약 $35 | 약 $17 |
| B. A + build-index 를 한 시간에 한 번 | 약 4,300 | 약 $26 | 약 $8 |
| C. 자체 러너로 옮김 | 0 | $0 | $0 |

- **권장: B.** C 는 0원이지만 맥이 꺼지면 검사도 멈추고 맥의 일이 늘어납니다. A · B 는 커밋 수로 계산한 값이라, 고친 뒤 하루 실측이 필요합니다.

공식 문서(12-27 확인):
- 무료 몫 · 막히는 조건: https://docs.github.com/en/billing/concepts/product-billing/github-actions
- 분당 요금 · 올림: https://docs.github.com/en/billing/reference/actions-runner-pricing

## 3. 공개라서 되던 것

| 기능 | 지금 | 비공개가 되면 |
|---|---|---|
| Actions 무료 | **씀** | 유료(2절) |
| 비밀 값 검사 · push 때 막기 | **켜짐**(열린 경보 0) | **꺼진다고 봐야 함** · 개인 계정 저장소는 유료로도 켤 수 없음(문서 기준) |
| 로그인 없는 raw 읽기 | **씀** | 끊김(1절) |
| 외부 기여자 실행 승인 | 켜짐 | 남이 PR 을 못 내므로 필요가 거의 없어짐 |
| Pages · 규칙 · 가지 보호 · 코드 검사 | 안 씀 | 변화 없음 |
| 산출물 보관 | 약 103MB | Pro 1GB · Free 500MB 를 계정이 나눠 씀 |
| 포크 · 별 | 0 · 0 | 잃을 것 없음 |

문서: https://docs.github.com/en/repositories/managing-your-repositorys-settings-and-features/managing-repository-settings/setting-repository-visibility · https://docs.github.com/en/get-started/learning-about-github/githubs-plans

## 4. 상태판과 다른 창

- **터미널 tower**: 기계 안 relay 폴더와 로그인된 `gh` 로 읽음 → 됨.
- **폰 TOWER(아티팩트)**: Kyu 의 GitHub 연결로 읽음 → 같은 연결로 비공개 저장소가 읽히는 것은 확인. 연결이 "고른 저장소만"이면 relay 를 넣어야 함(미검증).
- **포털**: 로그인 없이 읽음 → 끊김. 흐름판은 읽기에 실패하면 내장 자료를 대신 보여 주므로, 끊긴 줄 모를 수 있음.
- **다른 Claude 창**: `gh` · git · GitHub 연결로 읽으면 됨. raw 주소를 그냥 여는 창은 안 됨. 클라우드 창은 미검증.

## 5. 바꾸는 순서

**먼저 고칠 것**
1. relay: charter · unit 은 코드가 바뀔 때만, build-index 는 한 시간에 한 번. 하루 돌려 분을 다시 잼.
2. 포털: 서버 읽기 4곳에 열쇠를 붙이고, 브라우저가 직접 읽는 예비 길 4곳을 없앰.
3. POS · storeport: 명세 대조 2개, 추가 할당 1개, sim-replay 의 relay 받기 1개를 relay 읽기 전용 열쇠로 바꿈.
4. 명령 설치 2개를 로그인된 `gh` 로 받게 바꾸고 안내 문서도 고침.
5. Air · 노트북 · CI 러너 기계에서 `gh auth status` 와, 비공개 저장소를 상대로 한 `git ls-remote` 확인.
6. **Kyu 가 볼 것**: 요금제 · 결제 수단 · 지출 상한(GitHub → Settings → Billing), GitHub 연결의 저장소 범위.

**바꾸기**: 직전에 **Kyu 에게 한 번 더 묻고**(12-27 05:59 약속), 러너가 한가할 때 relay → Settings → Danger Zone → Change visibility → Private.

**바로 확인할 것**
1. 로그인 없이 raw `index.json` → 404 여야 정상.
2. 5분 안에 러너의 상태 push 와 peer-watch · 채널 감시 · 원장 동기화 기록에 오류가 없는지.
3. 터미널 tower · 폰 TOWER · 포털에 방금 시각이 나오는지.
4. relay build-index 1회, POS · storeport CI 1회씩 초록.
5. 다음 날 Billing 에서 실제 쓴 돈.

**되돌리는 법**: 같은 화면에서 Public 으로 바꾸면 raw 읽기와 무료 Actions 가 돌아옵니다. 그동안 쓴 돈은 안 돌아오고, 그동안 올린 것도 다시 모두에게 보입니다.

**못 거두는 것**: 이미 남이 받아 간 사본 · 검색 저장본은 비공개로 바꿔도 못 거둡니다. 최근 14일 clone 이 298,690회로 나오지만 우리 자동 검사가 섞여 있어, 남이 받아 갔는지는 이 숫자로 알 수 없습니다.

## 내기 전에 확인

- **로그인 없이 읽는 곳을 빠뜨림** → 저장소 12개와 이 맥을 검색했고, 변수로 주소를 만드는 곳(`route-heavy.sh` · 포털 서버)도 찾음. 다른 기기와 병합 안 된 가지는 **미검증**.
- **돈을 짐작으로 적음** → 실행은 전수. 하루 1,000건 넘는 날은 목록이 잘려 3시간씩 나눠 다시 셈. 시간은 표본 추정, 요금은 공식 문서. 실제 청구서와의 대조는 **미검증**.
- **범용 5항** → 코드 변경 0 이라 해당 없음.

## 다음 일감으로

- relay 워크플로 횟수 줄이기 / 포털 읽기 / POS · storeport 읽기 / 설치 명령: 일감 4개.
- 이번에 본 별개 문제: `build-index` 가 최근 30일 842번 실패(본 1건은 동시 push 충돌), `ledger-check` 는 422번 실패(본 1건은 시험 1개 실패). 비공개가 되면 실패한 실행에도 돈이 듭니다.
- 따로 말할 것: 이번 조사에서는 없음(열쇠 전수 검사는 하지 않음).

**이연 순증감: +4** (새로 미룬 것 4 = 위 미검증 4가지 · 끝낸 미룬 것 0)
