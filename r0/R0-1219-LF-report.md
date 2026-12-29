R0-1219-LF · storeport #1000 CHANGES · blocker 1 nit 3 · 본 head b15a6ece0d6c4c492d3cfc4e596b6e735edf3619

**쉬운 말 결론**
1. 정말 되나: 지난번에 막은 2 는 닫혔다. M2 가 더 찾은 4 가운데 3 은 닫혔고, 1 은 주문 종류 6 가운데 1 가지에서 아직 열려 있다.
2. 전과 똑같은가/안전한가: 본인의 주문 · 취소는 시험에서 그대로 되고, 결제 알림과 POS 가 읽는 길의 코드는 바뀌지 않았다. 다만 남은 1 은 본인이 되돌리는 길까지 막아서 바탕보다 나빠졌다.
3. 머지해도 되나: 아직 아니다. 몇 줄짜리 고침을 돌려 보고 리뷰에 적었다. 고친 뒤 그 줄만 좁게 다시 본다.

Kyu 확인 항목: Wing — 지금은 없음(고친 뒤에 본다).

## 오케가 할 것
- M2 에 고침 일감을 하나 준다. "먼저 읽기"는 아래 리뷰다. 고칠 파일은 2 개다.
- 배포 전에 Wing 과 주문 서버의 설정 값 하나가 같은지 본다. 없거나 다르면 **닫히는 쪽**이다: 상담봇이 만든 장바구니만 결제가 안 되고, 보통 장바구니는 그대로 된다.
- 자세한 내용은 storeport PR 에만 있다.

## 리뷰
- 주소: https://github.com/CuriocityDevAi/storeport/pull/1000#pullrequestreview-6540030707
- `storeport/pull/1000` 이 맞다. 올리기 전에 리포 · 번호 · head 를 다시 확인했고, 올린 뒤 주소와 head 를 확인했다.
- 같은 계정이라 COMMENT 리뷰로 올렸다. 본문 첫 줄 `판정: CHANGES`.

## 돌린 것
| 명령 | 결과 |
| --- | --- |
| `bash scripts/it.sh m3-1219-x` | 53 통과 · exit 0 |
| `bash scripts/it.sh m0-1219-ex` | 16 통과 · exit 0 |
| `bash scripts/it.sh m1-1219-hf` | 29 통과 · exit 0 |
| `bash scripts/it.sh m0-1222-a` | 6 통과 · exit 0 |
| `bash scripts/it.sh m1-1219-o-wing` | 45 통과 · exit 0 |
| Wing `npm test` | 432 통과 · exit 0 |
| commerce-core `npx tsc --noEmit` | 오류 0 · exit 0 |
| Wing `npx tsc --noEmit` | 처음 1 오류(exit 2) → 자동으로 생기는 `next-env.d.ts` 를 넣고 오류 0 · exit 0 |
| Wing `npm run lint` | 오류 0 · exit 0 |
| 내 탐침(커밋 안 함) · 이 head / 바탕의 파일 / 고침 | 2 / 2 / 2 개 실행 · 모두 exit 0 |
| 고침을 넣고 관련 통합 시험 5 파일 | 131 통과 · 모두 exit 0 |

- 이 head 의 기존 시험 합계 581 통과 · 실패 0 (통합 149 + 단위 432).
- 탐침은 결과를 적기만 한다. exit 0 은 "막혔다"는 뜻이 아니고, 적힌 값을 읽어 판정했다.
- 맞대어 본 바탕은 main 이 아니라 `OKE-1226-G-next` 다. 지금 바탕(`f572040a`)과는 충돌 없이 합쳐진다. 합친 코드로 시험하지는 않았다.
- 통합 시험은 한 번에 하나만 돌렸다.
- 진짜 AI · 진짜 결제 · 진짜 메시지 0. 바깥으로 나간 것은 GitHub 와 패키지 설치(`pnpm install`)뿐이다.
- **미검증**: 브라우저로 걷기 · POS 화면 · 진짜 폰 · CI(base 가 main 이 아니라 안 돈다). 봇 링크를 같은 기기 · 다른 기기에서 여는 길은 코드와 판정 함수로만 봤다.
- PR 가지에 push 하지 않았다. PR 의 코드도 고치지 않았다. 내가 만든 worktree 는 지웠다.

**이연 순증감**: +1 (새로 미룬 것 1 = nit 3, 전부터 있던 것 − 끝낸 것 0)
