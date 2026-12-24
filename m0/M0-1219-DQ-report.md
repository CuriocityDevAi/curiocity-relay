M0-1219-DQ · storeport #767 APPROVE · blocker 0 nit 6 · 본 head 17e9affccd411d9b9897592c65d2ab53fb631367

## 쉬운 말 결론
1. **정말 된다.** 가게가 답을 적고 승인하면 AI 가 그 답을 읽는다. 비움 · 대기 · 취소 · 고침 상태의 글은 읽지 않는다.
2. **안전하다.** 로그인 안 한 사람과 직원은 읽지도 고치지도 못한다. 질문 20개에 알레르기 · 환불 · 할인은 없고, 지어서 넣은 답도 없다.
3. **머지해도 된다.** 단, CI 의 heavy-mac-cd 가 초록이 된 뒤에. (리포트를 쓸 때: heavy-mac-cd	pending)

**Kyu 확인 항목**: 상담봇 — 관리자 화면 "지식"에서 한 줄 적고 저장 → 승인 → 승인 취소를 눌러 본다. 지금 시험 서버는 끄면 답이 지워지므로 진짜 답은 아직 채우지 않는다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/767#pullrequestreview-6499745695
(리포와 번호를 올리기 전후로 확인 · 같은 계정이라 COMMENT 리뷰, 첫 줄 "판정: APPROVE" · 올리기 직전 head 같음)

## [REQ] 결과
| 번호 | 결과 |
| --- | --- |
| 1. 다섯 상태 | #762 가 든 main(7ffc29c5)과 로컬에서 합쳐, 진짜 두뇌에 손님 글을 넣고 가짜 AI 가 받은 요청을 확인. 승인한 글만 있었다 |
| 2. 권한 | 문 4개 모두: 로그인 없음 · 틀린 표 401 / 직원 403 / 남의 앱 관리자 404 |
| 3. 화면 390 · 1280 | 진짜 관리자 서버(포트 4790/4791 · 임시 DB)에서 저장 → 승인 → 고침 → 승인 → 취소 됨. 가로 넘침 0 · 화면의 바깥 요청 0. 설명 없이 채울 수 있으나 아래 막대가 조금 헷갈린다(nit 5) |
| 4. 질문 20개 | 금지 이야기 없음. 보관 · 며칠 · 냉장/냉동 셋이 겹치기 쉽다(nit 3) |
| 5. head | 시작할 때와 올리기 직전이 같다 |

추가로 해 본 것: 취소 전 설정을 나중에 적용하면 409, 판 번호만 올리면 422. 봇은 읽지 않았다.

## nit 6개 (자세한 것은 리뷰에)
1. 금액 · 할인 · 알레르기 경고가 놓치는 말이 있다(예: Harga 25000 · Bebas ongkir · Tidak mengandung kacang). 고칠 줄 3개를 리뷰에 적었다. **진짜 답을 채우기 전에 넣는 것을 권한다.**
2. 관리자 서버가 둘이 되면, 고침과 옛 글 승인이 같은 순간에 올 때 옛 글이 승인으로 남는다(일부러 겹친 40번 중 36번). 지금은 서버가 하나라 생기지 않는다.
3. 겹치는 질문에 도움말이 있으면 좋다.
4. "아이가 먹기 좋은 것" 질문은 알레르기 이야기를 적기 쉽다.
5. 아래 막대의 "바꾼 것 없음 · 적용"이 헷갈린다. "저장 안 됨"이 승인 색인 것도 바꾸면 좋다.
6. 웹 상담창에는 준비된 질문이 앞의 3개만 단추로 보인다.

## 실제로 친 명령
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| vitest run tests/admin-api.test.ts (brain) | 0 | 139/139 |
| vitest run tests/zz-probe.test.ts (따로 만든 확인 · 커밋 안 함) | 0 | 6/6 |
| vitest run facts-bundle · ladder · web-chat · postgres-config-book · serve-admin · old-configs | 1 | 234/235 |
| vitest run tests/serve-admin.test.ts (그 파일만 다시) | 0 | 36/36 |
| vitest run tests/knowledge.test.tsx (admin) | 0 | 4/4 |
| tsc --noEmit (brain · admin) | 0 · 0 | |
| vite build (admin) | 0 | |

- 떨어진 1개는 이 맥의 공유 메모리가 모자라 임시 Postgres 가 못 뜬 것이다. 다시 돌려 통과했다.
- admin-api 첫 실행은 VITEST_MAX_FORKS 만 적어 시험이 시작되지 않았다(종료 코드 1). VITEST_MIN_FORKS=1 을 더해 돌렸다.
- **미검증**: 두 패키지의 전체 시험과 Playwright e2e 는 로컬에서 돌리지 않았다.
- 스샷: /private/tmp/claude-501/s/344220854847/scratchpad/ 의 first-390.png · edit-390.png · approved-390.png · first-1280.png · edit-1280.png · approved-1280.png (임시 폴더라 지워질 수 있다)
- 진짜 AI · WhatsApp · 결제 호출 0 · 코드 수정 0 · push 0 · 띄운 서버와 워크트리는 정리함

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0 · nit 은 원장에 올리지 않음)
