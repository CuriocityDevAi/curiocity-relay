# tower (구 ci-watch)

`tower.mjs` 는 runner/CI/허브 진행 상태를 터미널에 띄우는 감시 화면이다. 러너나 git 에는 쓰지 않는다 — 전부 **로컬 읽기**이고 GitHub 호출은 최소한만 한다.
`ci-watch.mjs` 는 옛 이름 호환 연결 파일이다 — 그대로 뜨고 메시지 1줄 출력 후 `tower.mjs` 로 위임.

**v1.50(개편 4판)이 지금 기본값.** 화면 정본 = [`specs/screens/tower.md`](../specs/screens/tower.md) 의 "4판" 절 · 결정 = [`ledger/decision-tower-v4-20261212.md`](../ledger/decision-tower-v4-20261212.md). `--v2`(ci-watch-v2.mjs) 는 실험 화면 — 제거 후보.

---

## 실행

```bash
node ~/projects/curiocity-relay/scripts/tower.mjs     # 권장
node ~/projects/curiocity-relay/scripts/ci-watch.mjs  # 옛 이름 · 그대로 동작
~/.hub-runner/bin/ci-watch.sh                         # 배포본 (v1.36)
~/.hub-runner/bin/ci-watch.sh --v2                    # 실험 · 기본 화면에 흡수됨 · 다음 라운드에 제거 후보
```

- 끄기: `q` · `Ctrl+C` · 다른 터미널 `ci-watch.sh stop`
- 수동 갱신: `r` · 나머지 키는 아래 v1.50 절
- 자가 재기동: `ci-watch.sh` 래퍼가 하위 프로세스 비정상 종료 시 2 초 뒤 재기동 (60 초에 5 회 초과하면 중단)
- 자가 업데이트: 배포본(`~/.hub-runner/bin/`) 에서 심링크 원본 파일이 바뀌면 `exit(0)` → 래퍼가 재기동
- **exit(0) 루프 방지** (M1-1126-A): exit(0) 도 비정상 종료와 같이 60초 내 5회 카운트 — 초과 시 "자가 업데이트 재기동이 60초에 5회 넘음 · 중단" 출력

---

## v1.50 — 개편 4판: 오케 계획 · 허브 큐 중심 (M1-1212-E)

위 → 아래: **머리 + 기준** · **문제**(있을 때만 · v1.51) · **Kyu 할 일** · **허브 큐** · **바뀐 순서** · **CI 큐** · **보관함**.

| 키 | 하는 일 |
|---|---|
| `↑` `↓` (`k` `j`) | 섹션 고르기(파란 띠) · 상세에서는 줄 넘기기 |
| `Enter` `f` | 상세 화면 (보관함에서는 요구 상세까지 한 번 더) |
| `Esc` | 뒤로 |
| `o` (한글 자판 `ㅐ`) | 출처로 거르기: 전체 → 정규만 → 파생만 → 전체 (첫 화면 · 허브 상세 · 바뀐 순서 상세) |
| `r` | GitHub 에서 지금 새로 · `q` 종료 · `/` 찾기(예전 그대로) |
| 보관함 `←` `→` | 분류 탭 |
| 보관함 `p` | 먼저 꺼내 줘 → 미배정 맨 앞 ◌ + 바뀐 순서 1줄 |
| 보관함 `x` | 닫기 제안 기록 |

예전 요구 목록·주의 구역은 없어졌다. 경보는 머리 `■문제 N` 에 세고 **문제** 섹션에 한 건당 한 줄(무엇 · 어디 · 언제 · 풀 사람)로 나온다. 첫 화면은 3건, Enter 를 누르면 전부. 0건이면 섹션이 없다.

### 허브 큐 읽는 법

- 허브 줄 = 실행 순서: 아랫줄 `└ 지금`(실행 중) → `[ID 이름 N분]` 발부됨 → `┊◌ 이름 ⟵ 기다리는 것┊` 오케 보유(발부 전 · 허브당 2개 + `+N`).
- `!HH:MM` 긴급 추가 · `+HH:MM` 새로 · `↑HH:MM` 올림 · `↓HH:MM` 밀림 (움직임 흔적은 1시간 뒤 사라짐).
- `경과 / 예상분`: 예상을 넘으면 노랑, 2배면 빨강. 예상이 없으면 `?` 이고 60분부터 빨강.
- 예상 출처 순서 = all.json `expected_min` → claim note `expected_min=N` → queue 머리 `예상: N분` → plan.json.
- 모델 = claim note `model=` (실제 실행 모델) → 없으면 all.json.
- 허브가 비었는데 발부된 칩이 60초 넘게 남으면 그 칩이 빨강.

### 낡은 계획 드러내기 (v1.51 · M1-1212-G · `scripts/watch/plan-freshness.mjs`)

plan.json 은 손으로 적으므로 relay 의 `origin/main` 기록과 맞춰 본다(네트워크 없음 · `r` 로 받은 사본 기준).

- **바뀐 순서**: 24시간 안에 생긴 `queue/<hub>/<ID>.md` 는 plan.json 에 없어도 "새로 → 바로 발부" 로 나온다. 인용 = `원장 대사:` 의 첫 Kyu 따옴표. 오케가 같은 ID 를 적었으면 오케 줄만.
- **Kyu 할 일**: `req_ids` 가 모두 닫힌 요구(완료·대체됨·폐기·동결)면 숨긴다. `req_ids` 가 비어 있으면 자동으로 안 숨겨지므로 오케가 지운다.
- **오케 보유**: `waiting_for` 의 ID 가 모두 done/머지면 노랑 + "조건 이미 충족 — 오케 갱신 필요". "머지" 라고 적은 줄은 relay 머지 기록만 인정하고, Kyu·실기를 같이 기다리는 줄은 판단하지 않는다.
- **머리**: `updated_at` 이 마지막 queue 커밋보다 오래되면 `계획 갱신 안 됨 N분`(N = 마지막 갱신 뒤 지난 시간).
- **러너**: main 의 러너 버전과 다르면 `→ vX 대기(허브 사용 중|곧 설치)` 또는 `→ vX 막힘(시험 실패)`. 막힘 = `events/runner-selfupdate-blocked-*` 최신 기록의 파일 해시가 지금 main 러너 파일과 같을 때.

### Air 메모리 한 줄 · 경보 · 계획 어긋남 (v1.52 · M1-1212-H · 메모리 기준 교체 v1.53 · M0-1212-H · J)

**메모리 한 줄**(머리 바로 아래) — `Air 메모리 실사용 6.9/16GB (캐시 포함 11.1) · 압박 normal · 스왑 0GB · 오늘 최고 9.6GB · 설계심 3G m1 1G`
- **실사용** = all.json `mem.used_gb` = (anonymous − purgeable) + wired + compressor — 파일 캐시를 뺀 값(활성 상태 보기의 "사용된 메모리" 구성과 같은 항목). 예전 방식(전체 − free − speculative)은 `mem.used_with_cache_gb`. 이 필드가 없는 기록은 옛 러너가 쓴 것이라 `used_gb` 가 캐시 포함 → 줄에도 `캐시 포함 11.1/16GB` 로 나온다. mem-log.ndjson 도 같은 규칙.
- 출처 = all.json `mem`·`mem_peak_today`(러너가 2분마다 갱신 · MBP 에서도 GitHub 사본으로 보임). `scripts/watch/mem-watch.mjs`.
- 색: **노랑** = 커널 압박 warn 또는 스왑 0.5GB+ 또는 읽기 실패 · **빨강** = 커널 압박 critical · 그 외 흐림. **사용량은 색에 영향 없음**(macOS 는 남는 메모리를 캐시로 채워 늘 높다).
- all.json 은 있는데 압박·스왑 값이 없거나 10분 넘게 낡았으면 `Air 메모리 읽기 실패 — …`. 압박 = `sysctl kern.memorystatus_vm_pressure_level`(1 정상·2 주의·4 위험).
- 설계심·허브별 사용량은 Air 에서 tower 를 열 때만(tmux `hub-*` pane 하위 프로세스 RSS 합 · 명령줄에 sim-always-on/curiocity-live 가 든 프로세스 = 설계심). MBP 에서는 생략.

**메모리 텔레그램 경보** — `scripts/peer-watch.mjs` 가 5분마다(`--target imac` = Air 에서 도는 실행) 현재 메모리를 직접 재서 판정.

| 문자 | 조건 | 되풀이 |
|---|---|---|
| 디스크를 조금 빌려 썼음 | 스왑 0.5GB+(처음 켜질 때 이미 있던 양은 빼고) 10분 | 한 번의 일에 1통 |
| 더 크게 늘었음 | 마지막 문자 뒤 최저 스왑보다 4GB+ | 4GB 늘 때마다 1통 |
| 주의 | 커널 압박 warn 10분 | 이어지면 6시간마다 |
| 위험 | 커널 압박 critical | 바로 1통 · 이어지면 2시간마다 |
| 모자랐다 괜찮았다 | 최근 1시간에 주의 이상이 6번(30분어치)+ 이고 절반 이상 | 이어지면 6시간마다 |
| 풀림 | 정상 30분 + 최근 1시간의 위험 비율 1/4 이하 | 1통 |
| 메모리를 못 읽음 | 압박·스왑 중 하나라도 못 읽거나 값이 10분 넘게 낡음이 30분, 또는 읽혔다 안 읽혔다 하며 최근 1시간의 절반 이상 | 이어지면 12시간마다 |
| 다시 읽힘 | 위 문자 뒤 10분 이어서 다 읽힘 | 1통 |
| 늦게 도착한 문자 | 발송이 막힌 동안 지나간 위험 | 발송이 풀리면 1통(원래 문자를 붙여서) |
| 경보 장치가 멈춤 **(iMac 이 보냄)** | Air 의 `mem-alert.json` 이 30분 넘게 안 바뀜(장치 멈춤 · 디스크 가득) | 이어지면 12시간마다 · 돌아오면 1통 |
| Air 가 문자를 못 보냄 **(iMac 이 보냄)** | Air 의 발송 실패가 10분 넘게 이어짐 | 이어지면 12시간마다 · 돌아오면 1통 |

- **되풀이 규칙(주의·위험 공통)**: 이어지면 위 간격으로 다시 · 30분 이상 없었다가 다시 오면 새로 알림(같은 단계 문자 사이는 최소 1시간) · 24시간에 8통(못 읽음 문자 포함)을 넘으면 그 뒤는 "위험" 만 2시간 간격(위험은 상한 때문에 조용해지지 않는다) · "못 읽음" 은 12시간 간격만. iMac 이 보내는 문자도 8통 뒤에는 12시간 간격. "풀림"·"다시 읽힘"·"다시 정상" 은 상한 한 통 전(7통)부터 생략한다(마지막 문자가 "정상" 이 되지 않게). 늦게 도착한 "위험" 도 알린 것으로 세어 같은 간격을 지킨다. 텔레그램 한 통 한도(4096자)를 넘으면 무슨 일 · 허브/ID · 할 일을 앞에 두고 뒤 세부를 잘라 표시한다.
- **처음 켜질 때 이미 있던 스왑**: 4GB 미만이면 기준선(문자 0통 · 거기서 0.5GB 늘면 알림), 4GB 이상이면 "지금 X GB 빌려 쓴 상태예요(언제부터인지는 몰라요)" 1통.
- **상태를 저장하지 못할 때**(디스크 가득 · 쓰기 금지): 문자는 그대로 나가고 "같은 문자가 반복될 수 있어요" 가 붙는다. 위험은 5분마다 되풀이, 나머지는 매시 첫 확인에만. 저장된 내용이 깨졌으면 버리고 새로 시작.
- **장치 자신의 감시**: 러너가 all.json `alert_watch` = `{ at: mem-alert.json 수정 시각, send_fail }` 를 싣고(v8.11.13+), iMac 의 `--target air` 실행이 본다. 러너 보고가 끊긴 동안에는 판단하지 않는다(그쪽은 "상태 보고 없음" 경보). 판정 = `scripts/watch/alert-watch.mjs`.
- 모든 문자 = 5줄(무슨 일 · 숫자와 변화 · 급한 정도 · 지금 도는 것 · 할 일). 전문은 `scripts/__tests__/mem-watch.test.mjs` 의 `MESSAGES` 에 고정.
- 문턱 0.5GB 의 근거: mem-log 325줄(11-27~12-12)에서 지난 일의 잔여 스왑은 0.48GB 이하, 실제로 밀려난 때는 1.63GB 이상. ⚠ 스왑이 있던 기록은 전부 **러너가 MBP 에 있던 시절** 것이다 — Air 에서는 12-12 23:30 무렵 1.3GB 가 생겼고 메모리가 넉넉해진 뒤에도 1.1GB 가 남았다(잔여 0.48GB 이하가 Air 에는 안 맞음 → 처음 있던 양은 기준선으로 뺀다).
- 4GB 의 근거: 같은 15일 기록에서 2GB 면 20통 · 4GB 9통 · 6GB 5통. Air 기록만 넣으면 0통. 오락가락 문턱은 실측에 주의가 한 번도 없어 "1시간의 절반" 을 그대로 쓴다.
- 압축 메모리 급증은 정상일 때도 35초에 +1.5GB 가 나와 쓰지 않는다. 명령 제한 시간은 10초(평소 2ms · 느려진 기기에서 읽기 실패로 빠지지 않게).
- 상태 파일 `~/.peer-watch/mem-alert.json`(보낸 뒤에만 "알림" 으로 기록 → 발송 실패는 다음 5분에 재시도). 토큰은 기존 `~/.peer-watch/telegram.env`.
- **왜 `--target imac` 에서만?** 이 실행이 "Air 가 iMac 을 감시하는" 쪽이라 Air 로컬 사실(러너 막힘 events · 메모리)을 볼 수 있는 유일한 실행이다. iMac 의 `--target air` 실행은 Air 사실을 못 보고, 두 기기에서 같은 경보가 중복되는 것도 막는다.

**계획 어긋남**(규약 5) — `scripts/plan-drift.mjs` (launchd `com.curiocity.plan-drift` · 5분 · 토큰 0 · 설치 `scripts/plan-drift-install.sh`).
- `origin/main:ledger/plan.json` 을 사실과 대조: ① 계획 마지막 수정 뒤에 발부된 queue 인데 "바뀐 순서"에 줄 없음 ② 오케 보유·다음 줄의 `waiting_for` 가 이미 끝남(claim done · 머지) ③ Kyu 할 일의 요구가 원장에서 모두 닫힘 ④ plan.json 이 마지막 queue 커밋보다 오래됨.
- 결과 → runner-status 브랜치 `plan-drift.json`(`{at,count,items:[{key,kind,id,msg,first_seen}]}`) — 오케가 감시 때 읽는다. 같은 어긋남이 **30분 넘게** 그대로면 텔레그램 1번(같은 건 다시 안 보냄 · `~/.peer-watch/plan-drift.json`).
- tower: 문제 섹션에 노랑 `계획 어긋남 N — …`. 파일이 20분 넘게 안 갱신되면(스크립트 멈춤) 표시하지 않는다. tower 는 같은 fetch 에서 읽기만 한다(추가 fetch 없음).
- 시험: `node scripts/plan-drift.mjs --no-fetch --dry-run` (파일·push·텔레그램 전부 안 함).

### 손 기록을 계산으로 · 낡으면 숨김 (v1.54 · M2-1213-AA)

결정 = [`ledger/decision-tower-computed-20261212.md`](../ledger/decision-tower-computed-20261212.md) + Kyu 12-13 17:09 "믿을 수 없는 정보는 삭제하는 게 맞다". 이 절이 위 v1.51 절과 다르면 이 절이 맞다.

**보유 조건** (`scripts/watch/held-conditions.mjs`) — `waiting_on` 이 있으면 그대로, 없으면 `waiting_for` 글에서 `리포 #번호` · 일감 ID 를 읽고 "추정" 이라 표시한다.

| 화면 글 | 뜻 |
|---|---|
| `풀림 — 발부할 차례` (허브 큐 맨 위 초록 줄) | PR **머지** · 일감 리포트 첫 줄이 `APPROVE` · `착지` · `blocker 닫음`. 모두 맞아야 함. `풀림(추정)` = 글에서 읽은 것(원래 글도 같이 보임) |
| `… 리뷰 CHANGES` · `… 끝났지만 못 닫음` | claim 은 done 이지만 리포트 판정이 그렇지 않음 — 풀림 아님 |
| `storeport #579 열림 · CI 도는 중 · 리뷰 중 M1-1213-W` | 아직. CI = GitHub · 리뷰 = 제목에 그 PR 번호와 "리뷰" 가 있는 발부된 일감 |
| `사람 조건: …` | Kyu · 실기 · **배포**를 기다림 — 기계가 풀지 않는다 |
| `글 조건: …` | 기계가 읽을 것이 없거나, `<PR·일감>이 머지되면 / 끝나면 / 뒤` 말고 다른 말이 섞임 |
| `… 확인 불가` | GitHub 조회 실패(이유 표시) · 60분 넘은 조회 · 리포 이름 없는 `#번호` · 리포트 첫 줄에 판정 글이 없음 |

**Kyu 할 일** (`scripts/watch/kyu-todo.mjs`) = ① 머지 7일 안의 storeport · fork PR 중 본문에 실기 절(제목에 `실기` 또는 `Kyu 확인`)과 목록이 있고 "봤다" 기록이 없는 것 + ② `ledger/kyu-events.jsonl` 의 열린 줄 + ③ (옮기는 동안만) plan.json `kyu_todo` 중 계산이 모르는 것.

**지금 / 조건 대기** (M2-1213-AE) — 맨 위 `◆Kyu 할 일 N` 은 **지금 할 수 있는 것만** 센다. 지금 = `ask` · `check_request`(`waiting_for` 가 없거나 풀린 것) · 손 기록 중 `status` 가 "지금 가능" 이거나 적힌 시각이 지난 것 · 결정. 나머지는 `조건 대기` 에 "⟵ 무엇" 과 함께. 머지된 PR 의 실기는 배포 여부를 기계가 모르므로 오케가 `check_request` 를 적기 전까지 대기.

**모름** (M2-1213-AE) — 조회 실패 · 한도 · 끊김이나 낡은 손 기록 때문에 다 못 셌으면 숫자 대신 `?`(아는 것이 있으면 `7+?`)와 이유. 진행 · 보유 · Kyu 할 일 · 문제 · CI 큐 모두 같다.

**일감의 출처** (v1.55 · M1-1213-AL · `scripts/watch/origin.mjs`) — Kyu 12-13 22:54 "정규 : 사용자 요구 / 리뷰 · 파생 : 재작업 / 오케판단".
- 읽는 순서: 큐 파일 첫 12줄의 `출처: 사용자 요구 | 리뷰 | 재작업 | 오케 판단`(정본) → `plan.json` 의 그 줄(`held` · `changes`)에 적힌 `origin` → 같은 일감의 `changes` 에 적힌 `origin` → 제목으로 추정 → 모름. 사용자 요구는 제목으로 추정하지 않는다(알 수 없음).
- 보유(◌)는 제목으로 추정하지 않는다: 그 줄의 `origin` 이 없거나 이상하면 모름. 적혀 있는데 못 읽은 값도 추정으로 덮지 않고 모름으로 두며, 까닭은 `모름 N(출처 안 적힘 a · 적힌 글을 못 읽음 b)` 로 보인다.
- 바뀐 순서 줄은 글 맨 앞에 번호가 있을 때만 그 일감의 제목 · `id` 를 쓴다. 글 중간의 번호는 파일의 `mentions` 로만 나간다.
- 딱지: `요` 사용자 요구 · `리` 리뷰 · `재2` 재작업(숫자 = 제목에 적힌 PR 이 `CHANGES` 로 되돌아온 횟수, 조회 못 하면 숫자 없음) · `판` 오케 판단 · `?` 모름 · `리?` 처럼 뒤에 붙은 `?` 는 추정.
- 맨 위 `일감 N = 정규 a(…) · 파생 b(…)` 은 허브 줄의 도는 것 + 발부 + 보유를 센다. 거르기를 켜도 건수는 전체이고, 가린 것은 `가림 N` 으로 남는다.
- 파일: 일감 줄(`hubs[].running` · `issued[]` · `last_done` · `held.*[]` · 둘째 파일 `tasks[번호]`)과 `changes.rows[]` 에 `origin`(`kyu` `review` `rework` `oke` `unknown`) · `origin_guess`(제목으로 추정이면 `true`) · `origin_group`(`regular` `derived` `unknown`) · `origin_note`(모르는 까닭 · 적힌 값과 제목이 어긋남 · 없으면 `null`) · `rework`(재작업일 때만 `{pr, returned, at_least}`). 건수 = `head.origins.tasks` · `hubs[].by_origin` · `changes.by_origin`, 이름표 = `head.origins.names` · `groups`.

**내보내기** (M2-1213-AE · AH) — `node scripts/tower.mjs --export <폴더>/tower-export.json [--offline]` = 화면 없이 1회 계산해 파일 둘을 쓴다. 실패하면 종료 코드 1. 연락처와 토큰은 가린다.
- `tower-export.json` (꼴 `tower-export/2` · 130KB 안쪽) = 화면의 모든 구역 + 폰 화면이 쓸 칸(분류 · 쉬운 제목 · 찾기 글 · 늦음 색 · 열린 PR 의 단계 · CI 요약). 화면에 구역을 더하면 `SECTION_KEYS` 와 파일에도 넣어야 시험이 통과한다.
- `tower-export-detail.json` (같은 폴더) = 눌렀을 때만 읽는다: `tasks[번호]`(목적 · 지나온 길 · Kyu 원문 · 바로 가기) · `changes.groups`(전/후) · `archive[요구]` · `full`(첫 파일에서 잘리거나 넘어온 줄의 온전한 글 · 넘기기 전 순서).
- 설계심 케이스(M2-1213-AJ): 큐 파일 첫 12줄의 `설계심 케이스: <ID>` 줄 → `sim_case`(없으면 `null`). 자리 = `hubs[].running` · `hubs[].issued[]` · `held.*[]` · `prs.open[]` · 둘째 파일 `tasks[번호]`. tower 의 허브 상세와 일감 상세에도 한 줄.
- 보유가 기다리는 까닭: `held.*[].wait_kind`(`kyu` `task` `oke` `free` `later`, 없거나 다른 값이면 `unknown`) · `after`(없으면 `null`). 묶음 = `held_waits`: `kinds`(이름표) · `by_kind`(건수) · `by_after[]`(`after` `count` `wait_kinds`). 손 기록을 숨긴 때는 둘 다 `null` + `unknown: 이유`.
- 바뀐 순서 집계(24시간 전부): `changes.by_kind` · `by_quote[]`(`kyu_quote` · `items` 서로 다른 일감 수 · `moved` 그중 순서가 움직인 수(up · down · reorder) · `last_at`) · `no_quote`(원문 없는 일감 수). 첫 파일은 10개와 `more_quotes`, 전부는 둘째 파일 `changes.by_quote`.
- `trace` = 1시간 안의 움직임 `{mark, at}`(화면의 `+20:05`). `head.plan_updated_at` = 계획을 올린 커밋 시각.
- 모름: 숫자는 `null`, 고르는 값은 `"unknown"`, 구역은 `unknown: 이유`. 머리 숫자는 `head.*.text` 를 그대로 보인다(`n` 만 보이면 모름이 0 이 된다).
- 첫 파일이 130KB 를 넘으려 할 때(M0-1214-E · `shrinkMain`): ① 열린 PR(가장 오래 안 움직인 것부터) → 보관함(맨 뒤부터) 줄을 둘째 파일로 넘김 ② 글 자르기(1000 → 150자) ③ 기다리는 보유 · 할 일의 맨 뒤 줄을 넘김 ④ 80자까지. 목록마다 10줄은 남긴다. 지금 할 일 · 문제 · 허브 · Kyu 가 풀 보유는 넘기지 않는다. 그래도 넘으면 `oversize: true`.
- 줄 수: `rows[목록] = {total, here}`(예: `rows["prs.open"]`). `total > here` 면 나머지는 둘째 파일 `full` 의 같은 자리에 있다(PR 은 `ref`, 보관함은 `id` 로 맞춘다). **건수는 배열 길이가 아니라 `total` 로 보인다.**
- 자른 글: 글 끝에 `…(잘림 · 원래 N자)`, 그 줄에 `truncated: true` 와 `full_length: {칸: 원래 길이}`, 파일 전체의 잘린 칸 수는 `shortened_fields`. 기준 글과 그 Kyu 원문은 자르지 않는다.
- 찾기: 줄마다 `search_fields` 의 칸을 이어서 찾는다. `search` 에는 앞 칸에 없는 글만 있다(빈 글일 수 있다).
- 올리는 때: `content_hash` 가 달라졌을 때만(시각 · 나이 · 경과 · `trace` · PR 의 `updated_at` 은 해시에서 빠짐). 그래서 오래된 파일도 정상이고, 경과는 읽는 쪽이 `generated_at` · `started_at` 으로 다시 센다. 허브 색도 `expected_min` · `limit_min` 으로 다시 계산한다(`late` = 예상을 넘김 · `over` = 상한의 85% 이상).
- 분류: 큐 파일 첫 12줄의 `분류: 설계심` 줄 → PR 의 리포와 바뀐 경로 → 글의 낱말(`category_guess: true`). 이름표는 `scripts/watch/export-category.mjs` 의 `CATEGORY` 한 곳.
- GitHub 조회(내보낼 때만): GraphQL 10번 안팎(점수 약 3) + `ci.yml` 실행 목록. 코드 = `scripts/watch/export-facts.mjs`.

**낡은 손 기록** — plan.json 을 마지막으로 고친 **커밋 시각**(`updated_at` 아님)에서 60분이 지나면 기준 · 보유 · 손 할 일 · 순서 이동 · ★후보의 내용을 숨기고 "낡아서 숨김 — 오케에게 물어볼 것" 만 보인다. queue 커밋에서 계산한 발부 줄과 Kyu 의 `p` 요청은 남는다. 꼴이 틀린 항목은 그 항목만 숨기고 문제 섹션에 1줄로 묶는다.

**CI** — 러너가 잡을 돌리는 중이면 "멈춤 의심" 대신 노랑 "CI 줄 밀림". `status/ci/<날짜>.jsonl` 이 GitHub 의 오늘 마지막 완료보다 30분 넘게 뒤처지면 오늘 처리 · 평균대기를 숨긴다.

**GitHub 조회** — PR 상태는 tower 를 켤 때와 `r` 키에 한 번(`scripts/watch/pr-truth.mjs`).

#### 손으로 적는 것 — `ledger/kyu-events.jsonl` (덧붙이기만 · 한 줄 = 한 사건 · 첫 줄을 적을 때 만든다)

| `type` | 언제 | 꼭 있어야 하는 칸 |
|---|---|---|
| `ask` | Kyu 에게 결정을 물음 | `at` `id` `title` (선택 `what` `how` `req_ids` `waiting_for` `waiting_on`) |
| `answer` | 답을 받음 | `at` + 같은 `id` (선택 `kyu_quote`) |
| `check_request` | 실기를 부탁함 | `at` `id` `title` (선택 `how` `prs` `waiting_for` `waiting_on`) — `prs` 를 적으면 그 PR 들의 자동 줄을 이 한 줄이 대신한다 |
| `checked` | Kyu 가 봄 | `at` + 같은 `id` **또는** `prs` |

```jsonl
{"at":"2026-12-13T18:00:00+07:00","type":"check_request","id":"C-1213-1","title":"That's me 버튼","how":"번호만 넣고 기다리기 → POS 에서 누르기","prs":["storeport#576","fork#360"]}
{"at":"2026-12-13T18:20:00+07:00","type":"checked","id":"C-1213-1","kyu_quote":"잘 된다"}
{"at":"2026-12-13T18:21:00+07:00","type":"checked","prs":["storeport#565","storeport#561"]}
```

`prs` 는 `storeport#1` · `fork#1` · `relay#1`. 틀린 줄은 지우지 말고 바른 줄을 덧붙인다(못 읽은 줄 번호는 문제 섹션에 1줄).

### plan.json — 오케 계획 파일 (`ledger/plan.json`)

오케가 고치고 main 에 올린다. tower 는 작업 폴더 사본과 `origin/main` 사본 중 `updated_at` 이 최신인 쪽을 읽는다. 스키마가 틀리면 `■문제` 에 뜬다.

| 칸 | 뜻 |
|---|---|
| `updated_at` | 고친 시각(ISO) — **고칠 때마다 갱신** |
| `basis` | `{ text, kyu_quote, at }` — 지금 순서를 정한 원칙 한 줄과 그 근거 |
| `held[]` | 발부 전 일감 `{ id?, title, hub, order, waiting_for, waiting_on?, wait_kind?, after?, urgent_at?, req_ids[], kyu_quote, expected_min? }` · `waiting_on` = `[{"pr":"storeport#579"},{"task":"M1-1213-W"},{"human":"Kyu 가 정하면"}]` (모두 끝나야 풀림) · `wait_kind` = `kyu` `task` `oke` `free` `later` · `after` = 무엇이 풀리면(같은 글끼리 묶이므로 글자를 똑같이) · `hub` = `m0`~`m3` `r0` `oke`(오케 직접) `unassigned`(미배정) |
| `changes[]` | 실제로 움직인 일감 `{ at, hub, item, from, to, kind, kyu_quote }` · `item` = held 의 `title` 또는 프롬프트 ID · `from`/`to` = 대기 줄 순서 숫자(└ 지금은 안 셈) 또는 글(`새로` · `바로 발부`) · `kind` = `new` `up` `down` `dispatch` (`reorder` 는 숫자를 보고 up/down 으로 읽고, 숫자가 아니면 그대로 둠) · 줄 수 제한 없음 · 한 번에 바꾼 것은 같은 `at` |
| `kyu_todo[]` | `{ kind: "실기"\|"결정", title, what, how, req_ids, kyu_quote, status? }` — Kyu 가 안 하면 멈춘 것만 · `status` = 상세의 "결과·상태" |
| `next[]` (선택) | 보관함 ★ 다음 꺼낼 후보 `{ order, title, req_ids[], waiting_for, size }` |
| `close_proposals[]` · `applied_requests[]` | `p`/`x` 반영 기록 — 손으로 고치지 않는다 |

- **발부 전환**: `held` 에 `id` 를 적어 두면 `queue/<hub>/<id>.md` 가 생기는 순간 ◌ 가 `[ ]` 로 바뀐다. 이름·긴급·Kyu 원문은 이어진다. `id` 없이 발부했으면 그 줄을 직접 지운다.
- **p / x**: tower 는 리포 파일을 고치지 않는다. `tower` 는 Air 의 러너 폴더에서 도는데, 거기 커밋 안 된 파일이 생기면 러너가 pull 을 멈춰 큐가 선다. 요청은 `~/.hub-runner/tower/plan-requests.jsonl` 에 쌓이고 화면에서 바로 합쳐 보인다. 오케는 자기 worktree 에서 아래를 돌려 plan.json 에 옮기고 커밋한다(같은 요청은 한 번만 옮겨짐).

```bash
node scripts/tower.mjs --plan-apply
```

### 보관함 출처

`ledger/reqs.jsonl` + 최신 `ledger/audit-reqs-YYYYMMDD.md`(판정·근거·크기·묶음). 완료·대체됨·실기, 감사가 "이미 됨/낡음 후보" 로 본 것, 계획에 이미 있는 것, 진행 중인 것은 빠진다.

### 정렬

표 칸은 전부 `tower-v4.mjs` 의 `row()` 로 그린다(한글 2칸 · 고정 폭 · `…` · 숫자 오른쪽). `● ◆ ★ ◌ …` 는 터미널에 따라 1칸 또는 2칸으로 그려져 뒤 칸이 밀리므로, 출력 직전 `pinColumns()` 가 그런 글자 뒤마다 커서를 계산한 열로 옮긴다.

### 1회 출력 (캡처용)

```bash
node scripts/tower.mjs --once --width=112                  # 네트워크 없음
node scripts/tower.mjs --once --live --width=130           # GitHub 1회 조회
node scripts/tower.mjs --once --detail=hubs                # head·problems·todo·hubs·changes·ci·archive
node scripts/tower.mjs --once --req=R018                   # 요구 상세
```

테스트: `node --test scripts/__tests__/tower-v4.test.mjs` (스냅샷 갱신은 앞에 `UPDATE_SNAPSHOT=1`).

---

## v1.49 — 상태 판정 1차 출처 = GitHub (M1-1211-I)

출국 중 Kyu 는 MBP 에서 tower 로 Air·iMac 을 본다. 12-11 감사: MBP tower 가 옛 로컬 파일 + fetch 안 된 `origin/runner-status` 를 읽어 "runner v8.11.5 · heartbeat 1076분 · 러너 응답 없음" · "iMac storeport 러너 OFF" 오표시. 뿌리 = `maybeGitFetch` 가 `main` 만 fetch.

| 판정 | 1차 출처 | 실패 시 |
|---|---|---|
| Air 러너 버전·heartbeat | `origin/runner-status:all.json` (· `origin/ci-watch-state:state.json` allJson 중 `at` 최신) | fetch 실패 → 머리 노랑 `러너 확인 불가(마지막 성공 HH:MM)` · "러너 응답 없음" 경보 안 띄움 |
| iMac CI 러너 | `origin/main:status/ci-box/imac.json` (iMac `chore(ci-box): heartbeat`) · 12분 · listener_count | fetch 실패 → 끊김 경보 안 띄움 · 리스너 4 이상이면 ci_runners 에 빠진 iMac 풀도 online |
| MBP CI 러너 | — (12-11 20:46 Kyu 가 끔) | online 아니거나 목록에 없으면 회색 `꺼짐(정상)` (빨간 OFF 아님) |
| ■주의 blocked claim | `origin/main:status/claims/*.json` state=blocked | 시작 추정 시각(at · `원 at=` · `elapsed=Nm` · ID MMDD 중 가장 이른 값)이 48h 넘으면 숨김 · `stale-auto` 숨김 |

- 머리 둘째 줄(M1-1212-D): `데이터: GitHub 12초 전 (r=새로) · Air 러너 로컬 실시간` · 60초 넘으면 노랑 · 확인 불가면 `데이터: GitHub 확인 불가(마지막 성공 HH:MM) (r=새로)`. 나이는 화면 tick(3초)마다 다시 계산.
- fetch = `git fetch origin main runner-status ci-watch-state` 한 번에 (`scripts/watch/gh-truth.mjs` `refreshGhTruth` · tower 의 유일한 git fetch).
- **fetch 시점 = tower 를 연 직후 1회 + `r` 키뿐.** 기동 fetch 는 최대 5초 기다리고, 실패/지연이면 "확인 불가" 로 첫 화면을 그림. `r` 은 즉시 1회 (마지막 시도 10초 안이면 무시). 자동 주기 fetch 는 **기본 끔** — 켜려면 `TOWER_GH_FETCH_SEC=<초>` (하한 60). **예외(M1-1212-I): 마지막 fetch 가 실패면 설정과 무관하게 약 60초마다 성공할 때까지 재시도** (화면은 최대 5초만 기다림). 화면 3초 갱신은 로컬 사본만 다시 그림. `gh` API 조회(대기열·클라우드·최근 CI)도 같은 규칙(기동 1회 + `r`).
- **Air(러너 호스트)에서 실행하면** Air 러너 상태 1차 출처 = 로컬 `~/.hub-runner/status-wt/all.json`(실시간). Air 판별 = 호스트명이 `AIR` 로 시작 또는 all.json 의 러너 pid 가 살아 있고 `at` 10분 안. 다른 기기(MBP — `tower` 명령이 ssh 로 Air 에서 실행하면 Air 판정)는 GitHub 사본.
- 시간당 GitHub 호출 = Kyu 가 tower 를 연 횟수 + `r` 누른 횟수뿐 (켜 두기만 하면 0회 · fetch 실패 중에는 재시도 분당 1회).
- **ci-watch-web(iMac 서버 · 헤드리스)** 은 `r` 키가 없으므로 `TOWER_GH_FETCH_SEC` 가 비어 있으면 60 으로 채운다(`0` 으로 주면 끔) — `gh` API 조회도 옛 주기(30초~5분)로 다시 돈다. 같은 clone 에서 도는 30초 `gitRefresh` 가 끝난 뒤 fetch 한다(ref 잠금 충돌 방지).
  state.json(`ci-watch-state` 브랜치)의 `ghFetch: {ok, okAt, attemptAt}` = GitHub 를 실제로 받은 기록. `_fetchedAt` 은 화면 계산 시각일 뿐이라 신선도 근거로 쓰지 않는다.
- heartbeat 임계(Air 10분 · iMac 12분)의 나이 = **사본을 받은 시각 − heartbeat 시각** → 사본이 묵어도 나이에 섞이지 않아 오판 없음. 화면의 "heartbeat N분전" 도 같은 기준.
- 테스트: `node --test scripts/__tests__/tower-gh-truth.test.mjs` (가짜 all.json · heartbeat · claims).

---

## v2.0 — 9칸 파이프라인 칸반 (M1-1124-P)

설계 정본: `m2/M2-1124-R-report.md`.

### 9칸 순서

```
큐 → 허브작업 → 리포트 → PR → CI대기 → CI실행 → CI결과 → 리뷰 → 머지
```

각 프롬프트 ID 는 "가장 진전된" 1칸에만 들어간다. 머지 완료 후 10 분이 지나면 숨겨지고 상단 "완료(오늘) N" 카운터만 갱신된다.

### 데이터 출처 (로컬 우선)

| 칸 | 로컬 출처 | 예측 가능 여부 |
|---|---|---|
| 큐 | `queue/<hub>/<ID>.md` + `status/claims/<ID>.json` | 로컬 확정 |
| 허브작업 | `status/runners/all.json .hubs.<hub>.current` | 로컬 확정 |
| 리포트 | `~/.hub-runner/reports/<hub>/<ID>/report.md` 또는 `<repo>/<hub>/<ID>-report.md` (mtime < 20 분) | 로컬 확정 |
| PR | 리포트 본문의 PR URL (`https://github.com/.../pull/N`) | 로컬 확정 |
| CI대기 | PR URL 있고 `status/ci/<date>.jsonl` 매칭 無 | 로컬 예측 (`predicted=true`) |
| CI실행 | `status/ci/<date>.jsonl` 의 `started_at`·`completed_at` 미설정 | 로컬 확정 |
| CI결과 | `status/ci/<date>.jsonl` 의 `completed_at < 15 분` | 로컬 확정 |
| 리뷰 | `r0/R0-*-report.md` mtime < 2h · 본문에서 대상 ID 추출 | 로컬 확정 |
| 머지 | `status/pipeline/<ID>.jsonl` 의 `merged` 이벤트 (R8 이후 생성) | 로컬 확정 |

> **범위 제한**: ID 의 MMDD 날짜 코드가 "오늘/어제" 가 아니면 칸반에서 제외. 예전 리포트 적체 방지.

### 색 임계 · 상태 심볼

- 녹 `●` : 정상
- 노 `▲` : 느림 (임계 ≥ 노)
- 빨 `■` : 비정상 (임계 ≥ 빨)

| 칸 | 노▲ 임계분 | 빨■ 임계분 |
|---|---|---|
| 큐 | 2 | 5 |
| 허브작업 | 28 | 40 (프롬프트 상한×70%/100% — 상한이 다르면 조정) |
| 리포트 | 3 | 5 |
| PR | 10 | 15 |
| CI대기 | 5 | 10 |
| CI실행 | 10 | 20 |
| CI결과 | 5 | 10 |
| 리뷰 | 28 | 40 |
| 머지 | 10 | 20 |

### GitHub 호출 예산

이번 라운드(M1-1124-P)는 **로컬 전용** · GitHub 조회 호출은 하지 않는다. 호출 예산 표시줄은 이상 감지가 트리거 됐을 때를 대비해 만들어 두었다 (`0/12 (최근 N분)`).

이상 감지 목록 (하단 상태 줄에 anomaly 로 쌓임):
- 각 칸이 빨 임계 넘김 (`<column>_overdue`)
- `ci_pending` 5 분 초과 (`ci_missing_start`)

### 터미널 폭 분기

- `cols ≥ 60` : 가로 레이아웃 (5열 + 4열)
- `cols < 60` : 세로 쌓기

### Kyu 22:50 반영 (M1-1124-P §4)

- BUSY 는 "무엇인지" 항상 표시 (허브작업 카드에 ID + 제목 함께). 모르면 "무엇인지 아직 모름" 로 표기.
- 대기 0 건 줄은 숨김 (empty column 자체는 `(비어있음)` placeholder).
- 성공률은 "취소·건너뜀 제외" + 실패 건수 병기 (`recomputeSuccessRate`).
- "마지막 완료 CI" 는 이상일 때만 경보 (v2 에서는 ci_result 칸으로 이동).

### v1.4 유지/버린 항목 (M2-1124-R §6)

유지: 버전 표시 · `r`/`q` 키 · 3 초 로컬 갱신 · 클라우드 한도 · err_tail 허용 목록 · rate_limit 모니터링 · 허브 대기 큐.

버림: GitHub 30 초 주기 조회 → 이상 감지 트리거 · 브랜치명에서 ID 추측 → pipeline.jsonl 이벤트 (R8 이후) · prPromptCache.

---

---

## v1.6 — 기계 3칸(MBP·iMAC·클라우드) · 평균대기 · 차분 갱신 (M2-1126-A)

### 기계 칼럼 레이아웃

CI 큐 섹션의 각 풀 행 아래에 항상 `└` 서브행이 표시된다. 서브행에는 3개 고정폭 칼럼이 있다:

```
─ CI 큐 (SH N · SL N · FH N · FL N) ───────────  MBP M1    iMAC M1   클라우드
  storeport-heavy  [chip1 3분][chip2 13분]  avg2.1분
    └                                             ⠹M0-K 5분  쉼         +2
  storeport-light  —
    └                                             쉼          쉼         쉼
```

| 셀 내용 | 의미 |
|---|---|
| `⠹ <ID> <N>분` | 해당 기계에서 실행 중 (스피너 + promptId + 경과분) |
| `쉼` | 온라인 · 대기 중 (idle) |
| `OFF` (빨간색) | 오프라인 |
| `+N` | 클라우드에서 N개 잡 실행 중 |

칼럼 타이틀(`MBP M1  iMAC M1  클라우드`)은 CI 섹션 헤더 줄 오른쪽에 1회만 표시된다.

### Runner name 분류 규칙

| 패턴 | 기계 종류 |
|---|---|
| `ci-box-*-imac` | iMAC M1 |
| `curiocity-mac-*` or `Youngkyus-MacBook*` | MBP M1 |
| `GitHub Actions *`, `ubuntu-*`, `windows-*`, `macos-*` | 클라우드 |
| 그 외 self-hosted | unknown → 하단 ⚠ 경고 |

### 좁은 화면 모드 (W < 100)

터미널 폭이 100칸 미만이면 **narrow mode** 가 활성화된다:

- `└` 서브행에 MBP M1 + iMAC M1 칼럼만 표시 (클라우드 칼럼 생략)
- CI 섹션 헤더 괄호 안에 `+N클라우드` 로 클라우드 대기 수 표시
- 헤더 오른쪽 칼럼 타이틀: `MBP M1  iMAC M1` (클라우드 없음)

### 차분 렌더 (REQ 6)

첫 렌더에서만 `\x1b[2J\x1b[H]` 로 전체 클리어, 이후 갱신은 변경된 줄만 커서 이동으로 갱신한다. 스피너는 별도 120ms 타이머로만 업데이트해 3초 데이터 갱신과 독립적으로 동작한다.

### 오늘 처리 행

CI 섹션 하단에 오늘 처리 통계 행이 표시된다:

```
오늘 처리: MAC N건 avgX.Xmin · 클라우드 N건 avgXmin $X.XX
```

`allJson.ci.data.today` 의 `mac-heavy` + `mac-light` 를 합산해 MAC 처리량으로 표시.

### 버전 이력

| 버전 | 티켓 | 주요 변경 |
|---|---|---|
| 1.0 | M1-1123-K | 최초 |
| 1.1 | M2-1124-A | err_tail 허용 목록 |
| 1.2 | M2-1124-C~F | BUSY 잡 상세 · 허브 큐 |
| 1.3 | M2-1124-H+I | 카운트다운 · 버전 표시 |
| 1.4 | M2-1124-K | 큐 diff 알림 |
| 1.5 | M2-1125-S | 스피너 · 오늘 통계 |
| 1.6 | M2-1126-A | 기계 3칸(MBP·iMAC·클라우드) · 평균대기 · 차분 갱신 |
| **v1.7** | M2-1126-B | CI 풀 행·허브 행 오른쪽 끝 `대기avgXm` · 오늘 처리 MBP/iMAC 분리 · ID 잘림 수정 (MCOL_W 12→14 · `m` 단위) |

---

## 새 리포 추가하는 법

`status/runner-config.json` 의 `ci_watch.search_repos` 에 `"Owner/repo-name"` 형식으로 추가한다.
CI 가 없는 리포(예: relay, 방법론 리포)는 `ci_watch.no_ci_repos` 에 짧은 이름(`repo-name` 만)을 추가해 조용히 건너뛰게 한다.
미등록 리포(둘 다 없음)가 감지되면 ci-watch 화면에서 노란 `└ 미등록 리포` 경고 + 하단 주의 구역에 1줄이 표시된다.

## 배포

`scripts/hub-runner-install.sh` 가 다음을 심링크로 깐다:

- `~/.hub-runner/bin/ci-watch.mjs` → `<repo>/scripts/ci-watch.mjs`
- `~/.hub-runner/bin/ci-watch-v2.mjs` → `<repo>/scripts/ci-watch-v2.mjs`
- `~/.hub-runner/bin/ci-watch.sh`     — 래퍼 (이 안에 `--v2` 분기)

PR 머지 후 Kyu 맥에서 추가 설치 단계 없이 `ci-watch.sh --v2` 로 뜬다. 다만 배포본은 심링크이므로 **최초 1회** `~/.hub-runner/bin/` 에 `ci-watch-v2.mjs` 심링크가 있어야 한다. 심링크가 없다면:

```bash
~/projects/curiocity-relay/scripts/hub-runner-install.sh
```

실행하면 양쪽(v1.4 + v2.0) 심링크가 정렬되고 래퍼 스크립트도 새로 깔린다.
