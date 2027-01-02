R0-1219-NS · fork #382 APPROVE · blocker 0 nit 4 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 9636764fb69a76c742de804c03beaa51b50b9294

**쉬운 말 결론**
1. 정말 됩니다. 일부러 밖으로 나가는 시험을 12개 넣어 보니(브라우저 11 · 단위 1) 모두 빨강이 됐습니다.
2. 앱 코드는 한 줄도 바뀌지 않았고 시험 수도 426개 그대로입니다. 다만 거울 시험 2개는 이제 가짜 화면을 봅니다.
3. 머지해도 됩니다. 커밋에 사진이 들어갔다 빠졌으니 squash 머지를 권합니다.

- 리뷰 주소(올린 뒤 `agilo-medusa-pos-fork/pull/382` 확인): https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/382#pullrequestreview-6587843851
- 같은 계정이라 승인 버튼은 막혀, 첫 줄이 `판정: APPROVE` 인 COMMENT 리뷰로 올렸습니다.
- Kyu 확인 항목: POS — 없음(화면 변화 없음).

## 기준별 결과
| 기준 | 결과 |
|---|---|
| ① 제품 코드 | 변경 0줄(`constants components lib app package*.json .github`) |
| ② 막는 장치 | 새는 시험 12개 모두 실패 · 가로챈 요청은 통과 · 모르는 주소는 끊고 실패시킴 |
| ③ 약해진 확인 | 지워진 `expect` 0줄 · 거울 시험 2개만 약해짐(nit 2) |
| ④ 시험 수 | 원본과 가지 모두 flows 426 · cd-pos 18 · skip/todo 증가 0 |
| ⑤ check:pr | 종료 0 · PASS 5 / FAIL 0 (eslint 캐시 지운 뒤) |
| ⑥ 미리보기 창 주소 | 그대로 |

## nit (막지 않음)
1. 손님 화면 주소에는 늘 가짜 답을 주므로, 앞으로 누가 그 주소를 직접 여는 시험을 써도 빨강이 나지 않습니다(요청은 안 나감).
2. 거울 시험 2개는 가짜 화면이 그린 글자를 봅니다. 전에도 CI 에서는 건너뛰던 손 점검용입니다. 진짜 거울 화면은 storeport `mirror-postmessage.spec.ts` 가 봅니다(파일만 확인 · 실행 안 함).
3. Playwright `request` · Node `http` 로 직접 보내는 요청은 장치가 덮지 않습니다. 지금 flows 에는 없습니다.
4. 손으로 돌리는 스크립트 3개(`broadcast-demo` · `m3-1105-a-snapshot` · `m3-1105-e-snapshot`)는 장치 없이 브라우저를 켭니다.

## 실제로 친 명령
| 명령 | 종료 | 합계 |
|---|---|---|
| `npx expo export -p web` | 0 | - |
| `npx playwright test zz-ns-leak` (일부러 새는 시험 · 지움) | 1 (기대대로) | 11 실패 · 2 통과 |
| `npx vitest run __tests__/zz-ns-leak.test.ts` (지움) | 실패 (기대대로 · 종료 코드는 따로 안 적음) | 1 실패 · 1 통과 |
| `npx playwright test` 관련 파일 10묶음 · 작업자 1 | 1 | 62 통과 / 13 실패 · 장치가 낸 실패 0 |
| 실패한 4개 파일을 원본 시험으로 다시 | 1 | 17 통과 / 13 실패 · **위와 같은 13개** |
| `npm run check:pr` | 0 | 128파일 · 1880 통과 · 예상된 실패 6 · todo 3 · lint 오류 0 |
| PR 의 CI | - | 실패 0 |

- 13개는 원본에도 있던 실패라 이 PR 탓이 아닙니다.
- 지시문이 `check:pr` 를 돌리라는 줄과 돌리지 말라는 줄로 갈려, blocker ⑤ 와 리포 규칙에 따라 한 번 돌렸습니다.
- 진짜 AI · 결제 · 메시지 0. 시험 중 바깥 서버로 나간 요청 0(이름 찾기 차단 상태로 실행). 코드 수정 · push 없음. 시험 서버는 4391 포트에 따로 켰고 꺼진 것을 확인했습니다.

## 미검증
- flows 전체 426개 재실행(관련 75개만 돌림).
- `E2E_CD_URL` 로컬 손님 화면 경로 · cd-pos 로컬 실행(CI 에서는 초록).

## 범용 5항
- intake · 레인 · whereOf · 단계 사진 · `sim/` 모두 해당 없음(그 파일들을 건드리지 않음).

이연 순증감: 0 (새로 미룬 것 0 − 끝낸 미룬 것 0)
