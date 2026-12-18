M1-1218-E · relay #356 CHANGES · blocker 3 nit 2 · 범용 5항 통과 3/해당 없음 2 (빠짐 0) · 본 head 0421c9876c19912a472756e4a4668db70a76d493

쉬운 말 결론
1. 정말 되나: 첫 리뷰가 찾은 7가지는 이제 다 가려진다. 하지만 새로 넣어 본 꼴에서 전화번호와 토큰이 아직 보인다(번호 두 개가 나란히 있을 때, 날짜 뒤 번호, 주소 링크 속 번호, 홀로 있는 로그인 토큰 등).
2. 안전한가: 아직 아니다. 화면에 보이면 저장소에 남는 사진과 JSON 에도 똑같이 남는다. 반대로 숫자로만 된 주문 번호는 글로 들어오면 가려져서 못 쓴다.
3. 머지해도 되나: 아직 안 된다. 가림 규칙을 한 번 더 고친 뒤 다시 본다. 이벤트 시험과 CI 는 초록이다.

Kyu 확인 항목: 이번엔 설계심 화면에 안 보임(U5 에서 끼운 뒤 확인).

## PR 리뷰 주소 (확인함)
https://github.com/CuriocityDevAi/curiocity-relay/pull/356#pullrequestreview-6412113182
- COMMENT 리뷰(같은 계정) · 첫 줄 `판정: CHANGES` · commit_id = 본 head
- 올리기 전에 리포 이름과 PR 번호를 두 번 확인했다(`gh pr view` · `gh api`). head 는 시작과 올릴 때가 같다.

## 지난 지적 대조
- B1 문장 속 번호 · 숫자 값: 넣었던 꼴은 풀림(model.mjs:31 NUMBER_IN · :127 numberHit). 같은 종류가 B3 으로 남음.
- B2 토큰: 넣었던 꼴은 풀림(model.mjs:23 이름 추가 · :27 글 안 Bearer/Basic · :124 [이름, 값] 짝). 같은 종류가 B4 로 남음.
- nit 1 바닥 파일: 풀림(main 과 충돌 0).
- nit 2 주소 칸 이름: 풀림(model.mjs:22 주석 · PR 본문).
- nit 3 거르기 중 회색 줄: 그대로(U5 몫).

## 새 꼴 확인
진짜 브라우저에서 줄 글 · 펼친 원본 · 사진 JSON · 사진 png 글(fillText 받아 적기)을 봤다. 모든 꼴에서 네 곳의 결과가 같았다. 값은 모두 가짜다.

### 가려야 할 것
| 꼴 | 결과 |
|---|---|
| 띄어 쓴 번호 `+62 800 0000 0077` | 가림 |
| 괄호 번호 `(0800) 0000-0077` | 가림(여는 괄호만 남음 · nit) |
| 08 로 시작 | 가림 |
| 번호 둘 · `+62…` 공백 / 쉼표 | 가림 |
| 번호 둘 · 08… 공백 / 줄바꿈 / 띄어 쓴 꼴 / 구분 없음 | **보임** |
| 번호 둘 · 빗금 | **뒤 번호 보임** |
| 날짜 + 번호 `2026-12-18 0800…` | **보임** |
| URL 길 속 번호 `https://wa.test/62800…` | **보임** |
| 번호 뒤 쌍점 `62800…: halo` · `62800…:12@s.test` | **보임** |
| `user_id` 칸의 숫자 번호 | **보임** |
| URL `token=` · `access_token=` · `phone=` · 번호@도메인 | 가림 |
| JWT · `Bearer eyJ…` | 가림 |
| JWT · 홀로 / `jwt=` | **보임** |
| 글로 된 JSON `{"token":"…"}` | **보임** |
| 글로 된 JSON Authorization Basic · phone | 가림 |
| `{name:"Authorization", value:"…"}` | **보임** |
| 깊은 배열 속 번호 · token | 가림 |

### 보여야 할 것
| 꼴 | 결과 |
|---|---|
| `10,493,000` · `Rp10.493.000` · `Rp 110.493.000` · 금액 둘 | 보임 |
| epoch 초 · ms · ISO 시각 · 날짜 시각 | 보임 |
| `ORD-1234567890` · `#1234567890` · `ORD-20261218-0001` | 보임 |
| `order_id` 숫자 값 | 보임 |
| `order_id: "123456789012"` (글) | **가려짐** |
| `order 20261218000123 ok` | **가려짐** |

## blocker
- B3 전화번호 보임: 덩어리가 15자리를 넘으면 안 가림(model.mjs:40) · 앞이 `/` 이거나 뒤가 `:` 면 제외(:31) · `*_id` 숫자 값은 모두 둠(:33)
- B4 토큰 보임: 홀로 있는 JWT · 이름 뒤 따옴표가 있는 글 JSON(:29) · {name, value} 헤더
- B5 주문 번호 가려짐: 글 값은 칸 이름 허용 목록을 안 봄(:130)

## nit
1. 바닥 파일이 #355 와 충돌(553 대 552). 나중에 들어가는 쪽이 실측으로 적는다.
2. `(0800) …` 을 가리면 여는 괄호가 남는다.

## 실제로 친 명령 · 종료 코드 · 합계
작업 장소: `~/projects/curiocity-relay-wts/M1-1218-E`(커밋 0 · push 0 · 코드 수정 0)
- `node --test events-lane.test.mjs` ×3 → pass 37 · fail 0 ×3
- `npx playwright test -c events-lane.playwright.config.mjs --reporter=line` ×3 → exit 0 ×3 · 7 passed ×3
- `cd sim && npm run test:unit` 3회 → exit 1 / 1 / 0
  - 마지막: `sim-unit 초록 · 파일 47개 · 돈 시험 552개 · 바닥 값 552 · 문제 0건`
  - 앞 2회 빨강(문제 8건 · 3건): 오류로 찍힌 시험은 `core/build/__tests__/serve-approval-script.test.mjs` 것이었다. 이 파일만 돌리면 8/8 초록이고 PR 은 `sim/core/build` 를 안 건드렸다.
  - 같은 때 origin/main 사본도 exit 1(515개 중 문제 7건 · 같은 파일).
  - 까닭: 이 시험은 포트 18117 을 고정으로 쓴다. main 과 PR 을 이어 돌린 동안 다른 세션(M2-1218-D 워크트리)도 이 포트를 잡은 것이 기록됐다. 앞 2회의 빨강도 같은 까닭으로 보이지만 그때는 포트 주인을 기록하지 않았다.
- `gh pr checks 356` → charter · dup-gate · sim-unit 3/3 pass
- `bash scripts/sim-charter-check.sh --mode report` → PR 36 · main 36(PR 본문에는 41=41 로 적혀 있음 · 늘지 않은 것은 같음)
- `git merge-tree --write-tree origin/main 0421c9876` → exit 0 · 충돌 0
- `git merge-tree --write-tree pr/355 0421c9876` → exit 1 · `sim-unit-floor.txt` 1곳(nit)
- 새 꼴 넣기: 세션 임시 폴더의 스크립트(브라우저) → 43꼴 중 기대대로 27 · 어긋남 16
- 시험 약해짐: 첫 판정 head 와 비교해 지운 시험 줄은 import 1줄(이름을 더하려 바꿈)뿐
- 끝난 뒤 남은 브라우저 프로세스 0 · 18117 포트 비어 있음

## 범용 5항
1. intake app 필드: 해당 없음(intake 안 씀)
2. 레인 수 무관: 통과(e2e 가 견본 설정의 모든 레인을 돌고 가로 스크롤 0 확인)
3. whereOf 레인 3개: 해당 없음(안 건드림)
4. 단계 사진 레인 무관: 통과(`eventsSnapshot(lane, events, {step, sources, makeCanvas})`)
5. 앱 이름 · 경로 금지: 통과(헌장 36 = 36 · e2e 라벨은 설정에서 읽음)

## 범위 밖 한 줄
`serve-approval-script.test.mjs` 의 고정 포트 18117 을 빈 포트로 바꾸면 여러 세션이 같이 돌려도 안 흔들린다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). blocker 3개는 이 PR 에서 고칠 몫이다.

실채널 · 상시 서버(8094/8095) · Air 설치본 쓰기 0. 러너 폴더에서는 fetch 와 worktree 추가만 했다. 진짜 LLM · WhatsApp · 결제 호출 0. 미검증 항목 없음.
