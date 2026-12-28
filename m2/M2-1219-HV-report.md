M2-1219-HV · storeport #970 · head 174518de · 새 워크플로(손으로만 · 굽기만) · Dockerfile(그대로 · 굽기 미검증) · `gh workflow run careagent-image.yml --ref main`

**쉬운 말 결론**
1. 상담봇 상자를 GitHub 의 기계가 미리 한 번 구워 보는 단추를 만들었다. 올리지 않고, 비밀값도 쓰지 않고, 저절로 돌지도 않는다.
2. 진짜 굽기는 아직 안 했다. 대신 이 맥에서 Docker 없이 같은 차례를 흉내 내 보니 끝까지 됐고, Dockerfile 에서 고칠 곳은 찾지 못했다.
3. 🔴 이 단추는 파일이 `main` 에 들어가야 눌린다. `OKE-1226-G-next` 에 머지한 것만으로는 GitHub 이 받아 주지 않는다(404 로 확인).

## 오케가 할 일

- #970 이 `OKE-1226-G-next` 를 거쳐 `main` 에 들어간 뒤 맨 위의 한 줄을 한 번 친다. 최대 15분에서 끊긴다.
- 초록이면 `docs/careagent/go-live.md` 의 "상자 굽기" 칸을 채운다. 빨강이면 "굽기" 단계의 끝 40줄을 허브에 준다.
- 🔴 이 PR 에는 CI 체크가 하나도 안 떴다. `ci.yml` 과 `workflow-lint` 가 base 가 `main` 인 PR 에서만 돌기 때문이다. 확인은 아래에 손으로 돌린 것뿐이다.

## 한 것

- `.github/workflows/careagent-image.yml`(새 파일)
  - 저장소 뿌리에서 `railway.json` 이 가리키는 Dockerfile 로 굽는다.
  - 설정과 네트워크 없이 띄워, 시작 명령과 `migrate` 가 "빠졌다" 는 까닭으로 종료 1 하는지 본다.
  - 상자 안의 마이그레이션 파일이 저장소와 같은지 본다.
- `apps/careagent-brain/tests/serve-migrate.test.ts`: 위 워크플로의 약속 셋을 지키는 시험 하나
- `docs/careagent/go-live.md`: 상자 굽기 줄에 이 워크플로를 적음
- `docs/feature-map.yaml`: `.github/workflows/**` 가 이미 덮어 고치지 않음

## 내기 전에

- [x] 저절로 돌아 CI 한도를 씀: 아니다. 켜는 때가 `workflow_dispatch` 하나다. `pull_request` 를 일부러 넣으니 시험이 빨강. 이 워크플로는 돌리지 않았다.
- [x] 상자를 어딘가에 올림: 아니다. `docker push` 를 일부러 넣으니 시험이 빨강.
- [x] 비밀값을 씀: 아니다. 비밀값을 일부러 넣으니 시험이 빨강.

## 돌려 본 것

| 무엇 | 결과 |
| --- | --- |
| 바탕 52c71047 에서 `vitest run tests/go-live-guide.test.ts tests/serve-migrate.test.ts` | 종료 0 · 12 passed |
| 고친 뒤 같은 명령 | 종료 0 · 13 passed |
| 흉내: Dockerfile 의 `pnpm install` 두 번(Node 20.20.2 · pnpm 9.15.0) | 둘 다 종료 0 |
| 흉내: 세 명령 묶기, 띄울 때 쓰는 꾸러미만 두고 띄우기 | 묶임 · 셋 다 설정이 없으면 종료 1. 시작 명령과 `migrate` 는 "빠졌다", 설정 명령은 쓰는 법을 말함 |
| 워크플로의 확인 두 단계를 흉내 상자에 돌림 | 종료 0 |
| `pg` · `migrate.js` · SQL 하나를 각각 뺌 | 셋 다 빨강 |
| `actionlint` 1.7.12, 모든 워크플로 (`workflow-lint` 와 같이 shellcheck 없이) | 종료 0 |
| 두뇌 `typecheck` · prettier · naming-check · pre-push | 통과 |
| `git ls-remote origin M2-1219-HV` | 내 HEAD 와 같음 |

- **미검증**: 진짜 `docker build` · 리눅스(alpine)에서의 설치와 묶기 · 워크플로를 GitHub 에서 돌리기
- lint: 두뇌 꾸러미에 `lint` 명령이 없어 돌린 것이 없다. `check:pr` 는 지시대로 돌리지 않았다.

## 고른 것

- 선택지: 가) 워크플로만 · 나) 워크플로 + 시험 하나 · 다) 임시 Postgres 까지 붙여 `migrate` 를 끝까지
- 채택: 나. [BUILD] 목록에 없던 시험 파일 하나를 더 고쳤다.
- 이유: 상시 조항이 기계가 볼 수 있는 것은 시험으로 넣으라고 한다. 다의 `migrate` 동작은 있는 시험이 이미 임시 Postgres 로 본다.

## 이연 순증감

- **+1**: 새로 미룬 것 1(`main` 에 들어간 뒤 한 번 돌리기) − 끝낸 것 0. 상자 굽기 자체는 그 한 번이 초록이어야 끝난다.

## 다음 일감으로

- 없음
