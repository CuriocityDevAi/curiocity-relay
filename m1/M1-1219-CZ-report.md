M1-1219-CZ · storeport #752 · blocker 고침

**쉬운 말 결론**
1. 카드 · 초 · 토퍼 옵션에 적힌 cm 를 상담봇이 케이크 크기라고 답하지 않는다. 크기 옵션에 적힌 값만 답하고, 없으면 사람에게 넘긴다(4언어).
2. 같은 PR #752 에 올렸다. 로컬 검사는 모두 초록이고, 새 커밋의 CI 는 리포트를 쓸 때 아직 도는 중이었다. R0 재확인이 필요하다.
3. 머지만으로는 폰에서 켜지지 않는다. 설정 두 줄(상품 서버 주소 · 공개 열쇠)과 상품에 적힌 실제 크기가 있어야 한다.

**못 고친 것**: 옵션이 아니라 상품 **설명 글**에 `Message card 10 x 15 cm` 라고 적으면 그 문장이 그대로 크기로 나간다(리뷰 nit 3 과 같은 종류).

- PR: https://github.com/CuriocityDevAi/storeport/pull/752 · 가지 `M1-1219-CY` · head `e99fbc98398280165f75ff1324224a6ce879f7d4`(원격과 같음을 `git ls-remote` 로 확인)
- PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/752#issuecomment-7947885816

## 고친 것
| 무엇 | 파일 |
| --- | --- |
| blocker 1: 이름이 물은 것과 맞는 옵션만 쓴다(리뷰의 고침 그대로) | `apps/careagent-brain/src/product-detail.ts` |
| nit 2: `2 in 1` 을 2인치로 읽지 않는다 | 같은 파일 |
| nit 4: 열쇠가 `pk_` 로 시작하지 않으면 시작할 때 멈춘다 | `apps/careagent-brain/src/product-server.ts` |
| nit 5: 리뷰의 두 상품을 시험으로 | `apps/careagent-brain/tests/product-detail.test.ts` |

남긴 것(PR 본문에 적음): nit 1(흔한 물음 4개를 못 알아들음 → 사람에게) · nit 3(설명 글의 상자 크기 · 버터 무게).

## 내기 전에
- 카드 옵션 cm 가 크기로 답해지지 않는지: **확인**. 손님 글부터 답까지 4언어로 돌렸다. 카드 + `Size: 20 cm` → `20 cm`, `Whole` + 카드 → 사람에게.
- 더 깨뜨려 본 것(`detailOf` 직접 실행): `Card size` · 초 · 토퍼 옵션, 메타데이터 `card_size`, 무게를 물었을 때 `Extra cream: 50 g` → 모두 값 없음. `SIZE` · `Ukuran` 옵션 → 그대로 답함. `Cake size` 옵션 → 값 없음(이름 목록에 없어서 사람에게).

## 실측
| 돌린 것 | 종료 코드 | 결과 |
| --- | --- | --- |
| `npx vitest run tests/product-detail.test.ts` · 고치기 전 | 1 | 새로 넣거나 고친 시험 7 빨강 · 59 통과 |
| `npx vitest run`(상담봇 두뇌 전체) · 고친 뒤 | 0 | 36 파일 · 1911 통과 |
| `pnpm run check:pr`(main 합친 뒤) | 0 | PASS 5 · FAIL 0. 두뇌 1911 · 약속 묶음 410 · 줄 지우기 37/37 빨강 |
| `git push`(push 앞 시험 포함) 2번 | 0 · 0 | 원격 = HEAD |
| `npx vite-node probe.ts`(탐침) | 0 | 위 "더 깨뜨려 본 것" |

진짜 AI · WhatsApp · 결제 호출 0. main 이 1커밋 앞서 있어 가지에 합쳤다(강제 push 없음).

## 미검증
- 새 head 의 CI 결과(쓸 때 pending).
- 진짜 Medusa 서버와 Wing 화면에서 끝까지 누르는 확인.

## 다음 일감으로
- 설명 글에서 크기 · 무게를 읽을 때 카드 · 상자 · 재료 문장 거르기(nit 3).
- 흔한 크기 물음 4개 더 알아듣기(nit 1) · 옵션 이름 `Cake size` 받아들이기.

## 이연 순증감
**+2** (새로 미룬 것 2: nit 1 · nit 3 / 끝낸 미룬 것 0)
