M0-1219-DX · storeport #774 CHANGES · blocker 1 nit 3 · 본 head 2a3c0c18454c4e1c9284d35423ec2c3c89530e41

## 쉬운 말 결론
1. **정말 되나**: 거의 된다. 처음 보는 위험한 글 15개 중 13개에 경고가 뜬다(전에는 7개). 그런데 "십만 루피아"처럼 한국어 · 일본어로 적은 루피아 금액 일부는 경고 없이 승인된다.
2. **안전한가**: 평범한 답 60개 중 헛경고는 1개이고 전과 같다. 바뀐 것은 글자 검사와 화면 말뿐이다.
3. **머지해도 되나**: 아직 아니다. 리뷰에 적은 한 줄을 넣고 그 줄만 다시 보면 된다.

Kyu 확인 항목: 상담봇 — 이 고침이 머지되기 전에는 금액이 든 답을 승인하지 않는 것을 권한다.

## 리뷰 주소
https://github.com/CuriocityDevAi/storeport/pull/774#pullrequestreview-6501609153
올리기 전에 리포 · 번호 · head 를 확인했고, 올린 뒤 주소가 `storeport/pull/774` 임을 확인했다. 같은 계정이라 COMMENT 리뷰이고 첫 줄은 `판정: CHANGES` 다.

## blocker
`apps/careagent-brain/src/admin-api/knowledge-warnings.ts` 의 `MONEY` 에 루피아가 한글 · 가타카나로 없다. 경고 없이 승인되는 글: `한 상자에 십이만 루피아예요.` · `최소 주문은 십만 루피아입니다.` · `초는 만 루피아예요.` · `クッキーは一枚二万ルピアです。` · `500ルピア`

넣을 줄(로컬에서 확인: 5문장 모두 잡힘 · 시험 199/199 · 새 헛경고 0):
```ts
  /[\d일이삼사오육칠팔구십백천만]\s*루피아|[\d一二三四五六七八九十百千万]\s*ルピア/u,
```

## nit
1. `bisa nego` 에 경고가 없다.
2. `order-ahead` 와 `group-order` 에 도움말이 없어 날짜가 엇갈릴 수 있다.
3. 저장 전 칸에는 [저장]만 보이는데 막대는 [승인]만 말한다.

## [REQ] 결과
| 번호 | 결과 |
| --- | --- |
| 1. #767 nit | 4 · 5 닫힘. 1 은 적힌 말 11개를 모두 잡지만 루피아가 남음. 3 은 보관 질문 셋만 닫힘(nit 2) |
| 2. 새 글 30개 | 위험 15 중 놓침 2(main 8) · 평범 15 중 헛경고 1(main 1). 한 줄을 넣으면 놓침 0 |
| 2 추가. 80개 더 | 위험 35 중 놓침 5(main 23), 한 줄을 넣으면 2 · 평범 45 중 헛경고 0. 코드를 본 뒤 지은 글이다 |
| 3. 스샷 | PR 의 after 네 장(390 · 1280)을 봄. 도움말 · 색 · 막대가 읽히고 잘린 글 없음. 경고가 뜬 모습은 이 네 장에 없음 |

30개는 PR 의 코드와 글을 열기 전에 지었다(#767 리뷰는 읽은 뒤). AI 가 지은 글이라 실제 직원 글의 비율과 다를 수 있다.

## 돌린 명령 (워크트리 `~/projects/storeport-wts/M0-1219-DX`, 끝에 지움)
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `pnpm install --offline --frozen-lockfile --ignore-scripts` | 따로 안 적음 | Done |
| brain `vitest run tests/knowledge-warnings.test.ts` | 0 | 199/199 |
| 같은 시험, 위 한 줄을 넣고 | 0 | 199/199 |
| brain `vitest run tests/admin-api.test.ts` | 0 | 139/139 |
| admin `vitest run` | 0 | 153/153 |
| `tsx run.ts set30.json` · `nit1.json` · `probe.json` | 0 | 위 표 |

모두 `VITEST_MAX_FORKS=2 VITEST_MIN_FORKS=1`. 진짜 AI · 결제 · 메시지 호출 0. PR 가지에 push 없음. 남의 프로세스는 끄지 않았다.

**미검증**: brain 전체 시험 · e2e · 직접 띄운 화면 · nit 1 에 권한 줄. CI 는 리뷰 때 `heavy-cloud` 가 도는 중이었고 나머지는 초록이었다.

## 알아 둘 것
일감에는 가지가 `M1-1219-DP` 로 적혔지만 #774 의 실제 가지는 `M1-1219-DM` 이다. head sha 는 일감과 같아 그대로 봤다.

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 것 0)
