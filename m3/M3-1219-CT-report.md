M3-1219-CT · storeport #938 APPROVE · blocker 0 nit 2 · 본 head c2ca2cb7279952ec5ccb3eb518adba251284bb72

## 쉬운 말 결론
1. 정말 됩니다: 로그인으로 먼저 읽고, 안 되면 공개 주소로 읽고, 둘 다 안 되면 못 읽었다고 말합니다.
2. 결과 숫자와 종료 코드는 고치기 전과 같습니다. 달라진 것은 로그의 안내 · 경고 줄과 읽은 곳 표시뿐이고, 열쇠 값은 로그에 나오지 않았습니다.
3. 머지해도 됩니다. 다만 GitHub 위의 실제 CI 는 아직 돌지 않았으니, main 으로 가는 PR 의 첫 CI 로그를 한 번 봐야 합니다.

Kyu 확인 항목: 도구 (화면에서 볼 것 없음)

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/938#pullrequestreview-6525422904
- 올리기 전 두 번, 올린 뒤 한 번 리포와 번호를 확인함. 같은 계정이라 승인 버튼이 막혀 COMMENT 리뷰로 올렸고 첫 줄이 `판정: APPROVE`.

## 고치기 전(eaf696a7)과 후를 맞댄 결과
진짜 relay 를 읽음 · 로컬 relay 폴더가 없는 HOME. "거절" 과 "못 읽음" 은 가짜 `gh` · `curl` · `fetch` 로 만듦.

| 경우 | 명세 대조 종료 코드 | 추가 할당 (파일 있는 날 / 없는 날) |
|---|---|---|
| 로그인 없음 · 거절 | 0 → 0 | 5 → 5 / 0 → 0 (없는 날만 경고 1줄) |
| 옳은 열쇠 | 0 → 0 | 5 → 5 / 0 → 0 (경고 0) |
| 틀린 열쇠 | 0 → 0 | 5 → 5 / 0 → 0 (없는 날만 경고 1줄) |
| 둘 다 못 읽음 | 1 → 1 | 0 → 0 / 0 → 0 (경고 1줄) |

- 추가 할당은 그 함수만 떼어 비교함(종료 코드 모두 0). `route-heavy.sh --quota` 전체는 오늘 날짜로 네 경우를 돌려 전후 모두 `0 8 false` · 종료 0.
- 과거 날짜(2026-11-21)로 `--quota` 전체를 돌린 비교는 너무 느려 중간에 멈춤. 그때 고치기 전 스크립트가 한 번 `cloud count API 실패` · 종료 1 을 냄. 이 PR 이 건드리지 않은 사용 건수 조회에서 난 것이고, 원인은 더 보지 않음.
- 열쇠 값 찾기: 위 실행 출력 전체에서 0건.

## 돌린 시험 (하나씩 · 합계 199/199)
| 명령 | 종료 | 결과 |
|---|---|---|
| `node --test scripts/spec-guard-cd-audit.test.mjs` | 0 | 5/5 |
| `bash .github/scripts/route-heavy.test.sh` | 0 | 134/134 |
| `bash .github/scripts/route-heavy.sh --test` | 0 | 20/20 |
| `bash .github/scripts/light-fallback.test.sh` | 0 | 36/36 |
| `node --test .github/scripts/careagent-filter.test.mjs` | - | 4/4 |

- 마지막 시험은 처음에 3/4 였음. 내가 git 없이 풀어 놓은 사본에서 돌려서 난 실패(고치기 전 코드도 똑같이 3/4)이고, 사본을 git 리포로 만든 뒤 4/4. 이 재실행의 종료 코드는 따로 적어 두지 않음.
- YAML 3개 파싱 · `bash -n` 2개 통과.
- 바깥 호출은 GitHub 읽기와 리뷰 올리기뿐. 진짜 AI · 결제 · 메시지 0. 코드 수정 · push 0.

## nit 2
1. `route-heavy.sh` 의 새 `gh api` 읽기에는 시간 제한이 없음(전의 `curl` 은 5초). GitHub 이 매달리면 route 잡(제한 6분)이 그만큼 기다림.
2. 로그인이 거절되고 오늘 할당 파일이 없는 평소 날에도 "못 읽음" 경고가 남. PR 본문에 적혀 있고 결과 숫자는 같음.

## 미검증
- GitHub Actions 위의 실제 실행 (이 PR 의 base 에서는 CI 가 돌지 않음)
- Actions 기본 열쇠로 relay 읽기 · 진짜 비공개 relay 읽기

`RELAY_READ_TOKEN` 은 storeport 에 아직 없음(12-28 확인). relay 를 비공개로 바꾸기 전에 넣어야 함.

이연 순증감: 0 (새로 미룬 것 0 · 끝낸 것 0)
