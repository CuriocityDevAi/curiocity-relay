R0-1219-JU · storeport #938 · head c2ca2cb7 · 두 곳 로그인 우선으로 바꿈 · 전환 때 할 일 3

## 쉬운 말 결론
1. storeport CI 가 relay 를 읽는 두 곳(손님 화면 명세 대조 · 하루 추가 할당)이 이제 로그인으로 먼저 읽고, 안 되면 지금처럼 공개 주소로 읽습니다.
2. 추가 할당을 못 읽으면 조용히 0 으로 가지 않고 경고 한 줄을 남깁니다. CI 결과(종료 코드)는 전과 같습니다.
3. relay 는 그대로 공개입니다. 비공개로 바꾸기 전에 읽기 전용 열쇠를 storeport 에 먼저 넣어야 합니다.

**남은 구멍**: GitHub 위의 실제 CI 는 아직 못 돌려 봤습니다(미검증). storeport CI 는 main 으로 가는 PR 에서만 도는데, 이 PR 은 지시대로 `OKE-1226-G-next` 로 열었습니다.

## 전환하는 날 할 일 (Kyu 나 오케)
1. 바꾸기 전: relay 하나만 · Contents 읽기만 되는 열쇠를 만든다.
2. 바꾸기 전: storeport Actions secrets 에 `RELAY_READ_TOKEN` 이름으로 넣는다. (12-28 확인: 아직 없음)
3. 바꾼 뒤: 손님 화면을 건드린 CI 한 번에서 `명세 로드: login:` 이 있고 추가 할당 경고가 없는지 본다.

열쇠가 만료되면 명세 대조는 빨강, 추가 할당은 0 + 경고가 됩니다.

## 바뀐 것
- `scripts/spec-guard-cd-audit.mjs`: 로컬 폴더 → 로그인 → 공개 주소. 다 실패하면 전처럼 종료 1.
- `.github/scripts/route-heavy.sh`: 로그인 → 공개 주소 → 0 + 경고. (일감에는 `scripts/route-heavy.sh` 로 적혀 있으나 실제 자리는 여기)
- 일감의 "건드릴 파일" 밖 4개:
  - `ci.yml` · `light-cloud-fallback.yml` · `heavy-steps/action.yml`: 열쇠를 넘기는 줄. PR 본문 맨 위에 적음.
  - `light-fallback.sh`: 경고를 버리던 부분을 없앰.
- 새로 안 것: iMac 의 heavy-mac-cd 잡은 HOME 을 바꿔서 로컬 relay 폴더를 못 찾습니다. 그래서 클라우드뿐 아니라 이 잡도 비공개 뒤 빨강이 될 자리였고, 같이 막았습니다.

## 돌려 본 것
| 명령 | 결과 |
|---|---|
| `node --test scripts/spec-guard-cd-audit.test.mjs` (새 시험) | 5/5 |
| `bash .github/scripts/route-heavy.test.sh` | 종료 0 · 134/134 |
| `bash .github/scripts/route-heavy.sh --test` | 20/20 |
| `bash .github/scripts/light-fallback.test.sh` | 36/36 |
| `node --test .github/scripts/careagent-filter.test.mjs` | 4/4 |
| 진짜 relay 로 명세 대조 (열쇠 있음 · 틀린 열쇠 · 없음) | 셋 다 종료 0 · 21개 ID · FAIL 0 · 옛 스크립트와 같음 |
| 진짜 relay 로 `--quota` (옳은 열쇠 · 틀린 열쇠) | 둘 다 종료 0 · `0 8 false` · 틀린 열쇠일 때만 경고 |

push 뒤 `git ls-remote` 의 원격 커밋 = 내 HEAD (c2ca2cb7).

## 내기 전에
- 오늘 CI 가 새로 빨개짐: 위의 진짜 읽기에서 종료 코드와 결과가 전과 같음. YAML 파싱 · `bash -n` 통과. GitHub 위의 실행은 **미검증**.
- 열쇠 값이 로그에 나옴: 시험과 진짜 실행의 로그에서 열쇠 값을 찾아 0건. 형식이 깨진 열쇠도 시험함.

## 미검증 · 안 돌린 것
- GitHub Actions 위의 실제 실행, 진짜 비공개 relay 읽기(지금은 공개라 404 흉내로만 확인).
- 타입 검사 · lint: 바뀐 파일이 셸 · mjs · yml 뿐이라 패키지 검사의 대상이 아니어서 안 돌림. `check:pr` 는 일감 지시대로 안 돌림.

## 고른 것
- 선택지: (A) 로컬 폴더보다도 로그인을 먼저 · (B) 로컬 폴더 → 로그인 → 공개 주소
- 채택: B
- 이유: 로컬 폴더가 있는 기계의 오늘 동작이 그대로 남음

## 다음 일감으로
- `route-heavy.test.sh` · `light-fallback.test.sh` 와 새 시험은 CI 에 걸려 있지 않아 손으로 돌려야 합니다. (앞의 둘은 전부터 그랬음)

이연 순증감: 0 (새로 미룬 것 1 = GitHub 위 실제 실행 확인 · 끝낸 것 1 = R0-1219-IU 가 남긴 storeport 읽기 준비)
