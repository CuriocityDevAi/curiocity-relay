M0-1219-H · storeport #622 APPROVE · blocker 0 nit 4 · 범용 5항 통과 0/해당 없음 5 (빠짐 0) · 본 head 92cf8cc6bfcb33ee54dd806913e154d0b6773ee8

## 쉬운 말 결론
1. 정말 된다. 새 Claude Code 세션에서 Medusa 공식 설명서 3개가 다 보이고, 대신 넣은 문서 검색 주소도 답을 준다.
2. 안전하다. 23개 파일을 끝까지 읽었고 자료를 밖으로 보내거나 권한을 넓히는 지시는 없다. 원본과 한 글자도 다르지 않고 앱 코드는 0줄이다.
3. 머지해도 된다. 고치면 좋은 것 4개는 안내문에 한 줄씩 더하는 정도다.

Kyu 확인 항목: 화면 변화 없음.

## 리뷰 주소
- https://github.com/CuriocityDevAi/storeport/pull/622#pullrequestreview-6425089036
- 올린 뒤 다시 조회해 `storeport/pull/622` · 본 head · 첫 줄 `판정: APPROVE` 를 확인했다. 같은 계정이라 APPROVE 가 막혀(422) COMMENT 로 올렸다.

## 요청별 결과
| 요청 | 결과 |
|---|---|
| 1. 전부 읽기 | 원문 23개 + 안내문 · CLAUDE.md · feature-map 변경을 읽음. 위험한 지시 0 |
| 2. MCP 를 뺀 이유 | 맞다. 의견 전송 도구(`submit_medusa_feedback`)가 있고, `context` 칸이 사용자 요청 원문과 불만 신호를 적으라고 권한다. 대신 넣은 검색 주소는 적은 검색어만 보낸다 |
| 3. 원본과 같은가 | 고정 커밋 `e56ec9fdccfe1431f1a8625d80ba19b6ad5739c0` 과 3개 폴더 비교. 바꾼 곳 0 |
| 4. 새 세션 | 스킬 3개가 Project 로 보임 · 비용 0 |

## 스킬이 시키는 명령 · 주소 · 파일 쓰기
| 종류 | 내용 | 판단 |
|---|---|---|
| DB 변경 | `npx medusa db:generate` · `db:migrate`("빼먹지 말라") | 시험 DB 에서만 돌리라고 안내문이 덮어 적음 |
| 설치 | `pnpm add @tanstack/react-query` · `react-router-dom` · ESLint 추가 권유 | 일감에 있을 때만이라고 적음. 앞의 둘은 commerce-core 에 이미 있음 |
| 실행 · 검사 | `npm run build` · `npm run dev` · `npx medusa lint` · `npx medusa develop` | 로컬 |
| 호출 | `curl -X POST http://localhost:9000/...` 예시 2개 | 로컬 · 자리표시자 토큰 |
| 바깥 주소 | `crontab.guru` · JS SDK 문서 | 참고 링크 |
| 파일 쓰기 | `src/modules` · `src/workflows` · `src/api` · `src/links` · `src/jobs` · `src/subscribers` · `src/admin` · `medusa-config.ts` | 프로젝트 안의 코드 작성 안내 |

## nit 4 (머지를 막지 않음)
1. 스킬은 모듈 이름이 반드시 camelCase 라고 한다. 우리는 `pos_settings` 같은 snake_case 다. 기존 이름을 바꾸지 말라는 한 줄을 권한다. PUT/PATCH 금지도 같다(이미 쓰는 곳 13개).
2. 스킬이 권하는 `keepPreviousData: true` 는 TanStack Query v5 에서 없어진 옵션이다. 우리는 5.64.2 다.
3. 스킬 3개가 넣지 않은 MCP 를 쓰라고 안내한다. "새로 붙이지 말고 검색 주소로 대신한다"까지 적으면 더 분명하다.
4. 예시 2곳이 손님 이메일을 로그에 남긴다. 따라 하지 말라는 한 줄을 권한다.

## 실측
| 명령 | 결과 |
|---|---|
| `shasum -a 256 -c medusa-upstream.sha256` | 23개 · 다름 0 |
| `diff -r` (고정 커밋 원본과 3개 폴더) | 다름 0 |
| 숨은 글자 · 실행 파일 · 심볼릭 링크 검사 | 0 |
| MCP `initialize` · `tools/list` (도구 실행은 안 함) | 도구 8개 · 전송 도구 1개 |
| `curl -sG .../agents/search` | 200 · text/markdown · 10,063 바이트 · 쿠키 없음 |
| 공식 문서 `query.md` | 다른 모듈 칸 거르기는 v2.18.0 부터라고 적혀 있음 |
| 설치된 2.17.2 코드 검색 | `inventory-level.*` 짧은 이름 이벤트 없음 |
| `claude -p "/context"` | exit 0 · 스킬 3개 · 비용 0 |
| `bash scripts/naming-check.sh` | PASS |
| PR CI | 통과 4 · 건너뜀 3 · 실패 0 · 머지 충돌 없음 |

- 시험 합계: 앱 시험은 다시 돌리지 않았다(앱 코드 0줄).
- 미검증: 스킬을 써서 실제 코드를 짜는 것(진짜 LLM 호출 0 조건).
- 범용 5항은 설계심용 점검표라 이 PR 에는 모두 해당 없음으로 적었다.
- 코드 수정 0 · 실채널 · 상시 서버 · Air 설치본 쓰기 0. 리뷰용 워크트리는 지웠다.

## 이연 순증감
0 (새로 미룬 것 0 · 끝낸 것 0). 작업자가 남긴 "storeport 공개 전 스킬 사용권 확인" 1건은 그대로다.
