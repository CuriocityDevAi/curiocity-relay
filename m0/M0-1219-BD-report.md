M0-1219-BD · storeport #677 CHANGES · blocker 1 nit 3 · 본 head bf1f1109f5e584601832d5d78cb9534fa961f89f

**쉬운 말 결론**
1. 된다. 관리 화면에 등록한 가게 이름이 새 영수증 5종과 Wing 영수증 · 알림 자료에 찍힌다.
2. 안전하다. 나간 영수증은 그대로고, 이름을 못 읽어도 판매 · 출고 · 환불 · 반품 · Void 가 멈추지 않는다.
3. 아직 머지하지 않는다. 새 파일을 등록표(`docs/feature-map.yaml`)에 안 적어서 CI `check` 가 빨강이다. 4줄을 넣으면 풀리고, 코드는 고칠 것이 없다.

**Kyu 확인 항목**: 영수증에 찍힌 가게 이름. 배포 전에 관리 화면 Settings → Store 의 이름이 맞는지, POS 설정의 영수증 머리말에 같은 이름이 또 있지 않은지 본다(있으면 이름이 두 줄 찍힌다).

리뷰: https://github.com/CuriocityDevAi/storeport/pull/677#pullrequestreview-6431102410
(주소가 `storeport/pull/677` 인 것 확인 · 같은 계정이라 COMMENT 리뷰 · 본문 첫 줄 `판정: CHANGES`)

## blocker
`docs/feature-map.yaml` 의 `receipt` 프로세스, `apps/commerce-core/src/modules/receipt/**` 줄 바로 아래에 넣을 것:

```yaml
          - apps/commerce-core/src/lib/store-name.ts
          - apps/commerce-core/src/lib/__tests__/store-name.unit.spec.ts
          - apps/commerce-core/src/api/store/brand/route.ts
          - docs/R0-1219-BP-*.png
```

로컬에서 같은 검사: 넣기 전 exit 1(미분류 7) → 넣은 뒤 exit 0(미분류 0). `check` 는 main 의 필수 검사 목록에는 없다. CLAUDE.md §10-4 가 등록을 필수로 정했고 머지 조건이 CI 초록이라 blocker 로 적었다. 고친 뒤에는 이 줄만 다시 보면 된다.

## REQ 별 결과
| REQ | 결과 |
| --- | --- |
| 1. 새 영수증 5종 · 나간 영수증 | 됨. DB 앞뒤 비교 시험 통과 |
| 2. 이름이 빈칸 · metadata null · Store 줄 없음 · Store 표를 못 읽음 | 네 경우 모두 5종이 나감. 이름은 빈 글자 |
| 3. `/store/brand` 의 칸 | `brand.name` · `brand.short_name` 둘뿐. `?fields=*` 를 붙여도 같음. 로그인은 필요 없고 publishable key 가 없으면 400 |
| 4. 머리말 겹침 | 두 번 찍힌다. 서버가 만든 영수증 자료에 둘 다 있고, POS 앱(`3410d6b`) 프린터 코드로 만들면 이름이 두 줄 나온다 |

## nit
- 이름이 비면 POS 앱이 종이 영수증에 `MEROS` 를 찍는다(앱의 원래 동작). Store 이름을 채워 두면 안 생긴다.
- Store 를 못 읽으면 라우트는 500 이다. 11b 는 404 만이 아니라 모든 실패에서 기본값을 써야 한다.
- DB 를 못 읽는 경우의 통합 시험이 하나 있으면 좋다.

## 돌린 것
| 명령 | 종료 코드 · 합계 |
| --- | --- |
| `bash scripts/it.sh r0-1219-bp` | 0 · 3 통과 |
| `bash scripts/it.sh m1-1219-o` | 0 · 21 통과 |
| `bash scripts/it.sh zz-bd-probe` (리뷰용 임시 시험 · 커밋 안 함 · 지움) | 0 · 5 통과 |
| `jest store-name mint-sale-receipt receipt-snapshot` (단위) | 0 · 20 통과 |
| `node scripts/feature-map-check.mjs --json --diff <바뀐 파일>` | 1 → 4줄 넣으면 0 |
| `bash scripts/naming-check.sh` | PASS |

시험 합계 49 통과 · 실패 0. 진짜 결제 · 메시지 · AI 호출 0. 시험 DB 는 실행마다 새로 만든 임시 DB 이고, 리뷰용 워크트리는 지웠다. PR 가지에 push 하지 않았다.

## 미검증
- CI `heavy-mac-pos`(22:57 WIB 에 아직 대기 중). 머지 전에 초록인지 봐야 한다.
- DB 가 느려져 답이 오래 안 오는 경우 · 실제 서버의 Store 이름과 머리말 · 종이 영수증.
- 나머지 영수증 시험 묶음은 다시 돌리지 않았다(R0 리포트에는 102 통과).

이연 순증감: 0 (새로 미룸 0 · 끝낸 미룸 0)
