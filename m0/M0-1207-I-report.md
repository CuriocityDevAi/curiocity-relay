M0-1207-I · PR #207 · save/load ✓ · bump v1 보관 ✓ · 엔드포인트 3개 ✓ · 테스트 12/12

## 구현 내용

### channel.mjs
- `saveExpected({pathId, expected})`: `paths/<id>/expected.json` 커밋+push. 이미지 확장자 거부·200KB 가드 적용. push 실패 시 로컬 커밋 보존(대기열 재사용 패턴).
- `loadExpected(pathId)`: 동기 읽기, 없으면 null 반환.
- `bumpExpected(pathId, next)`: 기존 `expected.v<n>.json` 보관(덮어쓰기 금지) → `version+1` 저장 → `approvals.jsonl` 에 `{"type":"expected_bump","from":n,"to":n+1,"at":…}` 1줄 추가 → 커밋+push.

### serve.mjs
- `POST /sim/approvals` body `expectedValues` 수신 → `channelSaveExpected` 호출, 응답에 `expected_saved` 추가.
- `GET /sim/expected/:pathId` → `loadExpected` 결과 반환. 없으면 404.
- `POST /sim/expected/:pathId/bump` → `bumpExpected` 호출. Kyu 클릭 전용.

### 테스트 (channel-expected.test.mjs)
- saveExpected + loadExpected: 5개 (pushed·파일 존재·version 확인·null 반환·원격 push)
- bumpExpected: 5개 (pushed·v1 보관·version=2·approvals 1줄·2번 bump v2 보관)
- absent 항목: 1개 (assert_type:"absent" 저장·로드 왕복)
- push 실패 로컬 보존: 1개

```
tests 12  pass 12  fail 0
```

기존 channel 테스트 회귀 없음 (20/20 pass).

## 커밋

f705cd81c feat(sim): M0-1207-I — expected.json 저장·조회·버전(R1)

## PR

https://github.com/CuriocityDevAi/curiocity-relay/pull/207
