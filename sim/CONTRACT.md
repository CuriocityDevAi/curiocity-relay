# 설계심(설계 시뮬레이터) 약속 문서 v2 · 오케 2026-11-30 15:55 WIB

Kyu 결정: `ledger/decision-kyu-simulator-20261130-1357.md` (13:50 · 13:57 · 14:00 · 15:13 · 15:50). 화면 시안: https://claude.ai/artifact/7p5Wr9y6sAoBWoPEQLwyJ2
v1(`sim/pos-cd/CONTRACT.md`)을 대체한다. 바뀐 점 = §1 코어/어댑터 분리 · §5 Shift 선택과 공식 명칭 · §6 화면 크기 조절 · §8 말풍선 저장.

## 0. 무엇인가
설계심은 **코딩 전에** 실제 앱(웹 빌드)을 나란히 띄워 Kyu 가 눌러 보고, 틀린 곳에 말풍선을 달고, 오케가 그 말풍선을 반영한 "제안"을 보여주고, Kyu 가 승인하면 요구사항이 확정되는 도구다. CurioCity 개발 방법론의 중심 도구이며 MEROS(POS·손님 화면) 다음으로 CareAgent · Wing · Todoboss 에도 쓴다. 그래서 **제품과 무관한 코어**와 **제품별 어댑터**를 나눈다.

## 1. 폴더와 주인 (파일 하나 = 주인 하나)
```
sim/
  CONTRACT.md            ← 이 문서 (오케)
  core/                  ← 제품 무관 · 어떤 앱이든 그대로 재사용
    bridge/              (M2) iframe 주입 스크립트: 요청 가로채기 · 동작 기록/재생 · Shift 선택 · 요소 이름 조회
    server/              (M2) 가짜 서버 뼈대 core·router·store·clock (상태 저장·복원 · 가상 시계)
    model/               (M0) 상태 기계 공용 도구: 경로 생성 · 기록 대조(matchTrace) · 경로 id 규칙
    shell/               (오케) 바깥 틀 화면 · 아티팩트 db 연동 · Playwright 대본 내보내기
    build/               (M2) 어댑터 설정을 읽어 dist 조립 · bridge 주입 · sim.zip
  apps/
    meros-pos-cd/        ← 첫 어댑터
      sim.config.json    (M2) 앱 목록 · 빌드 명령 · 기본 크기·크기 목록 · seed · model 경로
      server/pos/        (M1) /admin/* 처리기
      server/cd/         (M2) /customer-display/* 처리기 + 스냅샷 도우미
      seed/              (M1) 테스트 데이터
      model/             (M0) POS↔CD 상태 기계 · EVENTS.md · paths.json
      names/             (M1·M2 각자 앱) 컴포넌트 공식 명칭표 (§5)
```
- 기존 `sim/pos-cd/model/` 은 M0 가 `sim/apps/meros-pos-cd/model/`(제품 것)과 `sim/core/model/`(공용 도구)로 나눠 옮긴다.
- 새 제품 = `sim/apps/<제품>/` 하나를 추가하는 것. 코어를 제품에 맞춰 고치지 않는다(필요하면 코어에 일반 기능으로 넣는다).
- 남의 폴더 파일은 고치지 않는다. 필요하면 리포트 `## 다음 허브가 알아야 할 것` 에 적는다.

### sim.config.json 모양
```json
{ "id": "meros-pos-cd", "title": "MEROS · POS ↔ 손님 화면",
  "apps": [
    { "id": "pos", "label": "POS", "dist": "pos", "build": "build/pos.sh",
      "size": { "w": 1194, "h": 834 }, "presets": [ { "name": "iPad 11 가로", "w": 1194, "h": 834 }, { "name": "iPad 10.2 가로", "w": 1080, "h": 810 } ] },
    { "id": "cd", "label": "손님 화면", "dist": "cd", "build": "build/cd.sh",
      "size": { "w": 800, "h": 1280 }, "presets": [ { "name": "태블릿 세로", "w": 800, "h": 1280 } ] } ],
  "intercept": ["/admin/", "/customer-display/", "/store/", "/auth/"],
  "seed": "seed/default.json", "model": "model/machine.js", "spec": "specs/flows/pos-cd-sync.yaml" }
```
(실제 기본 크기는 M2 가 실제 기기·앱 설정에서 확인해 고친다.)

## 2. 첫 범위 (Kyu 승인 15:13)
1. 기본 판매: Sell → 상품 담기 → Checkout → 현금 결제 → 결제 완료·영수증 → Hand over → 다음 손님 (CD 장바구니 미러 포함)
2. 번호 입력: POS "손님 화면에 번호 묻기" → CD 키패드 → 입력 / No thanks / 시간 초과
3. QRIS: 대기 → 결제됨 (취소 포함)
빼는 것: 환불 · Orders 목록 · 영업 시작/마감(시작 시 자동 open) · X/Z 리포트.

## 3. 실제 앱과 똑같아야 한다 (Kyu 15:50)
상단 앱 화면은 **실제 웹 빌드 그대로**다. 손으로 따라 그린 화면은 쓰지 않는다(소통 오류의 원인). 빌드가 안 되는 화면이 생기면 막힘으로 보고하고 오케가 Kyu 에게 알린다.

## 4. bridge ↔ 바깥 틀 메시지 (postMessage · 같은 출처)
- 요청: `{type:'sim:req', id, app, method, path, query, headers, body}` → 응답 `{type:'sim:res', id, status, body, headers}` (config.intercept 경로만)
- 동작 기록: `{type:'sim:ui', app, kind:'click'|'input'|'key', selector, testid, name, value, screen, t}`
- 재생: `{type:'sim:do', action}` → `{type:'sim:done', ok, error?}` · 안정 신호 `{type:'sim:idle', app}` (요청 0개 + 300ms 변화 없음)
- selector 우선순위: `[data-testid]` → role+보이는 글자 → CSS 경로

## 5. Shift 선택과 공식 명칭 (Kyu 15:50)
- 그냥 클릭 = 실제 조작. **Shift + 클릭** = 말풍선 대상 선택(그 클릭은 앱에 전달하지 않음 · 다시 Shift+클릭하면 해제 · 여러 개 누적). **Shift + 드래그** = 사각형 영역 안 요소 전부 선택. Esc = 전체 해제. 선택한 요소는 노란 테두리.
- 선택 단위 = 가장 가까운 `data-testid` 를 가진 조상 요소. 없으면 role 있는 요소 → 글자 블록.
- bridge → 바깥 틀: `{type:'sim:select', app, items:[{testid, name, rect, text}]}` (rect = iframe 기준 좌표)
- **공식 명칭표** `apps/<제품>/names/<app>.json`: `{ "<testid>": { "ko": "손님 번호 칩", "code": "CustomerStatusChip", "screen": "POS · 장바구니", "spec": "화면 명세서 항목 ID" } }`. 출처 = 화면 명세서(docs) + 코드의 testID. 하나만 선택하면 바깥 틀이 이 이름을 보여준다.
- 그래서 앱 코드에 testID 가 없는 요소는 이름을 못 붙인다 → 각 앱 담당 허브가 "testID 없는 주요 요소 목록"을 리포트하고, testID 추가는 제품 PR(별도 라운드)로 한다. 그동안은 role+글자로 임시 이름(`<button> 현금`)을 쓴다.

## 6. 화면 크기 조절 (Kyu 15:51)
- 각 앱 iframe 틀의 오른쪽·아래·모서리 손잡이를 끌어 가로·세로 크기를 바꾼다. 크기 목록(presets) 드롭다운 · 현재 크기 숫자 표시 · 앱 사이 경계도 끌기.
- 실제 빌드가 반응형으로 다시 배치된다. 크기는 기록(§7)의 각 단계에 `viewport:{pos:{w,h}, cd:{w,h}}` 로 남는다(같은 화면을 재현하려면 크기도 같아야 함).

## 7. 가짜 서버 · 모델 이벤트 · 기록 형식
v1 §4~§6 그대로(경로만 §1 새 폴더로). 요점:
- `createServer({seed, clock, routes}) → {handle, getState, setState, onEvent, clock}` · 처리기 `routes = {'METHOD /path/:p': (ctx) => ({status, body})}` · `ctx = {params, query, body, headers, store, now(), emit()}` · 시간은 `ctx.now()` 만.
- 스냅샷 도우미 4개 이름 고정: `upsertActiveSnapshot` · `getActiveSnapshot` · `setCustomerFlow` · `releaseCd` (apps/meros-pos-cd/server/cd/snapshots.js · M2).
- 모델 이벤트 이름 정본 = `apps/meros-pos-cd/model/EVENTS.md` (M0-1130-S 에서 30개 확정).
- 기록: `{version:1, id, app:"meros-pos-cd", seed, steps:[{n, app, kind, selector, testid, name, value, screen, viewport, modelEvents, modelState, values, serverState}]}` · 단계 이동 = 서버 상태 복원 + iframe 새로고침 + 그 단계까지 빠른 재생.

## 8. 경로 · 말풍선 · 승인 저장 (아티팩트 db · 오케)
- 경로 상태: 미확인 / 걸어 봄(자유 기록이 matchTrace 로 일치) / 확인됨(Kyu 승인). 확인됨 경로는 기록 전체(입력값 포함)를 보관 → 단계를 누르면 그 데이터로 이동.
- 경로 지도는 처음엔 목록, 경로를 고르면 드롭다운 한 줄로 접힌다(단계 기록이 앱 화면 바로 아래로 올라옴 · 한 화면에 보이게).
- 말풍선 `bubbles/<id>` = `{app:"meros-pos-cd", pathId, runId, step, targets:[{app, testid, name, rect}], text, at}` · 앱 화면 위에 번호 핀으로 표시 · [말풍선 ON/OFF].
- 오케 정리 `summaries/<pathId>-<step>` = Kyu 원문을 요구 문장으로 정리 + 바뀐 점(전/후) + 영향 칸 · 단계 카드 아래에 보여줌. 제안 보기("제안")는 이 정리를 반영한 화면.
- 승인 `approvals/<pathId>` = Kyu 승인 기록 → 오케가 설계서·테스트 케이스·Playwright 대본 갱신 → 그 뒤에만 코딩 프롬프트 발부.

## 9. 공통 금지
relay 는 공개 저장소 — `dist/` · `vendor/` · storeport·fork 소스 사본 커밋 금지. 8081·8082 포트 금지(시험 8093~8099). Kyu 폴더(`~/projects/agilo-fork-test` · `~/projects/storeport` · `~/projects/kyu-display`) 변경 금지 — 빌드는 `~/curiocity-live/<ID>` 워크트리. 운영 서버·DB 접근 금지.
