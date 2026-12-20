M3-1219-AA · storeport #649 · head 90bc6004bfdf6ecb2cfaf006be82985510070144 · 충돌 파일 2개 · 충돌 풀기 밖의 변경(메뉴 글 4줄) · 로컬 빌드 · 시험 초록

**쉬운 말 결론**
1. 관리자 화면 틀(#649)과 main 의 충돌을 풀어 올렸습니다. GitHub 도 이제 충돌이 없다고 봅니다.
2. 충돌 풀기 말고는 리뷰가 권한 쉬운 메뉴 이름 4개만 바꿨습니다. 봇 두뇌와 contracts 코드는 이 PR 에서 바뀌지 않습니다.
3. 로컬 시험은 모두 통과했습니다. 새 head 의 CI 는 리포트를 쓸 때 아직 도는 중이라, 초록을 본 뒤 머지하면 됩니다.

## 충돌과 푼 방법
합친 main: `11ba4554` · 합치기 커밋 `63667dc`

| 파일 | 푼 방법 |
| --- | --- |
| `.github/actions/heavy-steps/action.yml` (2곳) | 두 쪽 다 남김. `careagent-admin` 과 `careagent-brain` 의 시험 단계, 실패를 모으는 줄도 둘 다 |
| `pnpm-lock.yaml` | main 것을 받은 뒤 `pnpm install` 로 다시 만듦. 손으로 고친 줄 없음 |

## 메뉴 글 4줄 (`apps/careagent-admin/src/text.ts` · 커밋 `90bc600`)
| 자리 | 전 | 지금 |
| --- | --- | --- |
| 묶음 | 대상 | 답하는 방식 |
| 묶음 | 성격 · AI | 봇 운영 |
| 묶음 | 넘기기 | 사람이 할 일 |
| 화면 | 기록 | 설정 바꾼 기록 |

폰 폭 375 에서 아래 메뉴 네 개가 한 줄에 들어가는 것을 사진으로 봤다.

## 시험 증거
| 명령 | 종료 코드 | 결과 |
| --- | --- | --- |
| `pnpm install` | 0 | 잠금 파일 다시 만듦 |
| `pnpm install --frozen-lockfile --lockfile-only` | 0 | 잠금 파일과 부품 목록이 맞음 |
| careagent-admin `typecheck` · `build` | 0 · 0 | 성공 |
| careagent-admin `test` | 0 | 48/48 |
| careagent-admin `ADMIN_PORT=4331 playwright test` | 0 | 8/8 |
| careagent-brain `typecheck` + `test` | 0 | 322/322 |
| careagent-contracts `typecheck` + `test` | 0 | 111/111 |
| `scripts/naming-check.sh` | 0 | PASS |
| `scripts/precheck.sh` | 0 | PASS 5 · FAIL 0 (이 앱에는 lint 명령이 없어 lint 는 실제로 돈 것이 없음) |
| `feature-map-check.mjs --json --diff <바뀐 파일>` (CI 방식) | 0 | 통과 |
| `feature-map-check.mjs` (전체) | 1 | main 에서도 똑같이 1. 원래 있던 미분류 파일 4개 때문이고 이 PR 이 늘린 것은 0 |
| `git push` (pre-push 에서 `pnpm -r test`) | push 됨 | 훅을 건너뛰지 않았다. 앱별 숫자는 따로 남기지 않음 |

- 사진 · 로그: `/Users/kyu.lee/curiocity-live/m3-1219-aa-shots/` (`frame-375.png` · `frame-1280.png` 은 새 메뉴 이름)
- 진짜 AI · WhatsApp · 결제 호출 0. 실채널 · 설계심 서버 · 러너 폴더에 쓴 것 0.
- PR 본문에 "고침" 절을 넣었다. 새 PR 은 열지 않았고 머지하지 않았다.

## 남은 것
- PR 에 들어 있는 사진 두 장(`apps/careagent-admin/screenshots/`)은 옛 메뉴 이름이다. "글 파일만"이라는 범위를 지켜 바꾸지 않았다. 브라우저 시험을 돌리면 새로 찍힌다.
- 리뷰 nit N1 · N2 · N3 · N4 · N6 은 그대로다. N1 · N2 는 일감 8 · 9 보다 먼저 고쳐야 한다.

## 이연 순증감
**+1** (새로 미룬 것 1: 사진 두 장 갈기 · 끝낸 미룬 것 0. 메뉴 이름 N5 는 끝냈지만 앞 리포트가 미룬 것으로 세지 않았다)

## 미검증
- 새 head 의 CI 결과(리포트 쓸 때 대기 중)
- 실제 폰
