M2-1219-BM · storeport #690 APPROVE · blocker 0 nit 2 · 본 head 886b99a1a7c9534023856f37dd730d763c285bb8

## 쉬운 말 결론
1. 정말 되나: 된다. 내린 상품 · 없는 주소는 404, 있는 상품은 200 이다. 상품 서버가 오류로 답하거나 끊기면 404 가 아니라 500 이다. 직접 빌드해서 띄워 확인했다.
2. 전과 똑같은가 · 안전한가: 깃발 그림을 바깥에서 받는 코드는 빌드 결과물에 0곳이다. 주문 목록의 픽업 칸에는 날짜 · 시간 · 매장 · 취소 여부만 나가고, 손님 이름이나 전화는 더 보이지 않는다. 기존 시험은 약해지지 않았고 오히려 더 세졌다.
3. 머지해도 되나: 된다. CI 9개 모두 초록이고 main 과 충돌이 없다(CLEAN). nit 2개는 다음에 해도 된다.

Kyu 확인 항목: 없음.

## PR 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/690#pullrequestreview-6432259980 (`storeport/pull/690` 맞음 · 리포와 PR 번호는 올리기 전과 후에 확인)
- 같은 계정이라 APPROVE 가 막혔다("Can not approve your own pull request"). 그래서 COMMENT 리뷰로 올렸고 첫 줄이 `판정: APPROVE` 다. commit_id = 886b99a1.
- head: 시작할 때와 올리기 직전 둘 다 886b99a1a7c9534023856f37dd730d763c285bb8 · 바뀌지 않음.

## 본 것 (REQ 3개)
1. 내린 상품 · 있는 상품 · 이상한 주소 · 서버가 멈출 때: `products/[handle]/page.tsx` 는 `notFound()` 를 사진 계산 앞으로 옮긴 2줄이 전부다. 서버 오류는 `listProducts` 에서 throw 되므로 404 로 바뀌지 않는다. 실측 표는 아래에 있다.
2. 바깥 그림 0: `react-country-flag` 의 import 와 사용을 language-select · country-select 에서 모두 뺐다. main 과 합친 나무(a948b2cd)에서도 `apps/wing` 의 코드에 남은 곳은 0이다(package.json 의 의존성 줄만 남음).
3. 픽업 칸 마스킹: `pickupOf` 는 metadata 의 `pickup_date` · `pickup_window` · `stock_location_id` 만 읽는다. 응답에는 date · window · store(매장 이름) · canceled 넷만 나간다. 통합 시험은 주문에 이름 · 전화(`Siti Rahayu` · 원래 번호)를 넣고 줄 JSON 전체에 그것이 없는지 본다. CI 의 heavy-cloud-shard 로그에서 `PASS integration-tests/pos/orders-list.spec.ts` 와 "손님 칸 마스킹 …" ✓ 를 확인했다.

## 실제로 친 명령 · 종료 코드 · 합계
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `gh pr view 690` · `gh pr checks 690` | 0 | head 886b99a1 · CLEAN · 체크 9개 pass |
| `gh run view --job …` 3개(heavy-cloud · shard 2 · shard 3) 로그 grep | 0 | orders-list 단위 · 통합 PASS · 실패 0 |
| `git merge-tree --write-tree origin/main origin/M1-1219-BG` | 0 | 충돌 없음 (a948b2cd) |
| `pnpm install --offline --frozen-lockfile --ignore-scripts` (새 워크트리 `storeport-wts/M2-1219-BM`, detached 886b99a1) | 0 | — |
| `jest src/api/admin/pos/orders-list` (commerce-core unit) | 0 | 15 통과 |
| `npx next build` (wing · 가짜 서버 주소 · 포트 19460/19461) | 0 | 결과물에 `jsdelivr` 0곳 |
| `next start -p 19461` + `curl` 로 상황별 확인 | — | 아래 표 |

| 상황 | HTTP |
| --- | --- |
| 갓 켠 Wing + 서버 전체 503 | 500 |
| 있는 상품 · `?v_id=var_1` · 틀린 `v_id` · `v_id` 두 개 · `/id` | 200 |
| 없는 상품(`v_id` 있을 때 · 없을 때) · 한글 · 공백 | 404 |
| 깨진 `%zz` | 400 |
| 내린 상품(`v_id` 있을 때 · 없을 때) | 404 · "Halaman tidak ditemukan" 나옴 |
| 상품 서버가 500 · 503 · 404 · 연결 끊김 (각각 `v_id` 있을 때 · 없을 때) | 모두 500 |
| 상품 서버가 답 없이 멈춤 | 8초 안에 답 없음(000) · 404 로 말하지는 않았다 |
| 서버가 돌아온 뒤 | 200 |

- 가짜 서버(`scratchpad/mock.mjs`)는 내 컴퓨터 안에서만 돌았다. 진짜 AI · 결제 · WhatsApp · 바깥 호출 0. 실채널 · 8094/8095 · 러너 폴더 · Air 에는 쓰지 않았다.
- 띄운 서버 2개를 끄고 워크트리도 지웠다(`git worktree remove` 종료 코드 0).

## nit
1. `apps/commerce-core/src/api/admin/pos/orders-list/route.ts:288` 의 `storeNames(...)` 호출이 `try` 밖이다. 매장 이름 조회만 실패해도 목록 전체가 500 이 된다(코드로 읽은 것 · 재현 안 함). 고칠 줄은 `await storeNames(container, [...new Set(pickupStores)]).catch(() => new Map<string, string>())` 이다. 리뷰 본문에 그대로 적었다.
2. 안 쓰는 `react-country-flag` 가 `apps/wing/package.json` 에 남아 있다(PR 본문에도 적혀 있음).

## 미검증
- Wing 브라우저 시험(`admin-sync` · `shell` playwright)은 다시 돌리지 않았다. 작성자 결과만 있다. CI 에는 이 시험이 들어 있지 않다.
- 상품 서버가 8초 넘게 멈출 때 끝에 무엇으로 답하는지 · 실제 아이폰.

## 선택지
- A 브라우저 시험까지 다시 돌리기 · B curl 로 상태 코드만 직접 확인하기.
- 채택 B.
- 이유: blocker 기준이 "있는 상품 404 · 서버 오류를 404 로 말함"이라 HTTP 상태 코드로 판정할 수 있고, 무거운 검사는 새로 걸지 말라는 지시가 있었다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0 · nit 2개는 리뷰에만 적고 원장에는 올리지 않음)
