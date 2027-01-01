M2-1219-JS · storeport #1082(base G-next) · one-road 38/38 ✅ (있던 36 + 새 2) · feature-map unmatched [] ✅ · 시험을 느슨하게 함 0 · naming ✅

**쉬운 말 결론**
1. 매장 방송을 쌓은 뒤 빨갛던 확인 둘이 이제 초록입니다. #1082 를 G-next 에 쌓으면 됩니다.
2. 텔레그램으로 나가는 길은 정해진 파일 하나에서만 되게 등록했습니다. 다른 곳에서 텔레그램을 부르면 확인이 빨개집니다.
3. 제품의 동작과 화면은 바뀌지 않았고, 텔레그램은 여전히 꺼져 있습니다.

## 한 일
- `scripts/one-road.test.mjs`: 텔레그램을 부르는 파일 둘을 까닭 · 스위치(`CAREAGENT_LIVE_STAFF_TELEGRAM` · 기본 꺼짐 · 꺼져 있으면 부름 0)와 함께 등록. 등록 목록이 이 시험 파일 안에 있어 이 파일을 고쳤다.
- `docs/feature-map.yaml`: 새 프로세스 `commerce-core.store-inquiry`(매장 방송 · 직원을 기다리는 문의). 표 · 봇의 문 · POS 의 문 · 30일 뒤 지우기가 한 흐름인데 맞는 기존 프로세스가 없었다.
- 계획서: 일감 표 아래에 "PR 을 내기 전에 이 두 명령을 돌린다" 한 줄. 표는 고치지 않았다.

## 선택지
- A: 주소를 모든 앱의 공통 목록에 적기(지금 AI 주소의 꼴) · B: 그 파일에서만 되게 적기
- 채택: B
- 이유: A 는 다른 앱까지 허락하게 되어 시험이 느슨해진다. 그래서 36 이 아니라 38 이다(새 빨강 시험 둘).

## 확인 (모두 종료 코드 0)
| 명령 | 결과 |
| --- | --- |
| `node --test scripts/one-road.test.mjs` | 고치기 전 35/36(종료 1) → 38/38 |
| `node scripts/feature-map-check.mjs --json --diff $(git diff --name-only origin/main HEAD)` | 미분류 14 → `[]` (파일 124) |
| `bash scripts/naming-check.sh` | PASS |
| `.github/scripts/careagent-filter.test.mjs` · `tested-tree.test.mjs` | 6/6 · 38/38 |
| `.github/scripts` 의 `.test.sh` 넷 | 14 · 61 · 36 · 153 모두 통과 |
| `vitest run tests/staff-telegram.test.ts` | 24/24 ("스위치가 꺼져 있으면 부름도 0" 포함) |
| push 뒤 `git ls-remote` | 원격 = 내 HEAD `8194d970` |

- "시험 둘" 이 어느 것인지 적혀 있지 않아 `.github/scripts` 의 시험 여섯을 모두 돌렸다.
- 돌리지 않음(미검증): 타입 검사 · lint(바뀐 패키지가 없다. `.mjs` · `.yaml` · `.md` 만 바뀜) · `check:pr`(일감의 지시) · CI(base 가 G-next 라 무거운 CI 가 붙지 않는다).

## 스스로 깨뜨려 본 것
- one-road 시험을 느슨하게 함: **없음.** 등록하지 않은 상담봇 파일과 Wing 에서 텔레그램을 부르면 빨강(새 시험 둘). 주소 등록을 빼면 다시 빨강.
- 제품의 동작을 바꿈: **없음.** PR 의 파일 셋은 시험 · 지도 · 계획서이고 `apps/` · `packages/` 의 변경은 0.

## 다음 일감으로
- 공통 목록의 AI 주소도 쓰는 파일에서만 되게 좁히기(이번에 만든 `HOST_ONLY_IN` 에 옮기면 된다).
- `docs/feature-map.yaml` 은 이번 변경 전부터 표준 YAML 로 읽히지 않는 줄이 있다(294줄 근처). 지도 확인은 제 읽개를 써서 통과한다.

이연 순증감: **+2** (새로 미룬 것 2 − 끝낸 미룬 것 0)
