M2-1217-AF · 착지 · relay PR #335 · 설계심 범용화 U2 어댑터 계약 v3 계획서

쉬운 말 결론
1. Wing · Todoboss · CareAgent 를 설계심에 붙이는 새 규칙(v3)을 계획서 + 스키마 초안으로 만들었다 — 레인 종류 웹 · 대화 · 이벤트, 서버 여러 개, 로그인 3가지(localStorage · 쿠키 · 헤더), 앱 여러 개 묶기.
2. 네 앱 + 앱을 잇는 한 길을 견본 6개로 적었고 6/6 통과. 지금 MEROS 설정도 v3 로 옮겨 칸 하나 안 잃고 통과(기계 확인).
3. 코드는 안 고쳤다. Kyu 가 계획서 맨 위 질문 Q1~Q8 에 답하면 U3~ 코딩이 나간다.

## 결과물
- PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/335 (가지 M2-1217-AF · 커밋 b83c2f676 · 머지 안 함)
- 계획서: docs/plans/sim-adapter-contract-v3-20261217.md
- 초안: docs/plans/sim-contract-v3/ — manifest.v3.schema.json · sim.config.v3.schema.json · meros-pos-cd.v3.example.json · wing.example.json · todoboss-web-admin.example.json · todoboss-mobile-web.example.json · careagent.example.json · cross-app.example.json · check.mjs
- 손대지 않음: specs/** · sim/** · scripts/** · .github/** · 러너 폴더

## 실제로 친 명령 · 종료 코드
- git -C ~/projects/curiocity-relay worktree add --detach ~/projects/curiocity-relay-wts/M2-1217-AF origin/main · git switch -c M2-1217-AF → 0
- node docs/plans/sim-contract-v3/check.mjs → 0 (아래 로그)
- grep -n / sed -n 로 계획서의 파일:줄 인용 확인 → 전부 있음(select.mjs:12 는 phoneFor 위 설명 줄 · 함수 13줄 · 범위 안)
- git merge-tree --write-tree origin/main HEAD → 0 (충돌 없음)
- git push -u origin M2-1217-AF → 0 · gh pr create → #335
- gh pr checks 335 --watch → 0 · charter pass · dup-gate pass · sim-unit pass

## 견본 검증 합계
```
ok   JSON 유효 · manifest.v3.schema.json
ok   JSON 유효 · sim.config.v3.schema.json
ok   스키마 enum 에 레인 id(pos · cd) 없음 · enum 28개 확인
ok   견본 통과 · meros-pos-cd.v3.example.json · 레인 2 · TODO(Kyu) 0개
ok   견본 통과 · wing.example.json · 레인 3 · TODO(Kyu) 8개
ok   견본 통과 · todoboss-web-admin.example.json · 레인 2 · TODO(Kyu) 12개
ok   견본 통과 · todoboss-mobile-web.example.json · 레인 2 · TODO(Kyu) 5개
ok   견본 통과 · careagent.example.json · 레인 2 · TODO(Kyu) 13개
ok   견본 통과 · cross-app.example.json · 레인 4(구성) · TODO(Kyu) 3개
ok   이행 · main 의 sim/apps/meros-pos-cd → v3 스키마 통과
ok   이행 · meros 견본 config = main 설정을 옮긴 결과와 칸마다 같음
ok   이행 · meros 견본 manifest.lanes = 옮긴 결과와 같음
ok   이행 · meros 견본 manifest.backends = 옮긴 결과와 같음
ok   이행 · meros 견본 manifest.bootstrap = 옮긴 결과와 같음
ok   이행 · meros 견본 manifest.build_sources = 옮긴 결과와 같음
ok   이행 · boot cmd · ready_signal 이 manifest.yaml 과 같음
ok   이행 · 옛 config 최상위 칸 22개 모두 자리 있음
ok   이행 · main 의 sim/apps/sample-toy → v3 스키마 통과
ok   틀린 견본을 잡음 · chat 레인 bubble 빠짐
ok   틀린 견본을 잡음 · chat 레인에 web 칸
ok   틀린 견본을 잡음 · storage=sessionStorage
ok   틀린 견본을 잡음 · header storage 인데 header 칸 없음
ok   틀린 견본을 잡음 · kind=wa(옛 이름)
ok   틀린 견본을 잡음 · backend 이름 틀림(교차)

합계: 견본 6/6 통과 · 틀린 견본 6개 · 실패 줄 0
EXIT=0
```
합계: 스키마 2/2 JSON 유효 · 견본 6/6 통과 · 이행 2/2(meros-pos-cd · sample-toy) · meros 견본 = 옮긴 결과(config + manifest 4칸 + boot) · 틀린 견본 6/6 잡음 · 스키마 enum 28개에 레인 id 0. TODO(Kyu) 41개(wing 8 · todoboss-admin 12 · todoboss-mobile 5 · careagent 13 · cross-app 3).

## 선택지 · 채택 · 이유
- 파일 역할: A 한 파일 / B 두 파일 · 칸마다 집 하나(채택) / C 세 파일 — 지금 파일 이름을 두고 겹친 칸만 한 집으로 → U3~U6 작음.
- CareAgent: 레인 3개 / 레인 1개 + 참가자 3명(채택) / 짝마다 2개 — 3자 순서가 한 줄에 보여야 판정 쉬움 · views 로 나중에 펼침.
- 검증기: ajv 없음(설치 금지) → check.mjs 안 작은 검증기 + 틀린 견본 6개로 검증기 자체를 확인.

## Kyu 질문 목록 (계획서 0-1절 그대로)
| # | 질문 | 권장안 | 이유 한 줄 |
|---|---|---|---|
| Q1 | **Wing 백엔드**: Wing 이 MEROS 와 **같은 commerce-core 서버를 나눠 쓰나**(설계심에서도 한 서버로 띄움) · 따로 띄우나? | **나눠 씀** — 구성(`backend_from`)으로 한 서버를 두 앱이 씀 | storeport CLAUDE.md 에 "Commerce Core = Anchor/Wing 공유" · 서버를 두 번 띄우면 주문이 이어지지 않음 |
| Q2 | **Wing 가게 화면**: Wing 전용 가게 화면이 있나, commerce-core 관리자 화면(/app)을 쓰나? | 지금은 **commerce-core 관리자**를 가게 레인으로 · Wing 전용이 생기면 URL 한 줄만 바꿈 | 가게 레인 자리는 같고 URL 만 다름 |
| Q3 | **CareAgent 레인 나누기**: 대화 레인 1개 + 참가자 3명 · 레인 3개(손님 · 봇 · 직원 각각)? | **대화 레인 1개 + 참가자 3명**(`threads: per_pair` · `views` 로 한 사람 눈 보기) | 3자 대화의 순서 · 넘김(봇 → 직원)이 한 줄에 보여야 판정이 쉬움 · 나중에 `views` 를 레인으로 펼 수 있음 |
| Q4 | **CareAgent 의도 파악 LLM**: 설계심에서 진짜 LLM 을 부르나 · 정해진 답(가짜)을 주나? | **정해진 답(MSW 가짜 · 레인 밖 세계)** — 재생이 매번 같아야 함 | 헌장 D3 재현 · A2 "가짜는 바깥 세계만"(LLM 은 앱 밖 API) |
| Q5 | **Todoboss 리포 · 기동 한 줄 · 로그인 경로 · 건강 확인 경로**는? (견본 `todoboss-web-admin.example.json` 의 `TODO(Kyu)` 12개 대부분) | U8 시범 일감이 Todoboss 리포를 읽고 채움 — Kyu 는 **리포 접근 허락만** | 값은 코드에서 읽을 수 있음 · Kyu 판단 필요는 접근 허락뿐 |
| Q6 | **Todoboss 모바일 스택**이 정말 웹 내보내기 가능한가(RN/Expo 등)? 아니라면 순수 네이티브 레인(Maestro)을 언제? | 12:32 조건대로 **웹 내보내기만 지원** · `native` 레인은 자리만 예약(코어 "아직 못 띄움") | Kyu 12:32 "조건으로 넣어줘" |
| Q7 | **시계 주입점이 없는 앱**(Todoboss · CareAgent 가 아직 없을 수 있음)은 어떻게? | 그 앱은 `clock.adapter: none` 으로 붙이고 "시간 건너뛰기 단계는 회색"으로 표시 · 주입점 추가는 앱 쪽 별 일감(A3 예외 (a)) | 시계 없이도 붙는 게 먼저 · 주입점은 앱 코드 변경이라 따로 |
| Q8 | **v3 칸 이름 확정**: `lanes[].kind` = `web \| chat \| events \| native` (지금 `wa` · `bg` 는 없앰 · `wa` → `chat` · `bg` → `events`(출처 clock/queue)) | 이대로 | 대화 통로가 WhatsApp 만은 아님(SMS · 웹 채팅) · 배경 작업은 줄로 보면 됨 |

## U3~ 순서 다시 보기 (계획서 9절)
- 진단 순서 그대로. 고친 점 2개: (a) 리포에 yaml 라이브러리가 없어 v3 manifest 는 JSON(manifest.json)도 허용 · U3 은 JSON 먼저 (b) U6(enum 제거)은 U3 과 나란히 가능.
- U9 · U10 · U11 은 새 폴더라 U3~U8 과 안 겹침 → U2 승인 뒤 U3 줄과 U9 줄을 나란히 돌릴 수 있음.

## 미검증
- 견본의 TODO(Kyu) 칸 실제 값(Todoboss · CareAgent 리포를 안 읽음 — 범위 밖).
- 초안 스키마는 자체 작은 검증기로만 확인(ajv 미사용).

## 이연 순증감
- 새로 미룬 것 0 · 이번에 끝낸 미룬 것 1(U2) → 순증감 −1. (U3~U14 는 원래 held · Kyu 승인 대기 · 새로 미룬 것 아님.)
