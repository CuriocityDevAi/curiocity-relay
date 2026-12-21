M2-1219-CP · #729 · head 5c1021dd · main 합침 push 됨 · CI 진행 중(끝난 5개 초록 · 맥 2개 안 끝남)

**쉬운 말 결론**
1. 막혀 있던 #729 를 GitHub 에 올렸다. main(#735 새 대화창 · #736 포함)과 충돌 없이 합쳐졌고, PR 도 "머지할 수 있음" 이다.
2. WhatsApp 링크로 Wing 을 열고, 새 대화창에서 묻고 답을 받는 것까지 폰 · 노트북 크기에서 된다(가짜 봇으로 확인).
3. 남은 일은 CI 의 맥 검사 2개(`heavy-mac-cd` 도는 중 · `heavy-mac-pos` 대기)가 초록인지 보고 머지하는 것이다.

## 못 한 것 · 남은 빨강
- **CI 결과를 끝까지 못 봤다.** 00:52(WIB)에 맥 2개가 안 끝나 있었다. 머지 전에 확인해야 한다.
- **R0 승인은 fecde867 기준이다.** 그 뒤 main 합침과 시험 추가(`talk-link.spec.ts` 24줄)가 들어갔다.
- **걷기 시험 1개가 처음에 빨강이었다**(`ask-box.spec.ts:507` 장바구니 · 폰 390 · #735 의 시험). 화면 고장이 아니라 시험 자료 순서 문제다. 시험은 첫 상품을 바로 담는데, 새로 심은 DB 에서는 첫 상품이 옵션을 골라야 하는 Coffee Latte 라 담기 단추가 꺼져 있었다. 내 시험 DB 에서 Cheese Bread 를 맨 앞에 두니 3번 다 통과했다. 시험 파일은 #729 범위 밖이라 안 고쳤다.
- 미검증: 진짜 폰 · WhatsApp 앱 안 브라우저 · 진짜 AI 답. Wing 걷기 전체도 이번에는 안 돌리고 관련 파일 둘만 돌렸다.

## 한 것
- `M2-1219-CK` 에 origin/main(cacdf9d6)을 합쳐 push 했다(force · `--no-verify` 없음). M2-1219-CO 의 로컬 커밋 둘(a7491555 · 01939647)도 같이 올라갔다.
- PR 본문: 부딪힌 파일 표를 넣고, 언어 설명과 `check:pr` 기준 커밋을 지금에 맞췄다. "#726 머지 뒤" 줄은 이미 없었다.

| 부딪힌 파일 | 고른 쪽 |
| --- | --- |
| `apps/wing/README.md` (M2-1219-CO 때 #728 과) | main 의 표(네 언어) + #729 의 "WhatsApp 대화 링크" 한 줄 |
| 이번 합침(#735 · #736 등) | 충돌 없음 |

## 내기 전에
- 링크로 Wing 열고 새 대화창이 같이 뜨는지: **뜬다.** 링크 → [이어가기] → 한국어로 바꿈 → 물음 → 답 → 닫기 → 새로고침, 390 · 1280 둘 다 통과. 폰 스샷도 눈으로 봤다.

## 돌린 것
| 명령 (5c1021dd) | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0 |
| `pnpm --filter wing test` | 0 | 149 통과 · 0 실패 |
| `pnpm --filter wing e2e talk-link.spec.ts ask-box.spec.ts --workers=2` | 1 | 47 통과 · 4 건너뜀 · 1 실패(위 장바구니). `talk-link` 는 32개 모두 통과 |
| 장바구니 시험만 4번 (자료 그대로) | 1 | 4 실패 |
| 장바구니 시험만 3번 (옵션 없는 상품을 앞에 둠) | 0 | 3 통과 |
| `git push origin M2-1219-CK` | 0 | `git ls-remote` = 5c1021dd = 내 HEAD |

- 로그(이 맥의 임시 폴더라 지워질 수 있다): `/private/tmp/claude-501/s/978216237413/scratchpad/check.log` · `/private/tmp/claude-501/s/978216237413/scratchpad/e2e.log` · `/private/tmp/claude-501/s/978216237413/scratchpad/rerun.log` · `/private/tmp/claude-501/s/978216237413/scratchpad/rerun2.log`
- 스샷: `/Users/kyu.lee/curiocity-live/storeport-wts/hub-m2/apps/wing/e2e/.out/shots/phone-390-talk-linked-window.png`
- 진짜 LLM · WhatsApp · 결제 호출 0. 내가 만든 시험 DB 는 지웠고 시험 서버는 껐다.

## 다음 일감으로
- `ask-box.spec.ts` 장바구니 시험이 첫 상품 대신 옵션 없는 상품을 골라 담게 고치기.
- `hub-m2` 워크트리의 `M2-1222-A`(커밋 2개 · e00c343c)가 원격에 없다. 다른 일감 것이라 건드리지 않았고, 워크트리는 그 가지로 돌려 놓았다.

이연 순증감: **0** (새로 미룬 것 1: 장바구니 시험 고치기 − 끝낸 것 1: #729 push 와 PR 본문 갱신)
