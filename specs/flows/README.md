# specs/flows — 정답표 & 자동 결과판

## 파일 목록

| 파일 | 설명 |
|------|------|
| `pos-cd-sync.yaml` | 정답표 — 칸(id)별 given/when/expect/status (M2 관리) |
| `pos-cd-sync.coverage.json` | 자동 생성 — 칸별 테스트 통과/실패/없음 (커밋 금지 아님) |
| `pos-cd-sync.md` | 사람용 설명 문서 |
| 시제품 (아티팩트) | https://claude.ai/artifact/5d7Ubqftu5wXsrqSCioYvA — 정답표 v1.1 35칸으로 그린 동작 모델 · Kyu 칸별 판정(맞아/다르게+메모)이 아티팩트 db `decisions/<칸id>` 에 저장 · 오케가 읽어 yaml `kyu_decision` 에 반영 · 링크 고정, 정답표가 바뀌면 새 판으로 갱신(R7) |

---

## 테스트 태그 규약

테스트 이름(title)에 `[칸-ID]` 를 포함시킨다.

```
// vitest / jest
it('[PAY-PHONE-WAIT-01] phone_entry_state=waiting → waiting', () => { ... })

// Playwright
test('[PAY-PHONE-WAIT-01] Ask phone → CD keypad shows waiting', async ({ page }) => { ... })
```

- 칸 ID 는 `pos-cd-sync.yaml` 의 `entries[*].id` 와 정확히 일치해야 한다.
- 한 테스트에 여러 칸 ID 를 붙여도 된다: `[PAY-PHONE-TYPE-01][PAY-PHONE-WAIT-01] ...`
- 테스트 **동작·로직은 절대 바꾸지 않는다** — 이름(태그)만 추가.
- 적용 저장소: agilo-medusa-pos-fork(vitest), storeport(jest), pos-m1(Playwright).

---

## 수집기 실행 방법

```bash
# 1. vitest JSON 결과 파일 생성 (pos-m1 / agilo-medusa-pos-fork)
npx vitest run --reporter=json --outputFile=vitest-report.json

# 2. 수집기 실행 (relay 루트 기준)
node scripts/spec-coverage/collect.mjs \
  --spec specs/flows/pos-cd-sync.yaml \
  --results path/to/vitest-report.json [path/to/playwright-report.json] \
  --out specs/flows/pos-cd-sync.coverage.json
```

출력:
- `specs/flows/pos-cd-sync.coverage.json` — 칸 id → `{result: pass|fail|none, tests:[...]}` JSON
- **stdout** — 사람용 마크다운 표 (칸 id · when · 결과 · verify · 테스트 수)

---

## 결과 해석

| 기호 | 의미 |
|------|------|
| ✅ pass | 태그된 테스트가 1개 이상 · 전부 통과 |
| ❌ fail | 태그된 테스트 중 1개 이상 실패 |
| ⬜ none | 아직 태그된 테스트 없음 |

- `verify: 실기 필요` 로 표시된 칸은 `none` 이어도 경고하지 않는다.
- YAML 에 없는 ID 로 태그된 테스트는 경고 목록에 별도 출력된다.

---

## 칸 묶음 발부 흐름

1. 칸 몇 개를 선택 → 테스트 작성 → 이름에 `[칸-ID]` 태그
2. 수집기 실행 → 해당 칸 ✅ 확인
3. `pos-cd-sync.coverage.json` 커밋 → relay PR 로 결과 공유
