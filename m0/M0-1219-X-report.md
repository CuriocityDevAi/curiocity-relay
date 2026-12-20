M0-1219-X · storeport #627 · head bed3da6b06f19c0329839cc1e110b9a7bddb3d71 · 충돌 파일 2개(표시된 것 1 · 표시 안 된 것 1) · 충돌 풀기 밖의 변경 0 · 검사 대기(머지 안 함)

**쉬운 말 결론**
1. **충돌은 풀렸다.** main 과 다시 깨끗이 합쳐진다(10:00 WIB 의 main `6088351` 과도 충돌 0).
2. **아직 머지하지 않았다.** 무거운 검사 `heavy-mac-pos` 가 iMac 차례를 못 받아 30분 안에 시작도 못 했다. 나머지 검사는 모두 초록이다.
3. **남은 일은 하나다.** `heavy-mac-pos` 가 초록이 되면 다음 허브가 아래 명령으로 머지한다.

```
gh pr merge 627 --squash -R CuriocityDevAi/storeport --match-head-commit bed3da6b06f19c0329839cc1e110b9a7bddb3d71
```

Kyu 확인 항목: 화면 변화는 이번 작업에서 새로 만든 것 없음.

## 1. 충돌 풀기
합친 main = `0e6aad3`(#642 포함). 커밋 1개 · push 1번(09:30 WIB).

| 파일 | 무엇이 부딪혔나 | 어떻게 풀었나 |
| --- | --- | --- |
| `apps/wing/e2e/walk.spec.ts` · 결제 앞까지 걷기 | 충돌 표시 있음 | main 의 픽업 폼 흐름을 썼다 |
| 같은 파일 · "서버 오류" 시험 | 표시는 없지만, main 이 결제 화면에서 주소 폼을 없애 돌 수 없다 | **시험을 고쳐 썼다.** 픽업 폼에서 장바구니를 없앤 채 보내고 두 언어 글을 확인한다. 안 쓰게 된 `guestEmail` 은 뺐다 |
| `checkout/components/payment/index.tsx` | 표시는 없지만, 양쪽이 같은 import 를 넣어 typecheck 빨강 | 겹친 한 줄을 뺐다 |
| `.github/workflows/ci.yml` | 충돌 없음 | 손대지 않음. #640 의 러너 조건은 main 그대로 |

- 알아 둘 것: 고쳐 쓴 "서버 오류" 시험은 이제 픽업 폼의 글을 본다. PR 이 만든 주소 폼의 오류 글은 손님 화면에 나오지 않게 돼 걷기 시험으로는 보지 않는다.
- `docs/plans/careagent-design-20261220.md` 의 모양 변경 406줄은 **남았다.** main 것으로 되돌렸지만 커밋 훅(prettier)이 다시 만들었다. 훅은 건너뛰지 않았다. 빈칸과 표 · 강조 기호를 빼고 견주면 글은 같다.

## 2. 로컬에서 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm --filter wing test` | 0 | 35 통과 |
| `pnpm --filter wing typecheck` · `npx next lint` | 0 · 0 | |
| `actionlint -shellcheck ""` (1.7.12 · CI 와 같은 판) | 0 | |
| `heavy-split.test.sh` · `cd-runner.sh --test` | 0 · 0 | 41 통과 · 9 통과 |
| push 훅의 `pnpm -r test` | 0 | push 됨 |
| `pnpm --filter wing e2e` 1회차 (import 한 줄을 빼기 전 커밋 · 빈 DB) | 0 | 66 통과 |
| 같은 명령 2회차 (최종 head · 1회차 DB 를 다시 씀) | 1 | 64 통과 · 2 실패 |
| 같은 명령 3회차 (최종 head · 빈 DB) | 1 | 65 통과 · 1 실패 |
| 3회차에서 실패한 시험만 30번 되풀이 | 0 | 30 통과 |

- 2회차 실패 2개는 "다 팔리면" 시험이다. 하루 2개인 수량을 1회차가 이미 썼다. 빈 DB 인 3회차에서는 통과했다.
- 3회차 실패 1개는 "메뉴에서 영어로 바꾸면"(1280 크기)이다. 영어를 눌렀는데 글이 인도네시아어로 남았다. 언어 메뉴 코드(`modules/layout`)는 main 과 같다. 가끔 흔들리는 것으로 보이지만 **원인은 밝히지 못했다.**
- 최종 head 에서 66개가 한 번에 모두 초록인 실행은 없다. 걷기 시험은 CI 에 없어 머지를 막지 않는다.
- 진짜 결제 · WhatsApp · LLM 호출 0 (가짜 결제사 · 포트 9329/8327~8329).

## 3. CI (10:00 WIB)
| 검사 | 상태 |
| --- | --- |
| `wing` · `actionlint` · `check` · `route` · `changes-filter` · `markers-and-forbidden` · `heavy-mac-cd` | 초록 |
| `heavy-mac-pos` | **대기** · 09:34 부터 줄에 있고 러너를 못 받음 |
| `heavy-cloud` 둘 | 건너뜀 |

## 4. 선택
- 갈림: "서버 오류" 시험을 A 픽업 폼으로 고쳐 쓰기 / B 지우기.
- 채택: A.
- 이유: 서버 오류가 손님 언어로 보이는지 계속 지킨다. 그대로 두면 반드시 빨강이다.

## 미검증
- `heavy-mac-pos` 결과.
- 언어 바꾸기 시험이 한 번 실패한 원인.

## 정리
PR 본문에 고침 절을 넣었다. 시험용 DB `storeport_m0_1219x` 와 시험 서버는 지웠다. 워크트리 `~/projects/storeport-wts/M0-1219-X` 는 남겼다.

이연 순증감: **+1** (새로 1 = 흔들리는 언어 바꾸기 시험 − 끝낸 0)
