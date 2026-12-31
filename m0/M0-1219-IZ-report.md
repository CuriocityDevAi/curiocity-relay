M0-1219-IZ · storeport #1051 APPROVE · blocker 0 nit 4 · 본 head 3324b570b1375340cc71c5ed0c628a53d7c14c5b

## 쉬운 말 결론
1. 정말 된다. 로그인하면 바로 내 계정으로 가고, 장바구니 · 결제 · 상품을 보다 로그인하면 하던 화면으로 돌아온다. 가입하다 틀리면 틀린 칸마다 바로 아래에 한꺼번에 말한다.
2. 안전하다. 전에 내 계정에서 되던 것은 하나도 사라지지 않았고, 로그인 뒤 다른 사이트로 보내지지 않는다.
3. 머지해도 된다. 단, 아직 대기 중인 CI 두 개가 초록이 된 뒤에. G-next 에 쌓을 때는 시험 파일 셋을 같이 고쳐야 한다(고칠 줄은 PR 리뷰에 있다).

## Kyu 확인 항목
- Wing: 상품을 보다가 메뉴에서 로그인 → 그 상품으로 돌아오는지, 메뉴의 My account 에서 최근 주문과 줄마다 있는 Edit 을 폰으로 한 번.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1051#pullrequestreview-6576881774 (올린 뒤 `storeport/pull/1051` 과 head 가 맞는지 다시 확인함 · 같은 계정이라 COMMENT 로 올리고 첫 줄에 판정)

## CI (00:23 에 본 것)
- 초록: `check` · `markers-and-forbidden` · `route` · `changes-filter`
- 대기 중: `heavy-mac-cd` · `heavy-mac-pos-shard (1)`. 빨강은 없다.

## nit
1. G-next 와 합치면 `member-walk.spec.ts` 한 곳이 부딪히고, `account-cart.spec.ts` 와 `menu-logout.spec.ts` 가 사라진 "로그인됐다" 화면을 기다린다. 뒤의 둘은 CI 의 기본 걷기에 없어 안 고쳐도 CI 는 모른다.
2. 결제 화면에서 날짜와 시간을 고른 뒤 로그인하면 날짜와 시간은 다시 골라야 한다(매장 · 장바구니 · 이름 · 번호는 있음). 이 PR 이 만든 것은 아니라고 코드로 읽었다. main 을 따로 띄워 보지는 않았다. 비었다고 화면이 말하고 결제가 막혀 있어 틀린 주문은 나가지 않는다.
3. 크기를 고른 상품에서 로그인하면 상품으로는 돌아오지만 고른 크기는 빠진다(코드로만 봄).
4. #1052 의 "지난번에 담은 것을 더했다"는 말은 장바구니를 열어야 보인다(코드로만 봄).

## 돌린 것 (PR + OKE-1226-G-next `57f4ff50` 를 합친 상태 · #1041 과 #1052 포함)
| 명령 | 결과 |
| --- | --- |
| `ci-walks.sh iz-probe member-basics account-cart menu-logout member-walk` | 빨강으로 끝남. `member-basics` 5 · `account-cart` 2 · `member-walk` 2 초록, `menu-logout` 5 초록 1 빨강, `iz-probe` 3 초록 2 빨강 |
| `ci-walks.sh iz-probe menu-logout` | exit 1. `iz-probe` 5 초록, `menu-logout` 5 초록 1 빨강 |
| `ci-walks.sh menu-logout` | exit 0. 6 초록 |
| `pnpm test` (Wing) | exit 0 · 482 pass · 0 fail |
| `next lint` | exit 0 · 오류 0 |
| `tsc --noEmit` | 0 (첫 번은 빌드 전이라 Next 가 만드는 타입 파일이 없어 1개 · 빌드 뒤 0) |

- `iz-probe` 는 직접 쓴 깨뜨리기 시험이다(저장소에 없음). 처음의 빨강 2 는 내 시험이 원래 동작을 잘못 안 것이었다.
- `menu-logout` 의 빨강은 nit 1 의 것이다. `account-cart` 와 `menu-logout` 은 내 폴더에서만 새 동작에 맞춰 고쳤다. 마지막에는 모두 초록이다.
- 진짜 AI · 진짜 결제 · 진짜 메시지 0. 켠 서버와 만든 DB 는 스크립트가 치웠고, 리뷰용 폴더도 지웠다. 코드 수정 · push 0.

## 미검증
- 진짜 아이폰
- 번호(WhatsApp 코드)로 로그인한 뒤 가는 곳
- 합친 상태의 `change-email` · `confirm-email` · `forgot` · `delivery` · `member-cancel` · `ask-bottom` 걷기

이연 순증감: **+3** (새로 미룬 것 3 = nit 2 · 3 · 4 − 끝낸 미룬 것 0)
