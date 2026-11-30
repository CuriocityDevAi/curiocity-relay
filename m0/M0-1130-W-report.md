모델 패치 op 6종 · 제안 빌드 됨 · 쌓기 됨 · 샘플 3건 영향 경로 ①17 ②1 ③17 · 테스트 55/55

# M0-1130-W — 설계심 제안 버전 = 모델 패치 (오케용 도구)

## 요약
Kyu 가 말풍선을 보내면 오케가 "제안 n" 을 만들 때 쓸 **모델 패치 + 제안 빌더** 를 코어에 추가했다.
제안마다 모델을 패치해 새 머신 · 새 경로지도 · 경로별 정답표 · 영향 분석 · 사람이 읽는 summary 를
돌려주는 `buildProposal` 을 넣었고, 쌓기(v1 → v2)는 호출자가 `baseMachine · basePaths` 를
앞 제안 결과로 갈아끼우면 동일 경로로 다뤄진다. CLI 서브커맨드도 추가했다.

## 변경 파일 (코어만 · 어댑터·원본 머신 손 안 댐)
- `sim/core/model/patch.mjs` (신규) — 6종 op · `applyPatch(config, patch) → newConfig` (원본 불변)
- `sim/core/model/proposal.mjs` (신규) — `buildProposal({baseMachine, basePaths, pathStatus, patch, overlays})` · 쌓기는 "앞 제안 결과를 다음 호출의 base 로" 넣기만 하면 됨
- `sim/core/model/cli.mjs` (갱신) — `proposal <appDir> <patch.json>` 서브커맨드. patch.json 은 배열 or `{ patch, pathStatus }`
- `sim/core/model/__tests__/patch.test.js` (신규 · 17 tests)
- `sim/core/model/__tests__/proposal.test.js` (신규 · 5 tests)

## op 목록 (사람이 읽을 수 있는 JSON)
- `setExpect { state, expect:{...} }` — meta.expect 얕게 병합
- `insertState { after:{state,event}, state:{id, meta:{expect, cells, newScreen:true}}, event }` — 기존 전이 하나를 쪼개 새 상태 끼워 넣기 · `newScreen:true` 는 summary 에서 "새 화면 추가" 로 분류
- `removeState { state }` — 상태 + 그 상태 target 전이 전부 삭제 (초기 상태 거부)
- `addTransition { from, event, to }` / `removeTransition { from, event }`
- `setMeta { state, key, value }` — cells · newScreen · note 등 임의 meta
- 실패 메시지는 `patch op #n (<op 요약>) 실패: <사유>` 형식 (어느 op 가 왜 실패했는지 바로 보임)

## 샘플 3건 (MEROS · meros-pos-cd · 200 경로 상한)
- ① **setExpect `phone_entering_partial_tender.pos_chip`** → need=17 · discarded=0 · as-is=183 · summary 1줄 (`기대값 변경 ... pos_chip: ... → ...`)
- ② **insertState `phone_number_review` (after phone_confirming_tender · PHONE_YES · newScreen:true)** → need=0 · discarded=1 · as-is=199 · summary 는 "새 화면 추가" + 전이 변경·추가 2줄
- ③ **②위에 ① 쌓기 (v2 = v1.machine/v1.paths 를 base 로 ①패치 적용)** → need=17 · discarded=0 · as-is=183 · v2.machine 에도 `phone_number_review` 유지됨 (쌓기 확인). 원본 기준 2-op 복합 패치와 머신 config 동일.

> ② 의 discarded=1 은 현재 `paths.json` 에 PHONE_YES 를 포함한 옛 경로가 200 경로 상한 안에서 1 건만 샘플링된 결과 (`totalBeforeLimit`=58,696). greedyCover 배치에 따라 다른 상한 배분에서는 수가 달라질 수 있다.

## 보존
- 기존 테스트 33개 전부 통과 · 경로 id 규칙 (hashId(events)) 유지
- MEROS 원본 머신 · 어댑터 파일 변경 없음 (테스트는 config structuredClone)
- 러너 재시작 없음 · Kyu 폴더 변경 없음
- 코어 소스에 'meros' · 'pos-cd' · 'posCdMachine' 노출 금지 규약 (core.test.js) 통과

## 테스트
- `npx vitest run` → 55/55 통과 (patch 17 · proposal 5 · 기존 33)
- 실행 시간 약 113s (MEROS 경로 열거 탓, 평소와 유사)

## 머지
- `feat(sim-core-model): M0-1130-W — 제안 버전 = 모델 패치 (오케용 도구)` 를 relay main 에 직접 push (SHA `444931263`).

## 다음 허브가 알아야 할 것
- `insertState` 는 "쪼갤 전이가 이미 있어야" 작동 (after.state --after.event--> T 가 있어야 T 앞에 새 상태 끼워 넣음). 새 상태의 나가는 이벤트 이름은 `op.event` 로 자유 지정 (예시들은 분기를 쉽게 하려고 같은 이름을 썼지만 달라도 됨).
- `applyPatch` 는 원자적이지 않다 — 중간 실패 시 그 시점의 일부-변형본과 함께 오류를 던진다. **제안 단위 트랜잭션** 은 `buildProposal` 이 입력 `baseMachine.config` 를 structuredClone 으로 복제한 뒤 패치하므로 원본은 항상 안전.
- 쌓기(v1 → v2)는 두 가지 경로가 **동일 결과** 를 낸다: (가) v1.machine / v1.paths 를 base 로 두 번째 패치만, (나) 원본 머신에 두 패치를 한 번에. 오케는 보여주기 편한 쪽을 쓰면 됨 (summary 는 base 대비 "변경만" 이라 의미가 다르다 — v2.summary 는 ① 1줄만 · 원본 기준은 "새 화면 추가" + "기대값 변경" 2줄).
- `pathStatus` 를 '확인됨' 으로 넘기면 영향받은 경로만 `impact.to === '추가 확인 필요'` 로 분류되고 그 경로의 `expect[pathId]` 정답표에 `pending:true` 플래그가 **changeAtStep 이후 step 에만** 자동으로 붙는다 (CI 가 실패로 세지 않는 pending 신호). pathStatus 를 비우면 모든 경로가 기본 '미확인' 이므로 pending 미부착.
- CLI `proposal` 서브커맨드는 어댑터의 `paths.json` 을 basePaths 로 그대로 쓴다. 기존 `paths.json` 이 모델보다 오래됐으면 즉석에서 재생성하는 백업 로직이 있지만, 아티팩트 저장 전 **오케가 사전에 `node cli.mjs paths <appDir>` 로 paths.json 을 최신화** 하는 편이 결과가 깔끔하다.
- "폐기" 경로 수는 `paths.json` 의 200 경로 상한에 따라 들쭉날쭉할 수 있다 — 샘플 ② 가 discarded=1 로 나온 것도 그 예 (전체 58,696 경로 중 PHONE_YES 포함 1 샘플). 영향 수치는 **greedyCover 샘플 기준** 임을 오케가 UI 에 명시해 두면 좋음.
