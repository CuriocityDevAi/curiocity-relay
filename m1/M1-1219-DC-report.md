M1-1219-DC · storeport #759 · blocker 고침

**쉬운 말 결론**
1. 두 줄이나 네 줄짜리 질문을 보낸 뒤 ✕ 로 닫아도 뒤 화면이 움직이지 않는다. 폰(390)과 노트북(1280)의 상품 · 메뉴 화면에서 재서 모두 0px 이었다.
2. 5초 안에 되돌리거나, 닫은 뒤 다시 물어도 그대로다. 이를 재는 새 시험 8건은 옛 코드에서 모두 실패하고, 고친 코드에서 모두 통과한다.
3. 같은 PR(#759)에 올렸고 머지하지 않았다. R0 재검토가 필요하다.

## 알고 있어야 할 것
- 여러 줄을 묻고 닫으면, 다른 화면으로 옮길 때까지 한 줄 질문 칸 아래에 빈 곳(24~72px)이 남는다. 뒤 화면을 안 움직이려고 높이를 고정한 대가다.
- **미검증**: iPhone Safari · 안드로이드 실기. 한글 · 일본어 입력기로 조합 중에 누르는 Esc(코드만 고침).
- 지시서 머리에는 새 가지 `M1-1219-DC`, [REQ]에는 "같은 가지 같은 PR"이라고 적혀 있었다. [REQ]대로 `M1-1219-DB` 가지에 올렸다.
- Wing e2e 전체는 다시 돌리지 않았다. 상담봇 4파일만 돌렸다.
- 리포트 저장 시점의 PR CI: heavy-mac-cd=pass·heavy-mac-pos-shard (1)=pending·heavy-cloud=skipping·heavy-cloud-shard (${{ matrix.shard }})=skipping·changes-filter=pass·check=pass·markers-and-forbidden=pass·route=pass

## 고친 것
- `apps/wing/src/modules/ask/ask.tsx` `AskBox`(686 · 698 · 709 · 713줄): 칸이 떠날 때의 높이를 빈 자리와, 닫은 뒤 돌아온 질문 칸이 함께 지킨다.
- `e2e/ask-layer.spec.ts`: "2줄 질문도 …" · "4줄 질문도 닫기 · 되돌리기 · 다시 묻기에 뒤 화면이 그대로다"(상품 · 메뉴 × 390 · 1280).
- nit 2: 글자 조합 중의 Esc 로는 창을 접지 않는다. nit 3: 위 시험. nit 4: 시드가 만든 케이크 사진을 PR 에서 뺐다. nit 1 은 한 줄로 끝나지 않아 고치지 않았다.

## 고른 것
- 선택지: 손님이 다시 칸을 쓸 때 줄이기 / 높이 고정.
- 채택: **높이 고정**.
- 이유: 줄이는 쪽은 칸을 누르는 순간 뒤 화면이 움직인다.

## 내기 전에
- 되돌리기(5초 안)로 돌아올 때도 위치 그대로인지: 2줄 · 4줄 × 상품 · 메뉴 × 390 · 1280 에서 scrollY · 문서 높이 · 칸 자리 · 아래 요소 top 이 모두 같았다. 되돌리기 줄이 저절로 사라진 뒤에도 같았다. 통과.

## 실측
| 명령 | 결과 |
|---|---|
| `bash e2e/run.sh ask-layer` (고친 코드) | exit 0 · 18 통과 · 2 건너뜀 |
| `playwright test ask-dock ask-box talk-link` | exit 0 · 76 통과 · 6 건너뜀 |
| 새 시험 8건을 옛 `ask.tsx` 로 빌드해 돌림 | exit 1 · 8 실패(닫은 뒤 2줄 24px · 4줄 72px 줄어듦) |
| `npm run check:pr` | exit 0 · PASS 5 / FAIL 0 · 단위 176/176 |
| `git ls-remote origin M1-1219-DB` | `968133be` = 내 HEAD |

- 로그: `/private/tmp/claude-501/s/798378687418/scratchpad/e2e1.log` · `/private/tmp/claude-501/s/798378687418/scratchpad/e2e2.log` · `/private/tmp/claude-501/s/798378687418/scratchpad/e2e3.log` · `/private/tmp/claude-501/s/798378687418/scratchpad/pr.log`(임시 폴더라 지워질 수 있음)
- PR 코멘트: https://github.com/CuriocityDevAi/storeport/pull/759#issuecomment-8026783004
- 진짜 LLM · WhatsApp · 결제 호출 0. 실채널 · 8094/8095 · 러너 폴더 · Air 는 건드리지 않았다. 내가 만든 시험 서버(9339)와 DB 는 끄고 지웠다.

## 다음 일감으로
- 노트북에서 창과 ≡ 메뉴가 함께 열렸을 때 Esc 를 누르면 창만 접히고 메뉴가 남는다(R0 nit 1).
- `/id/checkout` 의 묻기 칸은 보내면 대화 대신 페이지가 새로고침된다. R0 가 찾았고 main 에도 있다(이번에 새로 미룬 것이 아니라 셈에서 뺌).

이연 순증감: **+1** (새로 미룬 것 1 − 끝낸 미룬 것 0)
