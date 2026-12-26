M1-1219-GH · storeport #872 · head `ace774a80c21fb65483aa518b510dec3e8ca60a5` · nit 7 넣음

**쉬운 말 결론**
1. Chatwoot 띄우는 차례에서 헷갈리던 곳을 고쳤다. 번호 1 ~ 10 은 그대로다.
2. 달라진 것: DB 둘을 먼저 띄우고, 비밀번호를 미리 정하고, 끝에 내 계정으로 로그인해 본다. 로그인이 안 되면 남이 먼저 만든 것일 수 있으니 멈춘다.
3. Railway 에서 실제로 띄워 본 것은 아니다. Kyu 가 누르는 것이 처음이다.

🔴 **오케가 알 것: #872 에는 CI 가 돌지 않는다.** `ci.yml` 은 base 가 `main` 인 PR 에서만 도는데, 지시대로 base 가 `OKE-1226-G-next` 다. "CI 초록 뒤 머지" 를 이 PR 만으로는 볼 수 없다. 그 가지가 `main` 으로 가는 PR 에서 돈다.

PR: https://github.com/CuriocityDevAi/storeport/pull/872 (바탕은 발부의 25df430b 뒤에 커밋 하나가 더 붙은 b735e4d1)

## 달라진 단계 번호
- A-1: 이름을 문서대로(`Empty project`)
- A-3: Postgres · Redis 의 상한을 정하고 먼저 `Deploy`, 둘 다 초록이면 4번으로
- A-4: 여기부터 8번까지는 `Deploy` 를 누르지 않는다
- A-7: worker 는 0.75 GB 가 없으면 1 GB
- A-8: 돈 알림만 남음(DB 상한은 A-3 으로)
- A-9: `web` 이 빨강이면 `Redeploy` 한 번, 또 빨강이면 멈춤
- A-10: 비밀번호 규칙을 앞에, 6번 "로그인해 보기" 를 새로
- E: 프로젝트 지우는 곳 이름(`Danger` → `Delete Project`)
- 확인 도구: 막혀야 할 길을 GET 으로도 두드린다. 시험 3 더함
- nit 7 번째(포트 확인)는 리뷰가 그대로 둬도 된다고 해서 바꾸지 않았다

## 고른 것
- 선택지: DB 둘의 상한을 A-8 에 둔다 / A-3 으로 옮긴다
- 채택: A-3 으로 옮긴다(리뷰에는 없던 것)
- 이유: A-8 에 두면 A-9 에서 DB 가 web 과 같이 다시 떠 먼저 띄운 뜻이 없어질 수 있다. 상한 변경이 정말 다시 띄우는지는 미검증

## 스스로 깨뜨려 보기
- A 번호가 밀렸나: 앞뒤 번호를 뽑아 맞댐 → 1 ~ 10 같음
- 새 시험이 정말 잡나: 옛 도구로 돌림 → 새 시험 3 만 빨강
- M0-1219-FT(같은 문서의 D)와 겹치나: `git merge-tree` → 충돌 없음

## 돌린 것
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `node --test docs/careagent/whatsapp-test/check-door.test.mjs` | 0 | 18 통과 · 0 실패 |
| 같은 시험 + 옛 `check-door.sh` | 1 (바라던 빨강) | 15 통과 · 3 실패 |
| `bash -n` · `prettier --check` · `naming-check.sh` | 0 | |
| `git ls-remote origin M1-1219-GH` | 0 | 내 HEAD 와 같음 |

- 돌리지 않음: 타입 검사 · eslint(TypeScript 와 앱 코드 변경 없음) · `check:pr`(지시)
- 미검증: Railway 에서 띄우기 · 0.75 GB 로 뜨는지 · 진짜 `funnel`
- 진짜 AI · WhatsApp · 결제 0. 상시 서버는 건드리지 않았다.

## 이연 순증감
0 (새로 미룬 것 0 − 끝낸 미룬 것 0). 다음 일감으로: 없음
