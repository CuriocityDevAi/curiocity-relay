M2-1219-JA · storeport #1045 새 head 16d89c6273f4f48e8b207e9d03e20b685725c52c · blocker 1/1 · 그 시험이 CI 에서 도는 자리 = `workflow-lint` 의 `actionlint` 잡(가벼운 러너 · 몇 초) · nit 4/5

**쉬운 말 결론**
1. 새 검사 한 줄이 깨뜨린 시험을 고쳤다(35/36 → 36/36). 이제 CI 설정이 바뀔 때마다 그 시험이 CI 에서 돌고, 이번 PR 에서 실제로 36/36 으로 돌았다.
2. 안내서에 주문 서버는 안전하다는 것(Kyu 확인)과, Wing 의 지켜볼 길(Watch Paths)은 비워 두라는 권고를 넣었다.
3. 머지만으로는 Wing 이 바뀌지 않는다. 머지 뒤 Kyu 가 안내서대로 Railway 의 칸 5개를 바꿔야 올라간다.

## 남은 것
- 무거운 검사 `heavy-mac-pos-shard (1)(2)` · `heavy-mac-cd` 는 리포트를 쓸 때(00:24 WIB) 아직 끝나지 않았다. 머지 전에 초록인지 봐야 한다.
- nit 1 은 일부러 고치지 않았다. iMac 이 꺼져 클라우드로 넘긴 실행에서 `wing-image` 까지 돌리면 하루 한도가 세지 않는 클라우드 잡이 생긴다. 까닭을 `ci.yml` 에 적었다.

## 바꾼 것 (파일 4개)
- `.github/workflows/ci.yml`: `wing-image` 의 `runs-on` 을 다른 가벼운 잡과 같은 줄로.
- `.github/workflows/workflow-lint.yml`: `light-fallback.test.sh` 를 한 단계로. 전에는 어느 워크플로도 이 시험을 부르지 않았다.
- `docs/runbooks/wing-deploy.md`: 주문 서버 확인 사실 · Watch Paths 비우기 권고 · nit 2(머지 직후 실패 하나는 정상) · nit 3(`RAILWAY_DOCKERFILE_PATH`) · nit 4(Custom Build / Start Command 확인).
- `docs/runbooks/railway-watch-paths.md`: nit 5. 2027-01-01 부터 화면의 칸이 정본이라고 적고, 빠진 길 둘을 목록에 넣었다.

가지: 일감에 "새 가지 M2-1219-JA"와 "M2-1219-IX 에 이어서"가 함께 있었다. 첫 줄이 "#1045 새 head"를 요구하므로 `M2-1219-IX` 에 이어서 올렸고, 새 PR 은 없다.

선택지: A. 시험만 도는 새 워크플로 · B. `workflow-lint` 에 한 단계 · C. `ci.yml` 의 필수 잡에 한 단계
채택: B
이유: CI 설정이 바뀔 때만 돌고, 비슷한 시험이 이미 그 자리에 있고, `ci.yml` 이 깨져도 돈다.

## 돌린 것
| 명령 | 종료 | 결과 |
|---|---|---|
| `bash .github/scripts/light-fallback.test.sh` (고치기 전) | 1 | 35/36 |
| 같은 시험 (고친 뒤 · 로컬) | 0 | 36/36 · 약 6초 |
| 같은 시험 (CI `actionlint` 잡 로그) | 초록 | 36/36 · 잡 전체 25초 |
| CI `wing-image` | 초록 | 1분 34초 |
| CI `markers-and-forbidden` · `route` · `changes-filter` · `check` · `docker-build-commerce-core` | 초록 | |
| `git push` (pre-push 포함) | 0 | 원격 커밋 = 내 HEAD 확인 |

- 타입 검사 · lint 는 따로 돌리지 않았다. 바뀐 것은 워크플로 2개와 문서 2개이고 TS/JS 는 0줄이다. 워크플로 문법은 CI 의 actionlint 가 봤다(로컬에는 없음).

## 내기 전에
- Railway 를 건드림: 아니다. Railway 명령과 화면을 쓰지 않았다.
- 무거운 CI 를 늘림: 아니다. 새 잡 0 · 가벼운 잡에 몇 초짜리 한 단계.
- 뿌리 railway.json 을 바꿈: 아니다. `git diff origin/main...HEAD --name-only` 에 없다.

## 미검증
- 진짜 Docker 로 굽기와 Railway 화면의 실제 칸. Watch Paths 를 비우면 건너뛰지 않는지도 Railway 에서 해 보지 못했다.
- iMac 이 꺼진 실제 상황의 넘김(가짜 `gh` 시험으로만 확인).

## 다음 일감으로
- `.github/scripts/route-heavy.test.sh` 가 로컬에서 빨강이다(100/134). 시험과 스크립트가 main 과 같은 파일이라 이 PR 탓이 아니다. 본 실패 4개는 모두 `too_many_specs_136` 때문에 클라우드 대신 iMac 으로 가는 것이었다. 나머지 30개의 까닭은 보지 않았다. 이 시험도 CI 가 돌리지 않는다.

이연 순증감: **+1** (새로 미룬 것 1 = `route-heavy.test.sh` 빨강 − 끝낸 미룬 것 0)
