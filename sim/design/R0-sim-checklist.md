# R0 설계심 리뷰 체크리스트 (헌장 v0.2 조항)

> 출처: `specs/sim-platform-charter.md` v0.2 · 계획서 `plans/sim-platform-20261201.md` §6.2 초안
> 갱신: 2026-12-01 · M0-1201-J

R0 가 설계심 관련 PR 을 리뷰할 때 이 목록의 모든 항목을 확인한다.
위반이 하나라도 있으면 수정 요청. 모든 항목 ✅ 여야 Approve.

---

## A. 경계

- [ ] **A1**: 가짜 서버 신설·확장 없음. `sim/apps/*/server/` 가 추가되지 않았거나, 추가됐다면 `boot.cmd` 가 sim/apps 외부(진짜 서버)를 가리킴.
- [ ] **A2**: 가짜로 바꾼 것이 있다면 "바깥 세계"(시계·결제사·EDC·외부 API)에 한정. 앱 내부 서버 로직 모킹 없음.
- [ ] **A3**: 앱 코드 변경 없거나, (a) 바깥 세계 주입점 또는 (b) 표준 관찰 표지(`data-testid` 등)에 한정. "설계심 꺼짐 시 운영 거동 동일" 테스트 포함.
- [ ] **A4**: `sim/core/**` 에 앱 이름·API 경로·업무 용어 추가 없음. `scripts/sim-naming-check.sh` 통과.
- [ ] **A5**: `sim/apps/*/` 에 실행 코드(`*.js`, `*.mjs`, `*.ts`, `*.sh` 등) 추가 없음. `scripts/sim-adapter-check.sh` 통과.
- [ ] **A6**: 코어에 앱 수·화면 수 가정(`APP_IDS`, 고정 frame 폭 등) 없음.
- [ ] **A7**: 화면 없는 레인(WhatsApp·백그라운드) 호환성 훼손 없음.
- [ ] **A8**: 단독·조합 구성 모두 통과 (해당 시 `sim-parity` 매트릭스).
- [ ] **A9**: 상대 앱 미기동 시 대응 방법이 흐름 명세 `drive_via` 로 선언됨 (해당 시).

---

## B. 명세

- [ ] **B1**: 흐름 정본 = `flow/*.yaml` 하나. `model/machine.{js,mjs,ts}` 가 있다면 첫 줄에 `AUTO-GENERATED` 표지 있음. `scripts/sim-model-check.sh` 통과.
- [ ] **B2**: 매니페스트·명세 스키마(`specs/sim/manifest.schema.json` · `flow.schema.json`) 통과. `scripts/sim-schema-check.sh` 통과.
- [ ] **B3**: 명세에 없는 화면·요청이 발생하면 "명세에 없음" 표시 로직 훼손 없음 (해당 시).
- [ ] **B4**: 명세 변경 시 영향받는 시나리오 목록 출력 훼손 없음 (해당 시).

---

## C. 관찰

- [ ] **C1**: 발자취 판정이 관찰기(proxy·dom_testid)로만. 가짜 서버 상태 추측 없음.
- [ ] **C2**: 관찰 규칙("이 요청 = 이 단계")이 흐름 명세 `observe` 블록에 선언됨 (신규 단계 추가 시).
- [ ] **C3**: 관찰 표지 = `data-testid` 규약 준수. 앱별 맞춤 이벤트 없음.

---

## D. 상태·시간·재현

- [ ] **D1**: 매 실행 깨끗 DB + 매니페스트 `seed` 선언.
- [ ] **D2**: 시계 주입 = 매니페스트 `clock` 블록 선언 (신규 앱 추가 시).
- [ ] **D4**: 기동/정리 = `sim-boot.sh` 한 명령 경유 (직접 프로세스 기동 없음).

---

## E. 버전·제안·어긋남

- [ ] **E1**: 기본 띄우기 = 각 앱 main 최신. 버전 배지 훼손 없음.
- [ ] **E2**: 설계심 전용 패치 코드(`proposals/*/server/**` 등) 신설 없음. 제안 = 브랜치.
- [ ] **E3**: 어긋남 감지 CI(`sim-parity.yml`) 훼손 없음 (해당 시).

---

## F. 사람·통로

- [ ] **F2**: 말풍선 → `curiocity-sim-channel` 비공개 채널 경유. relay 직접 쓰기 없음.
- [ ] **F3**: 공개 relay 에 말풍선·화면 데이터 커밋 없음.

---

## G. 품질·회귀

- [ ] **G1**: 보존 목록 36 전부 ✓ (기존 verify 36 + 신규 추가분 모두 통과).
- [ ] **G3**: 견본 앱(`sample-toy`) 모든 구성 통과.

---

## H. 강제 장치

- [ ] **H1 ①~⑤**: `scripts/sim-charter-check.sh --mode enforce` 초록.
- [ ] **H3**: 프롬프트 `원장 대사:` 줄에 헌장 조항 번호(`A4`, `B1` 등) 포함.

---

## 추가: 허브 직접 main push 사고 방지 (2026-12-01 M3-1201-G 사고)

- [ ] 이 PR 은 **허브 세션이 직접 `git push origin main` 한 커밋** 없이, 별도 브랜치 → PR → T0 착지 절차로 올라왔는가?
  - 확인법: `git log --format="%H %ae %s" origin/main..HEAD` 에서 커밋 작성자가 `curiocity.dev.ai@gmail.com` 이고 커밋 메시지에 `착지:` 없이 직접 push 흔적이 있으면 위반.
- [ ] PR 본문에 `processes:` 필드 있음 (`CLAUDE.md §10.4`).
