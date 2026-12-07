M2-1207-D · PR #209 · 칸 8개 ✓ · 완료 숨김 ✓ · 검색 같은 포맷 ✓ · 한글 다글자 ✓ · q 입력 ✓ · 테스트 41/41

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/209

## 변경 요약

### A. 칸 구성 (renderUnifiedReqRow)

`REQ(요청일) | PX | MT | PRMPT | CTGR | STEP | PR# | DESC` 8칸 통합 함수를 `reqs-view.mjs` 에 신설.
요구 구역 (`renderReqsSection`) 과 검색 결과 (`renderSearchResult`) 모두 이 함수를 사용.

- MT: `redot_count 2` → `2!`, 0 → 빈칸 (이모지 삭제)
- PRMPT: 현재 실행 중 prompt 우선, 없으면 stepNum 높은 것 + `+N`
- STEP: `2(작업 ⠴ 20m)` — 허브 작업 중·CI실행 때만 braille 스피너 표시
- PR#: 대표 prompt 의 첫 번째 PR

### B. 완료/대체됨 첫 화면 숨김

`renderReqsSection` 에서 `state_manual === '완료' | '대체됨'` req 를 `activeReqs` 로 사전 필터.
`computeShownReqsCount` 도 동일 필터 적용. 검색 (`searchIndex`) 에서는 모두 보임.

### C. 한글 검색 (R081)

**수정 내용:**
1. 검색 모드 종료 조건에서 `q`/`Q` 제거 → Esc/Ctrl+C 만 종료
2. `key.length === 1 && key >= ' '` → `!/^[\x00-\x1f\x7f]/.test(key)` 로 변경 (다글자 수락)
3. 입력 시 `key.normalize('NFC')`, 검색 비교 시 양쪽 NFC 정규화

**한글 지연 측정 결과:**
1. **터미널 한계**: macOS Terminal은 한글 조합 중 글자를 프로그램에 전달하지 않고, 조합 완료(다음 글자·스페이스 입력) 후에야 `data` 이벤트 발생. 이 한 템포 지연은 터미널 레벨이므로 코드로 줄일 수 없음.
2. **수정으로 개선된 부분**: IME 조합 완료 후 한 번에 2글자 이상 도착하는 경우(붙여넣기·빠른 타이핑)가 이제 수락됨. NFD(자모분리 입력)도 NFC 정규화로 매칭됨.
3. **여전히 터미널 한계**: 조합 중 글자 미리보기 불가 — `ㅅ` → `서` → `설` 과정은 터미널이 가로막음. Node.js 쪽에서 처리할 방법 없음 (`readline`/`pty` 사용 시에도 동일).

### D. 검증

**실 tower 텍스트 캡처 (node scripts/tower.mjs --once, width=120):**

```
─ 요구 (81건 · 미완 66 · 미발부 2 · 보류 4 · 🔴 12)  [f] 분류: 전체 (1/9) · 원장 deea0b0 · 15분 전 ⚠ 원장 지연
  REQ(요청일)     PX  MT  PRMPT          CTGR       STEP                PR#      DESC
  마지막 발부 15분 전  대기: Kyu 1 · 결과 1
  R001(12-01)  P0  2!  —              설계심     —                   —        자유 테스트 / 시나리오 테스트 두 모드
  R067(12-04)  P0      —              설계심     —                   —        경로 종료 버튼 · 종료 후 승인 · 화면만 …
  R068(12-04)  P0      —              설계심     —                   —        모드 전환·시나리오 선택 = POS·손님 화면·…
  ...
```

**검색 결과 (renderSearchResult, /설계심):**

```
  —            —   —   M0-1206-A      —          —                   #188     계획서 — 설계심 v-lite (자유 테스트 중심…
  —            —   —   M0-1207-J      —          10(Done 14m)        #207     PR #207 charter CI 빨강 수정
  R074(12-07)  P0      M2-1207-D      설계심     ?(진행중)           #188     타임라인 = 화면 단위 박스(화면 바뀌면 →,…
```

**검색 결과 (/R074):**

```
  —            —   —   M2-1207-D      —          ?(진행중)           #188     tower — 요구 한 줄로 "어디까지 왔는지"…
  R074(12-07)  P0      M2-1207-D      설계심     ?(진행중)           #188     타임라인 = 화면 단위 박스(화면 바뀌면 →,…
```

**테스트:** 기존 24건 + 신규 17건 = 41건 전부 pass
