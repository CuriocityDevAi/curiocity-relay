M0-1219-DE · relay #413 APPROVE · blocker 0 nit 2 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head d877b0a8207b303520201692734753887c2b3e42

**쉬운 말 결론**
1. 정말 되나: 설계심 설정 두 곳(Wing 단독 · 가게 한 벌)이 모두 영어로 바뀌었습니다. 화면을 직접 띄워 보지는 않았고, 영어로 뜬 화면은 작성자 보고입니다.
2. 전과 똑같은가: 바뀐 설정은 언어 한 값뿐입니다. 가게 이름과 상품 자료는 그대로이고 기존 시험 851개가 모두 통과했습니다.
3. 머지해도 되나: 됩니다. 먼저 필요하던 storeport #756 은 이미 머지됐습니다. 머지 뒤 새 설정이 Air 에 내려온 다음 설계심을 껐다 켜야 폰에서 보입니다.

**Kyu 확인 항목**: 설계심 — 다시 켠 뒤 폰에서 Wing 을 처음 열면 화면 글과 상품 이름이 영어인지. 전에 언어를 직접 고른 폰은 고른 언어가 유지됩니다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/curiocity-relay/pull/413#pullrequestreview-6490212500
- 올리기 전에 리포 `CuriocityDevAi/curiocity-relay` 와 번호 413 을 확인했고, 올린 뒤 주소가 `curiocity-relay/pull/413` 인 것도 확인했습니다. 같은 계정이라 COMMENT 리뷰이고 첫 줄이 `판정: APPROVE` 입니다.

## 확인한 것
| 명령 · 확인 | 결과 |
| --- | --- |
| 두 boot.json 을 `jq -S` 로 main 쪽과 비교 | 각각 `WING_DEFAULT_LOCALE` `id-ID` → `en-US` 한 값만 다름 |
| `git grep -nIE 'id-ID\|DEFAULT_LOCALE' -- sim scripts .github` | 남은 `id-ID` 는 인니어 상품 번역 넣기 · 그 확인과 시험 · 시각과 돈 표기뿐. 모두 의도된 것 |
| `git diff` 로 `seed/` · `fixtures/` · 가게 이름 비교 | 변경 0 (`Toko Uji` · `Soopsok Sweets`) |
| 걷기가 쓰는 이름을 storeport main 에서 찾음 | `nav-menu-button` · `shop-menu` · `language-id` · "To be confirmed" 있음 |
| `cd sim && npm run test:unit` | exit 0 · 851/851 · 실패 0 |
| `bash scripts/sim-charter-check.sh --mode report` | exit 0 · 합계 36 · `sim/core` 와 `scripts` 변경 0 이라 늘지 않음 |
| PR CI | charter · sim-unit · dup-gate 초록 · sim-e2e 건너뜀 |

이 리뷰에서 진짜 AI · 결제 · 메시지 호출은 0 이고, PR 변경에도 그런 호출이 새로 들어가지 않았습니다. GitHub 조회와 리뷰 올리기만 했습니다.

## nit
1. 걷기의 첫 화면 확인이 "상품 이름이 하나 있다" 로 약해져 첫 화면 상품 이름의 언어는 보지 않습니다. 상품 목록에서는 이름을 봅니다.
2. `sim-unit-floor.txt` 838 → 851 (CI 권고 · 이 PR 이전부터의 차이).

## 미검증
- 걷기 8/8 과 one-shop 화면: 작성자 보고이며 다시 돌리지 않았습니다.
- one-shop 을 POS 까지 붙인 전체 화면과 걷기 5개: 작성자도 못 돌렸습니다.
- Air 설치본: 건드리지 않는 조건이라 보지 않았습니다.

## 범용 5항
1 ~ 4 해당 없음(채널 쓰기 · 화면 · 레인 · 단계 사진 코드 변경 0). 5 통과(헌장 합계 36 · 코어 변경 0).

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0)

코드 수정 · push 없음. 리뷰용으로 만든 워크트리는 지웠습니다.
