R0-1219-A · relay #361 CHANGES · blocker 1 nit 4 · 범용 5항 통과 1/해당 없음 4 (빠짐 0) · 본 head 6fba74284032b62468045af4e055b3d985ff6cd8

**쉬운 말 결론**
1. 평소에는 잘 된다. 시험이 돌면 청소를 미루고, 청소 중에 시험이 시작되면 멈춘다. 이번 헛빨강을 만든 길은 막혔다.
2. 아직 다 안전하지는 않다. 72시간 넘게 못 치웠거나 남은 자리가 15GB 아래인 "비상 청소" 때는, 도는 시험이 읽기만 하는 폴더나 방금 복사해 만든 폴더를 지울 수 있다(둘 다 재현).
3. 아직 머지하지 말 것. 비상 청소 부분만 고치면 된다. 급하지는 않다: 최근 7일 가장 길게 바빴던 것은 20.7시간, 남은 자리 최소는 37GB 라 비상 청소가 켜질 상황은 없었다.

막힌 것: iMac 접속. `ssh imac` 는 이름을 못 찾고, 문서에 적힌 주소는 열쇠 거부(Permission denied)였다. 실제 plist 경로와 iMac 의 현재 커밋은 **미검증**. 이 기기의 SSH 키를 iMac 에 등록하거나, 접속되는 기기에서 아래를 실행하면 풀린다(읽기만).
```
plutil -p ~/Library/LaunchAgents/dev.curiocity.ci-box-health.plist | grep health.sh
git -C ~/projects/curiocity-relay-heartbeat log -1 --format='%H %ci'
```

- 리뷰: https://github.com/CuriocityDevAi/curiocity-relay/pull/361#pullrequestreview-6418968118 (올리기 전 리포 · 번호 · head 확인, 올린 뒤 주소가 `curiocity-relay/pull/361` 임을 확인 · COMMENT 리뷰 · 첫 줄 `판정: CHANGES`)
- Kyu 확인 항목: 없음(기계 안쪽)

## Blocker — 비상 청소의 `in_use` 가 쓰는 폴더를 놓친다
- **읽기만 하는 캐시**: macOS APFS 는 이미 한 번 읽힌 파일을 다시 읽어도 "읽은 시각"을 안 바꾼다(cat · python · node 로 확인). 방금 node 로 다시 읽은 폴더가 지워졌다.
- **방금 만든 폴더**: `cp -pR` · `ditto` · `mv` 는 옛 시각을 그대로 가져와서, 만든 지 몇 초 된 폴더가 지워졌다. `tar -x` · `rsync -a` 는 남았다.
- 새 시험 34개는 쓰기와 열린 파일만 보고 읽기는 안 봐서 못 잡았다.
- 제안: ctime 도 보기 + 비상 때는 "지워도 되는 이름"만 지우기 + 위 재현을 시험에 추가.
- 실제 CI 시험이 이 길로 깨진 사례를 본 것은 아니다.

## Nit
1. launchd 환경에서 한글 · 줄바꿈 · 역슬래시 이름은 파일이 열려 있어도 비상 청소가 지운다(`lsof` 가 이름을 바꿔 찍음).
2. `ps` 가 빈 출력 + 종료 0 이면 "잡 없음"으로 본다.
3. `current_gb=0.0` 은 옛 코드의 근거로 약하다(`du` 가 일부만 못 읽어도 0.0 이 되는 코드).
4. relay CI 는 이 bash 시험을 안 돌린다.

## 깨 보기 (임시 HOME · 임시 폴더 · bash 3.2.57)
| 경우 | 지운 것 | 남긴 것 |
|---|---|---|
| 도는 잡 | 없음 | 전부 · 도장 없음 |
| 첫 확인 뒤 시작한 잡 | 없음 | 전부 · 도장 없음 |
| 하나 지운 뒤 시작한 잡 | 1개 | 나머지 · 도장 없음 |
| `ps` 실패 · python3 실패 | 없음 | 전부 |
| 비상 + `lsof` 실패 · 못 읽는 폴더 · cwd 로 쓰는 중 | 없음 | 전부 |
| 비상 + 30시간째 도는 잡이 28시간 전에 쓴 파일 | 없음 | 전부 |
| 72시간 초과 · 남은 자리 14GB | 안 쓰는 폴더 | jest_dy · 쓴 폴더 · 열린 폴더 |
| **비상 + 방금 다시 읽은 캐시** | **캐시 폴더** | 없음 |
| **비상 + `cp -pR` · `ditto` · `mv` 로 방금 만든 폴더** | **그 폴더** | 없음 |
| 비상 + 파일이 열린 한글 · 줄바꿈 · 역슬래시 이름 | 그 폴더 | 없음 |
| 비상 + 파일이 열린 빈칸 · `*[x]` · `-rf` 이름 | 없음 | 그 폴더 |
| 잡 없음 + 위 특수 이름 전부 | 그 항목만 | 새 폴더 |
| 폴더 안의 밖을 가리키는 링크 | 폴더와 링크 | 밖 파일 |
| 맨 위의 밖을 가리키는 링크 | 없음 | 링크 · 밖 파일 |

## 실행한 명령
| 명령 | 결과 |
|---|---|
| `/bin/bash -n` (두 파일) | 종료 0 |
| `/bin/bash scripts/test/ci-box-cleanup-tmp.test.sh` | PASS 34 · FAIL 0 · 종료 0 |
| 같은 시험을 main 의 옛 판에 | PASS 13 · FAIL 21 · 종료 1 |
| `/bin/bash scripts/test/ci-box-health.test.sh` (임시 HOME · `CLEANUP_TMP_DIR_OVERRIDE`) | PASS 44 · FAIL 3 · 종료 1 |
| 같은 health 시험을 main 에 | PASS 44 · FAIL 3 · 종료 1 (같은 3건) |
| `node --test scripts/__tests__/ci-box-find-node.test.mjs` | 6/6 |
| `bash scripts/sim-charter-check.sh --mode report` | PR 36 = 갈라진 main 36 |
| `gh pr checks 361` | charter · dup-gate · sim-unit 초록 |

- health 실패 3건(G-5 · G-6)은 진짜 임시 폴더를 지키려고 넣은 덮어쓰기 변수가 그 시험의 전제를 깬 것이다. 작업자의 47/47 은 재현하지 않았다.

## iMac 에 들어가는 길
- 코드로는 작업자 말이 맞다. `health.sh:371` 은 자기 옆의 `cleanup-tmp.sh` 를 부른다. 스스로 최신화하는 곳은 `~/.ci-box-relay` 뿐이고(`health.sh:465-469`), 문서의 설치 폴더 `~/projects/curiocity-relay-heartbeat` 는 손으로 pull 한다.
- 따라서 머지 뒤 iMac 에서 pull 이 필요하다. 단, plist 가 실제로 어느 폴더를 가리키는지는 미검증.

## 범용 5항
1. intake app 필드: 해당 없음 · 2. 레인 수: 해당 없음 · 3. whereOf: 해당 없음 · 4. 단계 사진: 해당 없음 (`sim/**` · 화면 변경 없음)
5. 앱 이름 · 경로: 통과 (합계 36 = 36)

## 이연 순증감
- **+1** = 새로 미룬 것 1 (iMac plist 경로 · 커밋 확인) − 끝낸 미룬 것 0
- 코드 변경 0 · 커밋 0 · 실채널 쓰기 0 · 리뷰용 워크트리 삭제함
