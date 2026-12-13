M1-1214-C · 착지 · PR #297 · head 81a875adf3ebff10d6956998439037db7981017a

## 쉬운 말 결론
1. 설계심 서버의 로그에 폴더 경로 · 사용자 이름 · 주소에 든 번호가 더는 남지 않습니다. 고장 난 자리(파일 이름과 줄)와 까닭은 그대로 보입니다.
2. M3 가 짚은 두 곳 말고도 같은 종류가 더 있어 같이 고쳤습니다. 서버를 켤 때마다 폴더 경로가 찍히고 있었습니다.
3. 화면과 응답은 그대로입니다. Air 에는 머지 뒤 서버를 다시 켜야 적용되고, 이미 쌓인 옛 로그에는 경로가 남아 있으니 리포트로 그대로 옮기면 안 됩니다.

PR: https://github.com/CuriocityDevAi/curiocity-relay/pull/297

**오케가 볼 것**: 짚인 두 파일 밖도 건드렸습니다. REQ 3("같은 종류가 있으면 같이 고친다")에 따라 `serve.mjs` · `http-proxy.mjs` 의 로그 줄을 고쳤고, 가리는 함수를 모은 새 파일 `sim/core/observer/log-safe.mjs` 를 만들었습니다.

## 로그 전 / 후 (폴더는 `<폴더>` 로 가림)
```
전 [serve] POST /sim/paths/path/<번호 10자리>/delete 실패 — EACCES, Permission denied: '<폴더>/clone/.git/sim-channel.lock'
후 [serve] POST /sim/paths/path/#/delete?phone=#&#=# 실패 — Error EACCES mkdir 파일 sim-channel.lock @ sim/core/store/channel.mjs:53:10
전 [channel] commit 실패: fatal: <폴더>/clone/x <번호 10자리>: Permission denied
후 [channel] commit 실패: git 종료 1 · 권한 없음 @ sim/core/store/channel.mjs:633:43
전 [serve] inbox: <폴더>/inbox
후 [serve] inbox: ~/inbox
```

## 훑은 곳
| 자리 | 전 | 지금 |
|---|---|---|
| `routes/index.mjs` 주소표 실패 | 주소 · 오류 글 그대로 | 고침 |
| `channel.mjs` clone · commit 실패 5곳 | git 글 그대로 | 고침 (종료 코드 · 정해진 까닭 · 자리) |
| `serve.mjs` 켤 때 채널 작업 실패 2곳 | 오류 글 그대로 | 고침 |
| `serve.mjs` 켤 때 · 못 켤 때 찍는 폴더 줄 | 절대 경로 | 고침 (저장소 기준 · `~/…` · 그 밖은 이름만) |
| `serve.mjs` 못 잡은 오류로 꺼질 때 | Node 가 경로째 스택을 찍음 | 고침 (요약 한 줄 · 종료 코드 1 은 그대로) |
| `http-proxy.mjs` transform 실패 | 오류 글 그대로 | 고침 |
| `serve.mjs` #294 가 고친 4곳 | 이미 가림 | 함수만 옮김, 출력 같음 |
| push 실패 · 크기 경고 · 대기 건수 · 레인 · 프록시 주소 줄 | 정해진 글 · 숫자 | 해당 없음 |
| `channel.mjs` 중단된 작업 정리 2곳 | 되살림 이름에 시각 13자리 | 그대로 둠 (전화번호가 아니고 커밋을 되찾는 열쇠) |

로그가 아니라서 건드리지 않은 것: 500 응답의 `error` 글과 채널 결과의 `error` 글(화면으로 감)에는 경로가 남을 수 있습니다. `sim-inbox/last-use.json` 은 주소 경로를 그대로 적습니다.

## 선택
- 선택지: A 각 파일에 같은 함수를 복사 / B `serve.mjs` 에서 내보내기 / C 작은 모듈 하나(`observer/log-safe.mjs`)
- 채택: C
- 이유: `serve.mjs` 는 불러오면 서버가 켜지고, 복사하면 한쪽만 고쳐질 수 있습니다.

## 실측
- 재현(고치기 전 코드 · 임시 포트 · 시험용 채널): 새 시험 5개가 5개 모두 실패 · exit 1. 로그에 폴더 경로와 지어낸 번호가 그대로 찍힘.
- 고친 뒤: `node --test sim/core/build/__tests__/serve-log-mask.test.mjs` → 6/6 · exit 0 · 세 번 더 돌려도 exit 0. 여섯째 시험(소스의 로그 줄 검사)은 재현 뒤에 더해서 고치기 전 코드로는 안 돌렸습니다.
- 전체: `node --test 'sim/core/**/__tests__/*.test.mjs'` → 198 통과 · 0 실패.
- 응답 비교: 고치기 전 main 과 새 코드를 같은 데이터로 띄워 주소 21개(`/` · `?case=` 있는 것과 없는 것 · 경로 목록과 상세 · 없는 경로 지우기 등)를 비교 → 다른 것 0. 시각과 포트는 빼고 비교했습니다.
- CI: `charter` · `dup-gate` 성공. 열린 #289 · #291 · #296 과 `sim/` 파일 병합 충돌 없음.
- Air 상시 서버 · 실제 채널 · `ds on/off` 는 건드리지 않았습니다.

## 미검증
- 실제 브라우저로 걷기(playwright)와 응답 화면 열기는 안 돌렸습니다. 화면 파일은 바뀌지 않았습니다.
- 경로 · 정답지 commit 실패 3곳과 프록시 transform 실패는 실제로 고장 내 보지 않았고, 소스 검사 시험으로만 봤습니다.
- Air 에서의 실제 로그는 보지 않았습니다.

## 이연 순증감: 0
- 끝낸 것 1: 옛 로그의 경로(M3-1213-ZC 가 미룬 것).
- 새로 미룬 것 1: 500 응답과 채널 결과의 `error` 글에는 폴더 경로가 남을 수 있습니다. 로그가 아니라 화면으로 가는 글이라 "평소 화면 그대로"에 맞춰 두었습니다.
