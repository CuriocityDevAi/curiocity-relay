M1-1219-CR · storeport #없음(push 막힘 · PR 못 엶) · head 0d20f78257a6814b941307bfcd52ce4bf6b52c2b (로컬에만) · L4 번호 잇기 · CI 안 돎

**쉬운 말 결론**
1. 6자리 코드로 확인한 번호만 계정에 적고, 다른 계정이 같은 번호를 확인하면 번호만 옮기는 서버 코드를 다 만들었다. 옛 주문과 포인트는 옛 계정에 남는다. 이 일의 시험 11개가 모두 통과했다.
2. 🔴 **GitHub 에는 아직 올라가지 않았다.** main 에 이미 있는 Wing 글자 시험 하나가 빨강이라 push 가 막혔다. 이 일은 Wing 파일을 고치지 않았다. 발부서대로 `--no-verify` 를 쓰지 않고 여기서 멈췄다.
3. #736(main 빨강 고침)이 머지되면 아래 명령으로 push 하고 PR 을 열 수 있다.

## 막힌 것 · 누가 풀 수 있나
- 막힌 곳: `git push -u origin M1-1219-CR` → 종료 코드 1. pre-push 가 고른 패키지 = `apps/commerce-core apps/wing`. Wing 시험 통과 140 · 실패 1 (`네 언어의 열쇠와 끼워 넣는 값이 같다`).
- 이 가지의 `apps/wing` 은 origin/main 과 다른 파일이 0개다.
- 푸는 사람: 오케가 #736 을 머지. 확인했을 때 #736 은 OPEN 이었고 `heavy-mac-pos` 검사가 아직 끝나지 않았다.
- 그 뒤 할 일 (워크트리 `~/projects/storeport-wts/M1-1219-CR` · 안 올린 변경 0). PR 본문은 이 리포트 맨 아래에 있다. 아래 `<본문 파일>` 에 저장해서 쓴다:

```
git fetch origin && git merge origin/main
pnpm install --frozen-lockfile && pnpm run check:pr
git push -u origin M1-1219-CR && git ls-remote origin M1-1219-CR
gh pr create --base main --head M1-1219-CR --title "feat(login): put a phone on the account only after its code is confirmed (L4 · M1-1219-CR)" --body-file <본문 파일>
```

- 발부서의 "10분에 첫 push · 20분에 PR" 은 지키지 못했다. 첫 push 는 시험을 다 마친 뒤에 했고 그때 막혔다.

## 먼저 깨뜨려 본 것 (진짜 Postgres · 진짜 API · 가짜 발송기)
- 확인 안 한 번호를 적으려 할 때: 적기만 함 · 코드 틀림 · 코드만 시킴 · 안쪽 함수를 바로 부름 · Medusa 기본 확인 기능으로 확인함 · 손님이 번호 칸을 직접 씀. 여섯 가지 모두 안 적혔다.
- 다른 계정이 같은 번호를 확인할 때: 주문의 주인과 포인트 줄이 옮기기 전과 똑같았다. 새 계정의 주문 목록은 비어 있고 옛 계정에는 옛 주문이 그대로 보였다.
- 같은 계정이 두 번 확인할 때: 확인 시각만 새로 적히고 기록 줄은 하나 그대로다.
- 더 해 본 것: 두 계정이 서로의 번호를 동시에 확인 · 적는 도중 DB 오류(500 으로 답하고 옛 계정의 번호도 그대로) · 매장 손님 기록이 갖고 있던 번호.

## 돌린 것
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `bash scripts/it.sh m1-1219-cr` | 0 | 11/11 (첫 실행은 8/11 · 시험 자료에 빠진 칸이 있어 고침) |
| `bash scripts/it.sh m1-1219-cn` (L3) | 0 | 17/17 |
| `bash scripts/it.sh m1-1219-o-wing` (온라인 주문) | 0 | 23/23 |
| `pnpm run check:pr` | 0 | PASS=5 FAIL=0 |
| `git push -u origin M1-1219-CR` | 1 | Wing 시험 1개 실패 |

- 커밋: `9c30d1cb`(이 일) · `0d20f782`(origin/main 합침). 가지는 #733 의 `6778c7d7` 위에서 땄다.
- 진짜 발송 0 · 진짜 결제 0 · 상시 서버와 운영 DB 에 쓰지 않음.
- 미검증: CI · 운영 서버 · 진짜 WhatsApp 발송 · 아직 머지 안 된 L2(#732)와 합친 상태.

## 다음 일감으로
- 🔴 발송(L15)은 L5 · L6 뒤에 켜야 한다. 매장 포인트가 있던 손님이 번호를 확인하면, 옛 포인트를 가져오는 L5 · L6 전까지 POS 에서 그 번호로 찾을 때 포인트가 없는 새 계정이 먼저 나온다. 계획서 표의 L15 는 L3 · 정식 번호 · 문구 승인만 앞에 둔다.
- 손님 계정을 만들기 전에 번호부터 확인하면 번호가 적히지 않는다(답에 `phone_linked: false`). 화면 순서는 가입이 먼저라 지금은 문제가 없다. 번호로 가입하는 L11 에서 정해야 한다.
- L10 은 답의 `phone_linked` 와 옛 계정의 `metadata.phone_moved_at` 을 읽어 안내를 보이면 된다.

## 이연 순증감
+3 (새로 미룬 것 3: push 와 PR 열기 · L15 순서 · 계정 전 번호 확인) − 0 = **+3**

## PR 본문 (그대로 쓸 것)

````markdown
#733 머지 뒤 머지

Wing 로그인 L4 (계획서 `docs/plans/wing-login-20261221.md` 4-3 · 4-5 · Kyu 결정 K2). 6자리 코드 확인이 끝난 번호만 계정에 적고, 다른 계정이 같은 번호를 확인하면 번호만 옮긴다. 옛 주문과 포인트는 옛 계정에 남는다. 발송은 #733 그대로 꺼져 있다.

processes: [commerce-core.phone-link]

**볼 곳**: 커밋 `9c30d1cb` 하나. #733 이 머지되기 전에는 #733 의 파일도 diff 에 같이 보인다.

## 경우 표 (계획서 4-5)

| 경우 | 번호 | 옛 주문 · 포인트 | 남는 기록 |
| --- | --- | --- | --- |
| 새 번호를 처음 확인 | 계정에 적힌다 (시각 · 방법 포함) | 그대로 | `phone_link` 한 줄 |
| 같은 계정이 다시 확인 | 그대로, 확인 시각만 새로 | 그대로 | 줄이 늘지 않는다 |
| 다른 계정이 확인 | 옛 계정에서 떼고 새 계정에 | **옛 계정에 그대로** | 옛 줄은 `moved` 로 닫고, 새 줄에 어디서 왔는지. 옛 계정에는 `metadata.phone_moved_at` |
| 같은 계정이 다른 번호를 확인 | 새 번호로 바뀌고 옛 번호는 놓는다 | 그대로 | 옛 줄은 `changed` 로 닫는다 |
| 계정 없는 매장 손님 기록이 갖고 있던 번호 | 계정으로 | 옛 기록에 그대로 (가져오기는 L5 · L6) | 새 줄에 옛 기록과 `from_account=false` |
| 손님 계정을 아직 안 만든 로그인 | 아무 데도 안 적는다 | 그대로 | 답이 `phone_linked: false` |

## 어떻게 되나

- `/auth/verification/confirm` 이 성공하면, 답하기 전에 번호를 적는다. 적지 못하면 500 으로 답하고 아무것도 바뀌지 않는다. 그 코드는 이미 쓴 것이라 손님은 코드를 다시 받아야 한다.
- `linkVerifiedPhone` 은 부르는 쪽을 믿지 않고 `auth_verification` 에서 확인 여부를 직접 본다. Medusa 의 기본 확인 기능(`token`)으로 확인한 번호는 받지 않는다.
- 떼기 · 적기 · 기록이 한 트랜잭션이다. 거의 동시에 확인하면 더 늦게 확인한 쪽이 이긴다.
- 답에 `phone_linked` 를 더했다. 다른 계정에서 옮겨 왔다는 말은 하지 않는다.

## 고른 것

- 선택지: (A) 옮긴 기록을 손님 `metadata` 에 둔다 · (B) 새 표 `phone_link` 에 둔다.
- 채택: B. 손님에게 보일 시각(`phone_moved_at`)만 metadata 에 둔다.
- 이유: metadata 는 `/store/customers/me` 로 손님에게 그대로 보여, 상대 계정의 번호표(id)가 샌다. L5 도 누가 언제 그 번호를 가졌는지 줄로 읽어야 한다.

## 머지 전에 알 것

- 새 표 하나(`phone_link`)를 만드는 마이그레이션이 있다. 있던 표는 바꾸지 않는다.
- 매장 포인트가 있던 손님이 번호를 확인하면, L5 · L6 이 나오기 전까지 POS 에서 그 번호로 찾을 때 계정이 먼저 나온다. 옛 포인트는 옛 기록에 남아 있다. 그래서 **발송(L15)은 L5 · L6 뒤에 켜야 한다.** 지금은 발송이 꺼져 있어 일어나지 않는다.

## 시험 (진짜 Postgres · 가짜 발송기)

- `bash scripts/it.sh m1-1219-cr` → 종료 코드 0 · 11/11 (새 시험)
- `bash scripts/it.sh m1-1219-cn` → 0 · 17/17 (L3) · `bash scripts/it.sh m1-1219-o-wing` → 0 · 23/23 (온라인 주문 · L1)
- 미검증: 진짜 WhatsApp 발송, 운영 서버, 아직 머지 안 된 L2(#732)와 합친 상태

```
 precheck 요약  PASS=5  FAIL=0
  PASS: 머지 여부 (현재 브랜치는 미머지)
  PASS: origin/main 충돌 없음 · 최신 상태
  PASS: lint (바뀐 패키지 1개)
  PASS: typecheck
  PASS: 단위 테스트
```

🤖 Generated with [Claude Code](https://claude.com/claude-code)
````
