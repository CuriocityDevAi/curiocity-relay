M2-1219-EA · storeport #776 APPROVE · blocker 0 nit 3 · 본 head 421d76c886eea5ae01cb4608b39079904c306544

## 쉬운 말 결론
1. 정말 됩니다. DB 가 남은 채 서버만 다시 뜨면 손님 둘의 답이 맞는 창에 한 번씩만 갑니다. Wing 화면 시험도 폰 · 노트북 크기 모두 통과했습니다.
2. 전보다 나빠진 곳은 못 찾았습니다. 통째로 껐다 켠 뒤 옛 번호를 손으로 치면 새 손님에게 가는 구멍은 전부터 있었고, 이 PR 로 넓어지지 않았습니다.
3. 머지해도 됩니다. 🔴 다만 Kyu 가 시험 서버(`serve:admin`)를 직접 껐다 켜면 지금도 다 잊습니다. DB 를 남기는 일감이 따로 있어야 합니다.

**Kyu 확인 항목**: 상담봇 — 시험 서버를 켠 채 Wing 에서 묻고 가짜 직원 폰에서 답장하면 그 손님 창에 가게 말풍선이 하나 뜨는지.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/776#pullrequestreview-6501998802
- 리포 `CuriocityDevAi/storeport` · PR 776 · 올린 뒤 다시 확인함. 같은 계정이라 승인이 막혀 COMMENT 리뷰이고, 본문 첫 줄이 `판정: APPROVE`.

## REQ 1 · 껐다 켜기
- 서버만 다시 뜸: PR 의 시험(진짜 프로세스를 강제로 죽이고 다시 띄움)을 직접 돌림. 맞는 창에 한 번. 같은 답을 두 번 보내고 또 다시 띄워도 한 번.
- 통째로 끔: main 과 같은 코드와 이 PR 에서 진짜 `serve:admin` 을 같은 스크립트로 껐다 켜 비교함.

| | main | #776 |
| --- | --- | --- |
| 새 손님 번호 | N1001 (겹침) | N1001 (겹침) |
| 옛 화면에서 보낸 답 | 409 · 안 감 | 409 · 안 감 |
| 새 화면에 손으로 친 옛 번호 | 🔴 새 손님에게 감 | 🔴 같음 |

"main" 쪽은 `hub-m2` 워크트리(8cd036ab)로 돌림. 웹 창구와 직원 답 폴더가 origin/main 과 차이 0 인 것을 확인함.

## REQ 2 · Wing 화면 e2e
- `ask-staff-phone` 2 통과(폰 390 · 노트북 1280). 스샷 10장: `/private/tmp/claude-501/s/508376563539/scratchpad/shots/`
- 화면을 연 채 서버를 다시 띄우는 것은 이 시험에 없음 → 브라우저로는 미검증(프로세스 시험으로만 봄).

## REQ 3 · "이미 답이 나갔을 수 있어요" 를 처음 보는 직원 눈으로
헷갈립니다. 폰에는 `Pertanyaan: [Jawaban mungkin sudah terkirim] I want…` 로 떠서 손님이 쓴 말처럼 보이고, 무엇을 먼저 해야 하는지가 없습니다. 고칠 두 줄을 리뷰에 적었습니다(nit 1). 글은 코드와 시험으로 봤고, 이 상태의 스샷은 찍지 않았습니다.

## nit 3
1. 위 표시에 "먼저 대화를 확인" 을 더하기(`desk.ts` 의 `MAYBE_SENT` 두 줄).
2. 답을 보내다 죽은 질문은 첫 10분 동안 폰에 안 보이는데, 안내는 "없으면 Wing 에서 다시 물어봐 주세요" 라서 질문이 둘이 될 수 있음.
3. 폰 화면이 2초마다 질문마다 DB 를 한 번씩 읽음. 시험 서버에서는 괜찮음.

## 증거
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `npx vitest run` postgres-tickets · staff-phone · serve-admin | 0 | 66 통과 |
| `npx vitest run` handoff · late · manager-watch · web-chat · web-chat-postgres · web-late | 0 | 149 통과 |
| `bash e2e/run.sh ask-staff-phone` (제 DB · 포트 9376) | 0 | 2 통과 |
| `node probe.mjs` (진짜 `serve:admin` 껐다 켜기 · main / PR) | 0 / 0 | 위 표 |

- 시험은 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1` 로 돌림. 로그: `/private/tmp/claude-501/s/508376563539/scratchpad/` 의 `brain.log` · `brain2.log` · `e2e.log` · `p-main.log` · `p-pr.log`
- 운영에서 가짜 직원 폰이 안 열리는 시험(`serve-admin.test.ts`)은 이 PR 이 건드리지 않았고 초록.
- 상담봇 전체 시험(2075개)은 다시 안 돌림. 이 head 의 CI 는 초록(06:25 WIB 확인).
- 진짜 AI · WhatsApp · 결제 호출 0. 코드 수정 0 · PR 가지에 push 0.
- 제가 만든 워크트리 · DB · 서버만 치움. 남의 Postgres 와 프로세스는 안 건드림. DB 의 바탕은 `storeport_wing_e2e_m1dd` 를 읽어 복사한 것(원본은 그대로).

## 이연 순증감
+0 − 0 = **0** (nit 3개는 리뷰에만 적음. DY 가 미룬 3개는 그대로)
