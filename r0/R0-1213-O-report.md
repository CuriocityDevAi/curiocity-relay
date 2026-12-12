R0-1213-O · fork #353 · APPROVE · blocker 0 · nit 3

**쉬운 말 결론**
- 시험 서버는 이제 실행마다 정해진 코드 하나로만 뜹니다. storeport main 에 머지가 들어와도 덮어써지는 폴더를 더는 쓰지 않습니다.
- 밤사이 머지가 모두 든 storeport main(`bcd6354`)과 이 브랜치의 POS 로 돌려 9개 통과 · 1개 건너뜀이 나왔습니다.
- 시험 도중 취소해도 서버와 폴더 정리 단계가 돌았고, 바로 다음 실행도 초록이었습니다. 대가는 실행당 약 50초입니다.

대상 head `e8f8d19`

## REQ 1 · 실행 결과
| 실행 | 조건 | 결과 | 잡 시간 |
|---|---|---|---|
| 49037965386 | `storeport_sha=bcd6354c…` 지정 | **9 passed · 1 skipped** · 시작과 끝 서버 같음(commerce-core pid 94801) | 227초 |
| 49038371056 | SHA 미지정 · 시험 중 일부러 취소 | cancelled · 정리 단계 success | - |
| 49038711728 | SHA 미지정 · 취소 직후 실행 | **9 passed · 1 skipped** · 시작과 끝 서버 같음(pid 1545) | 232초 |

SHA 미지정 두 실행도 로그에 `요청 sha=bcd6354… (시작 시각의 main)` 이 찍혔습니다. 실행 직전과 리뷰 끝의 storeport main 은 둘 다 `bcd6354` 였습니다.

## 서버 고정: 통과
- 받는 곳은 GitHub clone, 두는 곳은 `$RUNNER_TEMP/storeport-<run>-<attempt>` 입니다(`e2e-cd-pos.yml:123,136`). SHA 로 checkout 하고(`:152`) 그 경로를 `STOREPORT_PATH` 로 넘깁니다(`:157`).
- SHA 미지정이면 방금 받은 clone 의 `origin/main` SHA 로 고정합니다(`:141-146`). 못 찾는 SHA 는 실패합니다(`:148-151`).
- `~/ci-mirror` 를 읽는 코드는 fork 에 없습니다. 남은 것은 주석뿐입니다(`:6,23,24`).
- 검사는 포트 9000 · 8082 · 4321 을 듣는 프로세스의 pid · 작업 폴더 · 그 폴더의 git HEAD 를 시작과 끝에 비교합니다(`start-test-env.sh:249-283`). 시험이 빨강이어도 돕니다(`e2e-cd-pos.yml:187`).
- 스크립트 사본과 가짜 서버로 직접 확인한 종료 코드:

| 상황 | exit |
|---|---|
| 그대로 | 0 |
| 서버 재시작 | 1 |
| 폴더 SHA 이동 | 1 |
| 서버 없음 | 1 |
| 남의 서버가 포트 사용 | 1 |
| 파일만 바뀌고 pid · HEAD 는 그대로 | 0 (못 잡음) |

마지막 줄은 막을 이유가 못 됩니다. `medusa develop` 은 감시 대상 파일이 바뀌면 자식 서버를 다시 띄워 pid 가 달라지고, 이제 이 폴더에 쓰는 다른 잡도 없습니다.

## 정리
| 대상 | 성공 | 취소 | 러너가 강제로 죽음 |
|---|---|---|---|
| clone · 빌드 폴더 | `always()` 단계에서 삭제(`:201-206`) | 실행 49038371056 에서 단계 success | 러너가 `_temp` 를 비우는 동작에 의존 · 미검증 |
| 서버 · 포트 | `down` 이 종료 | 종료 로그 3건, 다음 실행이 같은 포트로 정상 기동 | 미검증 |
| DB `test_meros` | 남음. 이름이 하나라 쌓이지 않고 다음 실행이 새로 만듦(`start-test-env.sh:71-77`) | 같음 | 미검증 |

- 실패한 실행도 같은 `always()` 단계를 탑니다. 이번에 일부러 실패시켜 보지는 않았습니다.
- 디스크: iMac 여유는 첫 실행 전 75GB, 첫 실행 뒤 76GB 였습니다(heartbeat, 1GB 단위). 실행당 정확한 사용량은 재지 못했습니다. Air 의 storeport 사본은 `node_modules` 1.9GB · `.git` 21MB 입니다.
- 새로 남는 것: Metro 파일 목록 캐시가 폴더 경로별로 생겨 실행마다 파일이 하나씩 늘 수 있습니다(Air 의 같은 종류는 1.4~5.4MB). iMac 의 하루 1회 `$TMPDIR` 정리 대상 위치이지만 iMac 에서 직접 보지는 않았습니다.

## 겹침
| 상대 | 같은 시간에 도는가 | 포트 · DB | 판정 |
|---|---|---|---|
| 다른 e2e-cd-pos | 아니오. `concurrency` 로 1개씩(`:75-77`) | 이름은 고정, 폴더만 실행별 | 안전 |
| fork `playwright` 잡 | 온라인인 fork heavy 러너가 1대라 차례로 돎 | 4322 | 안전 |
| storeport `heavy-mac-pos` | **예.** 러너가 다름 | DB `storeport_ci_<run_id>` · 9000/8082/4321 사용 설정 없음 | 안전. #564 의 잡(22:42~23:08 UTC)과 첫 실행(23:04~23:08)이 겹쳤고 둘 다 초록 |
| storeport `heavy-mac-cd` | 예 | 기본 4173 | 안전 |
| storeport `docker-smoke` | 라벨상 가능 | 9000 이 같음 | 12-03 실행에서 iMac 은 Docker 가 없어 건너뜀. Docker 를 깔면 충돌 가능 |

대기 중인 e2e 가 있을 때 하나가 더 들어오면 GitHub 가 앞의 대기 실행을 취소합니다. 이 PR 전부터 있던 동작입니다.

## storeport 에서 부르는 길
`rehearsal-dispatch` 는 PR head SHA 를 payload 로 보내고, 워크플로가 그 값을 같은 고정 길로 씁니다(`:118`). **storeport 쪽은 고치지 않아도 됩니다.** 이 길은 fork master 의 워크플로를 쓰므로 머지 뒤부터 적용됩니다.

## 시간과 캐시
- 전 165~177초(M0-1212-K 4건), 후 219 · 227 · 232초. PR 본문의 수치와 맞습니다.
- 손님 화면 `dist` 는 매번 새 clone 에서 빌드되고, 공용 Metro 변환 캐시의 키에는 파일 내용 해시가 들어갑니다. 다른 SHA 의 빌드가 섞일 길은 찾지 못했습니다.

## nit (머지를 막지 않음)
1. `start-test-env.sh:153-155` 의 `storeport.sha` 읽기는 미러 시절 코드입니다. 지금은 `$RUNNER_TEMP/storeport.sha` 를 찾는데 그런 파일은 없습니다. 지워도 됩니다.
2. storeport `ci-mirror-main.yml` 은 이 PR 이 머지되면 fork 에 쓰는 곳이 없습니다. storeport 쪽 후속으로 폐지를 검토하세요.
3. `start-test-env.sh:232-234` 의 `down` 은 포트를 쓰는 프로세스를 주인 확인 없이 `kill -9` 합니다. "남의 서버" 로 판정한 직후에도 그 서버를 죽입니다. 전부터 있던 코드이고 지금은 겹칠 상대가 없지만, 새 `identity` 의 폴더 확인을 재사용하면 막을 수 있습니다.

## 미검증
- 시험 도중 실제로 storeport main 에 머지가 들어온 경우
- 러너가 강제 종료된 뒤의 복구, iMac 디스크 안의 실제 잔여물(iMac 에 접속하지 않음)
- `repository_dispatch` 로 이 PR 버전이 도는 것(머지 전에는 불가)
- 일부러 실패시킨 실행의 정리

## 리포트 부가
- PR 코멘트: https://github.com/CuriocityDevAi/agilo-medusa-pos-fork/pull/353#issuecomment-7661838877
- 돌린 명령: `gh workflow run e2e-cd-pos.yml --ref M2-1213-F [-f storeport_sha=bcd6354c20664fb7ac48cc3b25b459a5360902d5]` 3회(지정 1 · 미지정 2, 그중 1회는 `gh run cancel`) · 가짜 서버로 `identity-save` / `identity-check` (종료 코드는 위 표)
- REQ 1 은 1회 요청이었고, 취소 정리 확인을 위해 2회를 더 돌렸습니다.
- 코드 수정 · 커밋 없음. iMac 러너 설정과 `~/ci-mirror` 는 건드리지 않음
- 이연 순증감: +3 (nit 3건 · 이번에 끝낸 미룬 것 0건)
