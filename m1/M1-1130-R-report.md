정답표 결과판 장치 · relay PR #99(머지됨) · fork PR #324(CI 대기) · 데모 칸 3개 pass · 테스트 12/12

## 작업 요약

### relay PR #99 (머지됨)
https://github.com/CuriocityDevAi/curiocity-relay/pull/99

**신규 파일**:
- `scripts/spec-coverage/collect.mjs` — 수집기 본체
- `specs/flows/README.md` — 태그 규약 · 수용법 문서
- `specs/flows/pos-cd-sync.coverage.json` — 데모 실행 결과

### fork PR #324 (CI 대기)
https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/324

**변경 파일**: `__tests__/m1-1124-b-phone-status.test.ts`
- 3개 테스트 이름에 칸 id 태그 추가 (동작 무변경)
  - `[PAY-PHONE-WAIT-01]` phone_entry_state=waiting → waiting
  - `[PAY-PHONE-TYPE-01]` phone_entry_state=typing + partial → typing
  - `[PAY-PHONE-SKIP-01]` phone_entry_state=skipped → skipped

## 데모 실행 결과 (직접 실행 로그)

```
$ npx vitest run --reporter=json --outputFile=/tmp/vitest-report-m1-1130-r.json \
    __tests__/m1-1124-b-phone-status.test.ts
# → 12 tests passed

$ node scripts/spec-coverage/collect.mjs \
    --spec specs/flows/pos-cd-sync.yaml \
    --results /tmp/vitest-report-m1-1130-r.json \
    --out specs/flows/pos-cd-sync.coverage.json

[collect] coverage JSON → specs/flows/pos-cd-sync.coverage.json
# stdout: 35칸 표 출력
# PAY-PHONE-WAIT-01 ✅ pass / PAY-PHONE-TYPE-01 ✅ pass / PAY-PHONE-SKIP-01 ✅ pass
# 요약: 전체 35칸 · ✅ 3 · ❌ 0 · ⬜ 32 (미태그)
```

## 규약 요약

테스트 이름에 `[칸-ID]` 삽입. 동작 불변. 세 저장소(fork vitest · storeport jest · pos-m1 Playwright) 공통 적용.

```js
it('[PAY-PHONE-WAIT-01] phone_entry_state=waiting → waiting', () => { ... })
```

수집기: `node scripts/spec-coverage/collect.mjs --spec <yaml> --results <json...> [--out <json>]`
- 외부 의존 없음 (js-yaml 없이 내장 미니 파서 사용)
- 알 수 없는 ID 태그 → 경고 목록 별도 출력
- `verify: 실기 필요` 칸은 none이어도 경고 없음 (해당 필드 yaml에 추가 시 자동 반영)

## 미검증 항목

- Playwright JSON reporter 파싱: 로컬 환경에서 Playwright 테스트 실행 불가로 미검증. 파서 로직은 공식 Playwright JSON reporter 스펙 기반으로 작성됨.
- storeport jest 형식: jest `testResults[*].testResults[*].fullName` 경로 처리 코드 작성됨, 실행 미검증.

## 다음 허브가 알아야 할 것

- 수집기는 `specs/flows/pos-cd-sync.yaml` 의 `entries[*].id` 를 ID 목록으로 사용하므로 YAML 에 없는 칸에 태그하면 경고만 나오고 오류는 아님.
- 현재 YAML에 `verify` 필드가 없음 — 필드가 추가되면 수집기가 자동으로 인식함.
- 데모 태그 3개는 `classifyPhoneStatus` 순수 로직 단위 테스트이므로 CD 실기와는 무관 (상태 분류만 검증).
- fork PR #324 가 CI 통과 후 머지되면, CI에서 vitest 결과로 수집기를 돌리는 step을 추가하면 커버리지가 자동 갱신됨 (별도 작업).
- relay `scripts/spec-coverage/collect.mjs` 는 node_modules 없이 실행 가능하나, 실행 위치가 relay 루트여야 함 (상대 경로 `--spec specs/flows/...` 기준).
