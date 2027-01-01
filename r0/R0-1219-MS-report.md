R0-1219-MS · storeport #1078 APPROVE · blocker 0 nit 2 · 본 head a6aa2cd58a05bee541835a830b1bb81340cce3c2 (같이 본 #1079 도 APPROVE · blocker 0 nit 1 · head 601c754eb6d3885d33cb1485469779525699dd4d)

## 쉬운 말 결론
1. 정말 되나: 된다. 직원 폰은 처음 1대이고, 매장마다 1~5대로 정할 수 있다. 정한 수를 넘으면 더할 수 없다. 고르는 화면은 아직 그림뿐이고 일감 15 에서 생긴다.
2. 안전한가: 그렇다. 5대를 이은 뒤 1대로 줄여도 다섯 대 모두 알림 받을 곳에 남고, 새로 더하는 것만 막힌다. 옛 설정도 그대로 읽히고, 돌려 본 시험은 모두 초록이다.
3. 머지해도 되나: 둘 다 된다. 처음 값 1 과 5대까지는 #1079 에 있으므로 **둘을 함께 쌓아야** Kyu 말대로 된다.

Kyu 확인 항목: 상담봇 — 지금 눌러 볼 화면은 없다. 볼 그림은 `docs/plans/M2-1219-JH/7-admin.png` · `9-fewer.png`.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/1078#pullrequestreview-6581990296 (`storeport/pull/1078` 맞음)
- https://github.com/CuriocityDevAi/storeport/pull/1079#pullrequestreview-6581990490
- 같은 계정이라 COMMENT 이고 첫 줄이 `판정: APPROVE` 다. 두 PR 의 head 는 시작할 때와 올릴 때가 같았다.

## blocker 로 본 것
| 물음 | 결과 |
| --- | --- |
| 처음 값 1 | ✅ 설정이 없는 앱 · 판 10 옛 설정 · `max` 를 빠뜨린 매장 · 적지 않은 매장 모두 1 |
| 범위 1 ~ 5 | ✅ 5 통과 · 0 · 6 · 1.5 거절 · 5대를 이은 뒤 여섯째는 409 |
| 윗값을 설정에서 읽나 | ✅ 박힌 `MAX_PHONES` 가 사라졌다 |
| 줄였을 때 | ✅ 5대 → 1대: 다섯 대 모두 보낼 곳에 남고 새 초대만 409 |
| 화면이 알 수 있나 | ✅ 목록의 답에 `max` 와 폰이 모두 실린다. 따로 만든 표시 칸은 없어 화면이 둘을 견준다 |
| 계획서의 "3대" | ✅ 윗값으로 적힌 곳 0. 남은 것은 그림의 예와 비용 표의 열뿐 |
| Kyu 가 정한 다른 것 | ✅ 기본 텔레그램 · 끝 네 자리 · 그 대화 링크 그대로 |
| 둘을 같이 쌓기 | ✅ G-next `0f1881c1` 에 합쳐 충돌 0 · 시험 초록 |

## nit 3
1. #1078: `phones` 에는 기다리는 초대도 들어 있다. 명령 한 줄은 이어진 폰이 적어도 "많이 이어져 있음" 이라고 말할 수 있다. 일감 15 의 화면은 이어진 것만 세면 된다.
2. #1078: 다른 서버에서 바꾼 대수는 최대 5초 뒤에 보인다(코드로 읽음). 그대로 두어도 된다.
3. #1079: 그림 ⑧ 의 WhatsApp 비용 글이 "폰 3대" 예로 박혀 있다. 일감 15 에서 그 매장의 대수로 셈하게 한다.

## 돌린 것 (합친 나무 · `VITEST_MAX_FORKS=1 VITEST_MIN_FORKS=1` · 한 번에 하나)
| 명령 | 종료 | 합계 |
| --- | --- | --- |
| 두뇌: `npx vitest run tests/staff-phones.test.ts` | 0 | 14/14 |
| 약속: `npx vitest run` (전체 · JO 가 미검증으로 남긴 것) | 0 | 428/428 |
| 두뇌: `npx vitest run` staff-phones · admin-api · postgres-config-book · serve-admin · serve-config-cli · serve-migrate · db-guard + 리뷰용 시험 1 | 0 | 262/262 (기존 261 + 리뷰용 1) |
| `npx tsc --noEmit` (약속 · 두뇌) | 0 · 0 | 오류 0 |

- 진짜 AI · 결제 · 메시지 0.
- 미검증: 두뇌 시험 전체 · PR 이 말한 "일부러 망가뜨리기" 의 재현 · CI(base 가 main 이 아니라 붙지 않음).
- 코드 수정 0 · PR 가지에 push 0 · 리뷰용 시험과 worktree 는 지웠다.

이연 순증감: **0** (새로 미룬 것 0 · 끝낸 것 0)
