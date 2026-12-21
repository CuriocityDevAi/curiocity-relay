M2-1219-CM · #729 · head fecde8678643e72f0b081dc14dde2bd0ab889c6b · blocker 1 고침 · CI 대기 중(2개 통과 · 3개 줄 서 있음 · 실패 0)

## 쉬운 말 결론
1. WhatsApp 링크의 맨 끝 글자만 바꿔도 열리던 구멍을 막았습니다. 이제 "쓸 수 없는 링크" 로 나오고, 진짜 링크는 그대로 쓸 수 있습니다.
2. #726 이 들어간 최신 main 을 합쳤고 충돌은 없었습니다. 폰 · 노트북 크기의 브라우저 시험 32개가 모두 통과했습니다.
3. 남은 것은 CI 가 끝나는 것과 리뷰가 그 한 줄을 다시 보는 것입니다. CI 줄이 밀려 있어 기다리지 않고 끝냈습니다.

## 바꾼 것
- `apps/wing/src/wing/talk-link/book.ts`: `openTalkLink` 첫 줄에서, 우리가 만든 글자 그대로가 아니면 두뇌에 묻지 않고 `invalid`.
- 조건식은 리뷰가 준 그대로입니다. CI 에서 시험할 수 있게 `rules.mjs` 의 `isUnaltered` 로 옮겼습니다.
- origin/main(1130b04f) 을 merge 했습니다. rebase · force push · `--no-verify` 는 쓰지 않았습니다.
- PR 본문: "#726 머지 뒤" 문구를 지우고, 끝 글자 줄 · 시험 수 · 검사 요약을 새로 적었습니다.
- nit 4개는 고치지 않았습니다. 한 줄짜리가 없습니다(글 네 언어 · DB 권한 · Docker · 사진).

## 내기 전에: 리뷰 재현 그대로
| 해 본 것 | 결과 |
| --- | --- |
| 단위 시험: 표 178 · 179 · 180자의 모든 자리 × 모든 글자 | 두뇌가 같은 링크로 읽는 것이 15 · 3 · 0개(리뷰 표와 같음), 모두 걸림. 이 시험의 표는 지어낸 바이트 |
| 브라우저 + 진짜 Postgres: 진짜로 만든 표 세 길이에서 그 15 · 3개를 모두 누름 | 모두 "쓸 수 없는 링크". 그 뒤 진짜 링크는 이어짐 |
| 막는 줄을 빼고 다시 빌드해 같은 시험 | 실패(기대 invalid, 실제 linked). 시험이 구멍을 잡는 것을 확인하고 줄을 되돌림 |

## 실측
| 명령 | 종료 코드 | 합계 |
| --- | --- | --- |
| `bash e2e/run.sh talk-link.spec.ts` | 따로 적지 않음 | 32 passed, 실패 0 |
| 같은 시험, 막는 줄을 뺀 것(`-g "글자"`) | 1 | 2 failed · 2 passed (기대한 실패) |
| `pnpm run check:pr` | 0 | PASS 5 · FAIL 0, Wing 단위 시험 139개 통과 |
| `git push origin M2-1219-CK` (push 전 검사 포함) | 출력을 `tail` 로 이어 못 봄 | `git ls-remote` 의 원격 커밋 = 내 HEAD |

- 로그: `/private/tmp/claude-501/s/207796329244/scratchpad/` 의 `e2e.log` · `e2e-red.log` · `check.log` (임시 폴더라 지워질 수 있음)
- CI: `check` · `route` 통과. `changes-filter` · `docker-build-commerce-core` · `markers-and-forbidden` 대기(23:43 JST).
- 시험용 DB 와 서버는 새로 만들어 쓰고 치웠습니다. 진짜 AI · WhatsApp · 결제 호출 0.

## 미검증
- CI 의 남은 3개와, `ci` 가 그 뒤에 여는 시험들.
- 진짜 폰, WhatsApp 앱 안의 브라우저.

## 고른 것
- 선택지: A `book.ts` 에 조건식을 바로 씀 · B `rules.mjs` 의 함수로 두고 `book.ts` 첫 줄에서 부름 · C 두뇌에서 막음.
- 채택: B.
- 이유: `book.ts` 는 서버 전용이라 단위 시험이 못 부르고, 걷기 시험은 CI 에서 돌지 않습니다. C 는 이번 범위 밖입니다.

## 다음 일감으로
- 두뇌의 `sealer.open` 은 여전히 끝 글자의 남는 비트를 무시합니다. Wing 이 아닌 곳에서 `openLink` 를 부르게 되면 거기에도 같은 확인이 필요합니다.

이연 순증감: +1 (새로 미룸 1: 위 두뇌 쪽 확인 · 끝낸 미룬 것 0)
